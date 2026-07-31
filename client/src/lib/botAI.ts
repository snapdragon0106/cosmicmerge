/**
 * botAI.ts
 * Cosmic Merge Puzzle — BOT AI using Expectimax search
 *
 * Algorithm: Expectimax with depth-3 search
 * Evaluation: weighted sum of
 *   - empty cells (mobility)
 *   - monotonicity (tiles ordered along edges)
 *   - smoothness (adjacent tile value difference)
 *   - max tile value
 *   - corner bonus (high tile in corner)
 *
 * Performance: the board is a bitboard — 16 cells stored as 4-bit exponents
 * (0 = empty, k = tile 2^k), one 16-bit integer per row, packed into two
 * 32-bit integers (lo = rows 0-1, hi = rows 2-3). All row operations
 * (slide/merge results, merge scores, heuristic terms) are precomputed into
 * 65536-entry lookup tables at module load, so a full move is 4 table reads
 * and evaluation is ~16 table reads. Vertical moves reuse the row tables via
 * a fast transpose. This makes getBotMove orders of magnitude faster than the
 * previous array-of-arrays implementation, which lets the BOT run at "max"
 * speed (hundreds to thousands of moves per second).
 */

export type Direction = "up" | "down" | "left" | "right";

const GRID = 4;
const ROWS = 65536;

// Exponents are capped at 15 (tile 32768) to fit a nibble — unreachable in
// practice on a 4x4 board with this search depth.
const MAX_EXPONENT = 15;

// ---- Precomputed row tables ----

const LEFT = new Uint16Array(ROWS); // row after sliding left
const RIGHT = new Uint16Array(ROWS); // row after sliding right
const SCORE_L = new Float64Array(ROWS); // merge score of a left slide
const SCORE_R = new Float64Array(ROWS); // merge score of a right slide
const ROW_HEUR = new Float64Array(ROWS); // 270*empty + 11*smoothness (rows)
const COL_HEUR = new Float64Array(ROWS); // 11*smoothness only (transposed rows)
const MONO_A = new Float64Array(ROWS); // penalty for decreasing pairs (≤0)
const MONO_B = new Float64Array(ROWS); // penalty for increasing pairs (≤0)
const EMPTY_CT = new Uint8Array(ROWS); // empty cells in the row
const MAX_EXP = new Uint8Array(ROWS); // highest exponent in the row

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
  for (let row = 0; row < ROWS; row++) {
    const e = [(row >>> 12) & 0xf, (row >>> 8) & 0xf, (row >>> 4) & 0xf, row & 0xf];

    // Heuristic terms (weights match the original evaluate())
    let empty = 0;
    let maxExp = 0;
    for (let c = 0; c < GRID; c++) {
      if (e[c] === 0) empty++;
      else if (e[c] > maxExp) maxExp = e[c];
    }
    let smooth = 0;
    for (let c = 0; c < GRID - 1; c++) {
      if (e[c] !== 0 && e[c + 1] !== 0) smooth -= Math.abs(e[c] - e[c + 1]);
    }
    let monoA = 0;
    let monoB = 0;
    for (let c = 0; c < GRID - 1; c++) {
      const cur = e[c];
      const nxt = e[c + 1];
      if (cur > nxt) monoA += nxt - cur;
      else monoB += cur - nxt;
    }
    EMPTY_CT[row] = empty;
    MAX_EXP[row] = maxExp;
    ROW_HEUR[row] = 270 * empty + 11 * smooth;
    COL_HEUR[row] = 11 * smooth;
    MONO_A[row] = monoA;
    MONO_B[row] = monoB;

    // Left slide + merge
    const filtered = e.filter((v) => v !== 0);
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
    LEFT[row] = ((merged[0] << 12) | (merged[1] << 8) | (merged[2] << 4) | merged[3]) & 0xffff;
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
  const t0 = ((r0 >>> 12) << 12) | ((r1 >>> 12) << 8) | ((r2 >>> 12) << 4) | (r3 >>> 12);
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
  const t3 = ((r0 & 0xf) << 12) | ((r1 & 0xf) << 8) | ((r2 & 0xf) << 4) | (r3 & 0xf);
  trLo = (t0 | (t1 << 16)) >>> 0;
  trHi = (t2 | (t3 << 16)) >>> 0;
}

let mvLo = 0;
let mvHi = 0;
let mvScore = 0;
let mvMoved = false;

