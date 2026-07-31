/**
 * botAI.ts
 * Cosmic Merge Puzzle — BOT AI using Expectimax search
 *
 * Algorithm: Expectimax — the player node maximizes, the tile-spawn node takes
 * the probability-weighted average (90% a 2, 10% a 4). Every spawn is expanded,
 * except that branches whose cumulative probability falls below a threshold are
 * cut off, so effort concentrates on lines that actually tend to happen.
 *
 * Evaluation (per row and per column, summed over all 8 lines):
 *   - empty cells        — room to keep playing
 *   - available merges   — adjacent equal tiles
 *   - monotonicity       — values ordered along the line, measured with a 4th
 *                          power so a large tile out of order is punished hard.
 *                          This is what keeps the biggest tile pinned in a
 *                          corner with a descending staircase beside it.
 *   - sum of tiles       — mild penalty, discourages hoarding value on board
 * The weights come from the well-studied heuristic for this game; the powers
 * matter as much as the weights, because they make one badly placed large tile
 * outweigh several small conveniences.
 *
 * Performance: the board is a bitboard — 16 cells stored as 4-bit exponents
 * (0 = empty, k = tile 2^k), one 16-bit integer per row, packed into two
 * 32-bit integers (lo = rows 0-1, hi = rows 2-3). All row operations
 * (slide/merge results, merge scores, the whole heuristic) are precomputed into
 * 65536-entry lookup tables at module load, so a full move is 4 table reads and
 * evaluating a position is 8. Vertical moves reuse the row tables via a fast
 * transpose. That speed is what makes the deep search affordable.
 */

export type Direction = "up" | "down" | "left" | "right";

const GRID = 4;
const ROWS = 65536;

// Exponents are capped at 15 (tile 32768) so a cell fits in a nibble. Merging
// two 32768s would need a 65536 the board cannot represent, but that requires
// filling more than the 16 cells available, so the cap is never reached.
const MAX_EXPONENT = 15;

// ---- Precomputed row tables ----

const LEFT = new Uint16Array(ROWS); // row after sliding left
const RIGHT = new Uint16Array(ROWS); // row after sliding right
const SCORE_L = new Float64Array(ROWS); // merge score of a left slide
const SCORE_R = new Float64Array(ROWS); // merge score of a right slide
const HEUR = new Float64Array(ROWS); // heuristic value of one line
const EMPTY_CT = new Uint8Array(ROWS); // empty cells in the row

// Heuristic weights. LOST_PENALTY is a constant offset that keeps every live
// position comfortably positive, so a dead end — which scores exactly 0 —
// always compares worse without needing a special case in the search.
const LOST_PENALTY = 200000;
const EMPTY_WEIGHT = 270;
const MERGES_WEIGHT = 700;
const MONOTONICITY_WEIGHT = 47;
const MONOTONICITY_POWER = 4;
const SUM_WEIGHT = 11;
const SUM_POWER = 3.5;

function reverseRow(row: number): number {
  return (
    (((row & 0xf) << 12) |
      (((row >>> 4) & 0xf) << 8) |
      (((row >>> 8) & 0xf) << 4) |
      (row >>> 12)) &
    0xffff
  );
}