function moveLR(lo: number, hi: number, tbl: Uint16Array, sc: Float64Array): void {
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

// Large-but-finite penalty for a dead (unwinnable) board.
// Must stay finite: a raw -Infinity here would poison the chance-node
// weighted average in expectimax (total += prob * -Infinity => -Infinity),
// making an entire move look infinitely bad just because ONE unlikely
// random-tile placement leads to a dead end deep in the lookahead — even
// when the move is actually safe. That bug made getBotMove() return null
// (bot freezes, never dispatches a move) despite legal moves existing.
const DEAD_END_PENALTY = -1e9;

function evaluate(lo: number, hi: number): number {
  const r0 = lo & 0xffff;
  const r1 = lo >>> 16;
  const r2 = hi & 0xffff;
  const r3 = hi >>> 16;
  transpose(lo, hi);
  const c0 = trLo & 0xffff;
  const c1 = trLo >>> 16;
  const c2 = trHi & 0xffff;
  const c3 = trHi >>> 16;

  const empty = EMPTY_CT[r0] + EMPTY_CT[r1] + EMPTY_CT[r2] + EMPTY_CT[r3];
  if (empty === 0) {
    // Full board: dead unless some merge exists (a full row/column changes
    // under a left slide iff it contains an adjacent equal pair)
    if (
      LEFT[r0] === r0 &&
      LEFT[r1] === r1 &&
      LEFT[r2] === r2 &&
      LEFT[r3] === r3 &&
      LEFT[c0] === c0 &&
      LEFT[c1] === c1 &&
      LEFT[c2] === c2 &&
      LEFT[c3] === c3
    ) {
      return DEAD_END_PENALTY;
    }
  }

  let h =
    ROW_HEUR[r0] + ROW_HEUR[r1] + ROW_HEUR[r2] + ROW_HEUR[r3] +
    COL_HEUR[c0] + COL_HEUR[c1] + COL_HEUR[c2] + COL_HEUR[c3];

  const ha = MONO_A[r0] + MONO_A[r1] + MONO_A[r2] + MONO_A[r3];
  const hb = MONO_B[r0] + MONO_B[r1] + MONO_B[r2] + MONO_B[r3];
  const va = MONO_A[c0] + MONO_A[c1] + MONO_A[c2] + MONO_A[c3];
  const vb = MONO_B[c0] + MONO_B[c1] + MONO_B[c2] + MONO_B[c3];
  h += 47 * ((ha > hb ? ha : hb) + (va > vb ? va : vb));

  let maxExp = MAX_EXP[r0];
  if (MAX_EXP[r1] > maxExp) maxExp = MAX_EXP[r1];
  if (MAX_EXP[r2] > maxExp) maxExp = MAX_EXP[r2];
  if (MAX_EXP[r3] > maxExp) maxExp = MAX_EXP[r3];
  h += maxExp * 100; // log2(maxTile) * 100

  if (
    maxExp > 0 &&
    ((r0 >>> 12) === maxExp || (r0 & 0xf) === maxExp || (r3 >>> 12) === maxExp || (r3 & 0xf) === maxExp)
  ) {
    h += maxExp * 2; // corner bonus
  }

  return h;
}

// ---- Expectimax search ----

const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];

// Transposition table, valid for a single getBotMove call. Within one search
// the player-to-move at a given depth is fixed, so (board, depth) is enough.
const tt = new Map<string, number>();

function expectimax(lo: number, hi: number, depth: number, isMax: boolean): number {
  if (depth === 0) return evaluate(lo, hi);

  let key = "";
  if (depth >= 2) {
    key = lo + "," + hi + "," + depth;
    const cached = tt.get(key);
    if (cached !== undefined) return cached;
  }

  let result: number;
  if (isMax) {
    let best = -Infinity;
    for (let d = 0; d < 4; d++) {
      applyMoveDir(lo, hi, d);
      if (!mvMoved) continue;
      const nl = mvLo;
      const nh = mvHi;
      const val = mvScore + expectimax(nl, nh, depth - 1, false);
      if (val > best) best = val;
    }
    result = best === -Infinity ? evaluate(lo, hi) : best;
  } else {
    // Chance node: a new tile appears in an empty cell (90% = 2, 10% = 4).
    // Table lookups make full expansion cheap — no sampling needed.
    let total = 0;
    let count = 0;
    for (let sh = 0; sh < 32; sh += 4) {
      if (((lo >>> sh) & 0xf) === 0) {
        count++;
        total += 0.9 * expectimax((lo | (1 << sh)) >>> 0, hi, depth - 1, true);
        total += 0.1 * expectimax((lo | (2 << sh)) >>> 0, hi, depth - 1, true);
      }
      if (((hi >>> sh) & 0xf) === 0) {
        count++;
        total += 0.9 * expectimax(lo, (hi | (1 << sh)) >>> 0, depth - 1, true);
        total += 0.1 * expectimax(lo, (hi | (2 << sh)) >>> 0, depth - 1, true);
      }
    }
    result = count === 0 ? evaluate(lo, hi) : total / count;
  }

  if (key !== "") tt.set(key, result);
  return result;
}

// ---- Public API ----

function tilesToBoard(tiles: { value: number; row: number; col: number }[]): [number, number] {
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

export function getBotMove(
  tiles: { value: number; row: number; col: number }[],
  depth = 3
): Direction | null {
  const [lo, hi] = tilesToBoard(tiles);
  tt.clear();

  let bestDir: Direction | null = null;
  let bestScore = -Infinity;
  for (let d = 0; d < 4; d++) {
    applyMoveDir(lo, hi, d);
    if (!mvMoved) continue;
    const val = mvScore + expectimax(mvLo, mvHi, depth - 1, false);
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
    const rowBits = r < 2 ? (nl >>> ((r & 1) * 16)) & 0xffff : (nh >>> ((r & 1) * 16)) & 0xffff;
    const row: number[] = [];
    for (let c = 0; c < GRID; c++) {
      const e = (rowBits >>> ((3 - c) * 4)) & 0xf;
      row.push(e === 0 ? 0 : 1 << e);
    }
    out.push(row);
  }
  return { grid: out, score, moved };
}