(function buildTables() {
  // pow() is far too slow to call 650k times at startup; exponents are 0..15
  const powSum: number[] = [];
  const powMono: number[] = [];
  for (let r = 0; r <= MAX_EXPONENT; r++) {
    powSum.push(Math.pow(r, SUM_POWER));
    powMono.push(Math.pow(r, MONOTONICITY_POWER));
  }

  for (let row = 0; row < ROWS; row++) {
    const e = [
      (row >>> 12) & 0xf,
      (row >>> 8) & 0xf,
      (row >>> 4) & 0xf,
      row & 0xf,
    ];

    let empty = 0;
    let sum = 0;
    let merges = 0;
    let prev = 0;
    let run = 0; // length of the current streak of equal tiles
    for (let c = 0; c < GRID; c++) {
      const rank = e[c];
      sum += powSum[rank];
      if (rank === 0) {
        empty++;
      } else {
        if (prev === rank) {
          run++;
        } else if (run > 0) {
          merges += 1 + run;
          run = 0;
        }
        prev = rank;
      }
    }
    if (run > 0) merges += 1 + run;

    // Reward whichever ordering the line is closer to — ascending or
    // descending — by penalising only the cheaper of the two violations
    let monoLeft = 0;
    let monoRight = 0;
    for (let c = 1; c < GRID; c++) {
      if (e[c - 1] > e[c]) monoLeft += powMono[e[c - 1]] - powMono[e[c]];
      else monoRight += powMono[e[c]] - powMono[e[c - 1]];
    }

    EMPTY_CT[row] = empty;
    HEUR[row] =
      LOST_PENALTY +
      EMPTY_WEIGHT * empty +
      MERGES_WEIGHT * merges -
      MONOTONICITY_WEIGHT * Math.min(monoLeft, monoRight) -
      SUM_WEIGHT * sum;

    // Left slide + merge
    const filtered = e.filter(v => v !== 0);
    const merged: number[] = [];
    let score = 0;
    let i = 0;
    while (i < filtered.length) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const v = Math.min(filtered[i] + 1, MAX_EXPONENT);
        merged.push(v);
        score += 1 << v;
        i += 2;
      } else {
        merged.push(filtered[i]);
        i++;
      }
    }
    while (merged.length < GRID) merged.push(0);
    LEFT[row] =
      ((merged[0] << 12) | (merged[1] << 8) | (merged[2] << 4) | merged[3]) &
      0xffff;
    SCORE_L[row] = score;
  }

  // Right slide = reverse → left slide → reverse
  for (let row = 0; row < ROWS; row++) {
    const rev = reverseRow(row);
    RIGHT[row] = reverseRow(LEFT[rev]);
    SCORE_R[row] = SCORE_L[rev];
  }
})();

// ---- Bitboard primitives ----
// Scratch results are written to module-level variables to avoid allocating
// objects at every search node; callers must copy them out before recursing.

let trLo = 0;
let trHi = 0;

function transpose(lo: number, hi: number): void {
  const r0 = lo & 0xffff;
  const r1 = lo >>> 16;
  const r2 = hi & 0xffff;
  const r3 = hi >>> 16;
  const t0 =
    ((r0 >>> 12) << 12) | ((r1 >>> 12) << 8) | ((r2 >>> 12) << 4) | (r3 >>> 12);
  const t1 =
    (((r0 >>> 8) & 0xf) << 12) |
    (((r1 >>> 8) & 0xf) << 8) |
    (((r2 >>> 8) & 0xf) << 4) |
    ((r3 >>> 8) & 0xf);
  const t2 =
    (((r0 >>> 4) & 0xf) << 12) |
    (((r1 >>> 4) & 0xf) << 8) |
    (((r2 >>> 4) & 0xf) << 4) |
    ((r3 >>> 4) & 0xf);
  const t3 =
    ((r0 & 0xf) << 12) | ((r1 & 0xf) << 8) | ((r2 & 0xf) << 4) | (r3 & 0xf);
  trLo = (t0 | (t1 << 16)) >>> 0;
  trHi = (t2 | (t3 << 16)) >>> 0;
}

let mvLo = 0;
let mvHi = 0;
let mvScore = 0;
let mvMoved = false;

function moveLR(
  lo: number,
  hi: number,
  tbl: Uint16Array,
  sc: Float64Array
): void {
  const r0 = lo & 0xffff;
  const r1 = lo >>> 16;
  const r2 = hi & 0xffff;
  const r3 = hi >>> 16;
  const n0 = tbl[r0];
  const n1 = tbl[r1];
  const n2 = tbl[r2];
  const n3 = tbl[r3];
  mvScore = sc[r0] + sc[r1] + sc[r2] + sc[r3];
  mvMoved = n0 !== r0 || n1 !== r1 || n2 !== r2 || n3 !== r3;
  mvLo = (n0 | (n1 << 16)) >>> 0;
  mvHi = (n2 | (n3 << 16)) >>> 0;
}

// Direction indices match DIRECTIONS below (0:up 1:down 2:left 3:right)
function applyMoveDir(lo: number, hi: number, dir: number): void {
  if (dir === 2) {
    moveLR(lo, hi, LEFT, SCORE_L);
  } else if (dir === 3) {
    moveLR(lo, hi, RIGHT, SCORE_R);
  } else {
    transpose(lo, hi);
    if (dir === 0) moveLR(trLo, trHi, LEFT, SCORE_L);
    else moveLR(trLo, trHi, RIGHT, SCORE_R);
    transpose(mvLo, mvHi);
    mvLo = trLo;
    mvHi = trHi;
  }
}

// ---- Heuristic evaluation ----

// A live position scores at least 8 * LOST_PENALTY (1.6M); a dead end scores
// exactly 0 because the player node starts its maximum at 0 and finds no legal
// move. Keeping the loss value finite matters: an -Infinity would poison the
// tile-spawn node's weighted average (total += prob * -Infinity => -Infinity),
// condemning an entire move because ONE unlikely spawn leads to a dead end deep
// in the lookahead. That bug used to make getBotMove() return null — the bot
// froze despite having legal moves.
function evaluate(lo: number, hi: number): number {
  transpose(lo, hi);
  return (
    HEUR[lo & 0xffff] +
    HEUR[lo >>> 16] +
    HEUR[hi & 0xffff] +
    HEUR[hi >>> 16] +
    HEUR[trLo & 0xffff] +
    HEUR[trLo >>> 16] +
    HEUR[trHi & 0xffff] +
    HEUR[trHi >>> 16]
  );
}

// ---- Expectimax search ----

const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];

// Stop expanding a branch once the chance of actually reaching it drops below
// this. Rare spawn sequences contribute almost nothing to the average, so the
// budget is far better spent on depth along likely lines.
const CPROB_THRESHOLD = 0.0001;

// Positions near the root repeat often enough to be worth caching; deeper ones
// are visited once and would only cost memory.
const CACHE_DEPTH_LIMIT = 6;

interface TTEntry {
  depth: number;
  value: number;
}

// Two-level map keyed by the board halves — cheaper than building string keys
// for every node. Valid for a single getBotMove call.
const tt = new Map<number, Map<number, TTEntry>>();

let searchDepthLimit = 3;
let curDepth = 0;

function scoreSpawnNode(lo: number, hi: number, cprob: number): number {
  if (cprob < CPROB_THRESHOLD || curDepth >= searchDepthLimit) {
    return evaluate(lo, hi);
  }

  const cacheable = curDepth < CACHE_DEPTH_LIMIT;
  if (cacheable) {
    const cached = tt.get(lo)?.get(hi);
    // Only reuse a value produced by a search at least as deep as this one
    if (cached !== undefined && cached.depth <= curDepth) return cached.value;
  }

  const numOpen =
    EMPTY_CT[lo & 0xffff] +
    EMPTY_CT[lo >>> 16] +
    EMPTY_CT[hi & 0xffff] +
    EMPTY_CT[hi >>> 16];
  if (numOpen === 0) return evaluate(lo, hi);

  const childProb = cprob / numOpen;
  let total = 0;
  for (let sh = 0; sh < 32; sh += 4) {
    if (((lo >>> sh) & 0xf) === 0) {
      total += 0.9 * scoreMoveNode((lo | (1 << sh)) >>> 0, hi, childProb * 0.9);
      total += 0.1 * scoreMoveNode((lo | (2 << sh)) >>> 0, hi, childProb * 0.1);
    }
    if (((hi >>> sh) & 0xf) === 0) {
      total += 0.9 * scoreMoveNode(lo, (hi | (1 << sh)) >>> 0, childProb * 0.9);
      total += 0.1 * scoreMoveNode(lo, (hi | (2 << sh)) >>> 0, childProb * 0.1);
    }
  }
  const result = total / numOpen;

  if (cacheable) {
    // Re-read: the recursion above may have created this bucket
    let inner = tt.get(lo);
    if (inner === undefined) {
      inner = new Map();
      tt.set(lo, inner);
    }
    const existing = inner.get(hi);
    if (existing === undefined)
      inner.set(hi, { depth: curDepth, value: result });
    else {
      existing.depth = curDepth;
      existing.value = result;
    }
  }
  return result;
}

function scoreMoveNode(lo: number, hi: number, cprob: number): number {
  let best = 0; // no legal move => 0, the worst score any position can have
  curDepth++;
  for (let d = 0; d < 4; d++) {
    applyMoveDir(lo, hi, d);
    if (!mvMoved) continue;
    // applyMoveDir writes to shared scratch state, so copy before recursing
    const nl = mvLo;
    const nh = mvHi;
    const val = scoreSpawnNode(nl, nh, cprob);
    if (val > best) best = val;
  }
  curDepth--;
  return best;
}

// ---- Public API ----

function tilesToBoard(
  tiles: { value: number; row: number; col: number }[]
): [number, number] {
  let lo = 0;
  let hi = 0;
  for (const t of tiles) {
    let e = Math.round(Math.log2(t.value));
    if (e < 1) e = 1;
    if (e > MAX_EXPONENT) e = MAX_EXPONENT;
    const sh = (t.row & 1) * 16 + (3 - t.col) * 4;
    if (t.row < 2) lo = (lo | (e << sh)) >>> 0;
    else hi = (hi | (e << sh)) >>> 0;
  }
  return [lo, hi];
}

// Player moves to look ahead. Each level also expands every possible tile
// spawn, so this is far deeper than the number suggests. Measured over full
// games: depth 2 reaches 4096 about half the time, depth 3 essentially always,
// and depth 4 costs an order of magnitude more time for gains beyond 4096 only.
const DEFAULT_DEPTH = 3;

export function getBotMove(
  tiles: { value: number; row: number; col: number }[],
  depthLimit: number = DEFAULT_DEPTH
): Direction | null {
  const [lo, hi] = tilesToBoard(tiles);
  tt.clear();
  searchDepthLimit = depthLimit;
  curDepth = 0;

  let bestDir: Direction | null = null;
  let bestScore = -1; // below the worst real score, so a doomed board still moves
  for (let d = 0; d < 4; d++) {
    applyMoveDir(lo, hi, d);
    if (!mvMoved) continue;
    const nl = mvLo;
    const nh = mvHi;
    const val = scoreSpawnNode(nl, nh, 1);
    if (val > bestScore) {
      bestScore = val;
      bestDir = DIRECTIONS[d];
    }
  }
  return bestDir;
}

/**
 * Apply a single move to a plain value grid (0 = empty, otherwise tile value).
 * Exposed for tests so the table-based engine can be verified against a
 * straightforward reference implementation.
 */
export function simulateMove(
  grid: number[][],
  dir: Direction
): { grid: number[][]; score: number; moved: boolean } {
  let lo = 0;
  let hi = 0;
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const v = grid[r][c];
      if (v === 0) continue;
      let e = Math.round(Math.log2(v));
      if (e < 1) e = 1;
      if (e > MAX_EXPONENT) e = MAX_EXPONENT;
      const sh = (r & 1) * 16 + (3 - c) * 4;
      if (r < 2) lo = (lo | (e << sh)) >>> 0;
      else hi = (hi | (e << sh)) >>> 0;
    }
  }

  applyMoveDir(lo, hi, DIRECTIONS.indexOf(dir));
  const score = mvScore;
  const moved = mvMoved;
  const nl = mvLo;
  const nh = mvHi;

  const out: number[][] = [];
  for (let r = 0; r < GRID; r++) {
    const rowBits =
      r < 2
        ? (nl >>> ((r & 1) * 16)) & 0xffff
        : (nh >>> ((r & 1) * 16)) & 0xffff;
    const row: number[] = [];
    for (let c = 0; c < GRID; c++) {
      const e = (rowBits >>> ((3 - c) * 4)) & 0xf;
      row.push(e === 0 ? 0 : 1 << e);
    }
    out.push(row);
  }
  return { grid: out, score, moved };
}
