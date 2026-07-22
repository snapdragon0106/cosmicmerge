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
 */

import type { Direction } from "@/hooks/useGame";

const GRID = 4;
type Grid = number[][];

// ---- Grid utilities ----

function emptyGrid(): Grid {
  return Array.from({ length: GRID }, () => Array(GRID).fill(0));
}

function tileArrayToGrid(tiles: { value: number; row: number; col: number }[]): Grid {
  const g = emptyGrid();
  for (const t of tiles) g[t.row][t.col] = t.value;
  return g;
}

function cloneGrid(g: Grid): Grid {
  return g.map((row) => [...row]);
}

// ---- Move simulation ----

function slideRow(row: number[]): { row: number[]; score: number } {
  const filtered = row.filter((v) => v !== 0);
  let score = 0;
  const merged: number[] = [];
  let i = 0;
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const val = filtered[i] * 2;
      merged.push(val);
      score += val;
      i += 2;
    } else {
      merged.push(filtered[i]);
      i++;
    }
  }
  while (merged.length < GRID) merged.push(0);
  return { row: merged, score };
}

function applyMove(g: Grid, dir: Direction): { grid: Grid; score: number; moved: boolean } {
  const ng = cloneGrid(g);
  let totalScore = 0;
  let moved = false;

  const processLine = (line: number[]) => {
    const { row, score } = slideRow(line);
    totalScore += score;
    return row;
  };

  if (dir === "left") {
    for (let r = 0; r < GRID; r++) {
      const newRow = processLine(ng[r]);
      if (newRow.some((v, i) => v !== ng[r][i])) moved = true;
      ng[r] = newRow;
    }
  } else if (dir === "right") {
    for (let r = 0; r < GRID; r++) {
      const newRow = processLine([...ng[r]].reverse()).reverse();
      if (newRow.some((v, i) => v !== ng[r][i])) moved = true;
      ng[r] = newRow;
    }
  } else if (dir === "up") {
    for (let c = 0; c < GRID; c++) {
      const col = ng.map((row) => row[c]);
      const newCol = processLine(col);
      if (newCol.some((v, i) => v !== col[i])) moved = true;
      for (let r = 0; r < GRID; r++) ng[r][c] = newCol[r];
    }
  } else if (dir === "down") {
    for (let c = 0; c < GRID; c++) {
      const col = ng.map((row) => row[c]).reverse();
      const newCol = processLine(col).reverse();
      const origCol = ng.map((row) => row[c]);
      if (newCol.some((v, i) => v !== origCol[i])) moved = true;
      for (let r = 0; r < GRID; r++) ng[r][c] = newCol[r];
    }
  }

  return { grid: ng, score: totalScore, moved };
}

// ---- Heuristic evaluation ----

function emptyCells(g: Grid): number {
  let count = 0;
  for (let r = 0; r < GRID; r++)
    for (let c = 0; c < GRID; c++)
      if (g[r][c] === 0) count++;
  return count;
}

function maxTile(g: Grid): number {
  let max = 0;
  for (let r = 0; r < GRID; r++)
    for (let c = 0; c < GRID; c++)
      if (g[r][c] > max) max = g[r][c];
  return max;
}

function smoothness(g: Grid): number {
  let score = 0;
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (g[r][c] === 0) continue;
      const v = Math.log2(g[r][c]);
      if (c + 1 < GRID && g[r][c + 1] !== 0)
        score -= Math.abs(v - Math.log2(g[r][c + 1]));
      if (r + 1 < GRID && g[r + 1][c] !== 0)
        score -= Math.abs(v - Math.log2(g[r + 1][c]));
    }
  }
  return score;
}

function monotonicity(g: Grid): number {
  let scores = [0, 0, 0, 0];
  // Horizontal
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID - 1; c++) {
      const cur = g[r][c] > 0 ? Math.log2(g[r][c]) : 0;
      const nxt = g[r][c + 1] > 0 ? Math.log2(g[r][c + 1]) : 0;
      if (cur > nxt) scores[0] += nxt - cur;
      else scores[1] += cur - nxt;
    }
  }
  // Vertical
  for (let c = 0; c < GRID; c++) {
    for (let r = 0; r < GRID - 1; r++) {
      const cur = g[r][c] > 0 ? Math.log2(g[r][c]) : 0;
      const nxt = g[r + 1][c] > 0 ? Math.log2(g[r + 1][c]) : 0;
      if (cur > nxt) scores[2] += nxt - cur;
      else scores[3] += cur - nxt;
    }
  }
  return Math.max(scores[0], scores[1]) + Math.max(scores[2], scores[3]);
}

function cornerBonus(g: Grid): number {
  const max = maxTile(g);
  const corners = [
    g[0][0], g[0][GRID - 1],
    g[GRID - 1][0], g[GRID - 1][GRID - 1],
  ];
  return corners.includes(max) ? Math.log2(max) * 2 : 0;
}

// Large-but-finite penalty for a dead (unwinnable) board.
// Must stay finite: a raw -Infinity here would poison the chance-node
// weighted average in expectimax (total += prob * -Infinity => -Infinity),
// making an entire move look infinitely bad just because ONE unlikely
// random-tile placement leads to a dead end deep in the lookahead — even
// when the move is actually safe. That bug made getBotMove() return null
// (bot freezes, never dispatches a move) despite legal moves existing.
const DEAD_END_PENALTY = -1e9;

function evaluate(g: Grid): number {
  const empty = emptyCells(g);
  if (empty === 0) {
    // Check if any move is possible
    const dirs: Direction[] = ["up", "down", "left", "right"];
    const anyMoved = dirs.some((d) => applyMove(g, d).moved);
    if (!anyMoved) return DEAD_END_PENALTY;
  }
  return (
    270 * empty +
    47 * monotonicity(g) +
    11 * smoothness(g) +
    Math.log2(maxTile(g) || 1) * 100 +
    cornerBonus(g)
  );
}

// ---- Expectimax search ----

const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];

function expectimax(g: Grid, depth: number, isMax: boolean): number {
  if (depth === 0) return evaluate(g);

  if (isMax) {
    let best = -Infinity;
    for (const dir of DIRECTIONS) {
      const { grid: ng, moved, score } = applyMove(g, dir);
      if (!moved) continue;
      const val = score + expectimax(ng, depth - 1, false);
      if (val > best) best = val;
    }
    return best === -Infinity ? evaluate(g) : best;
  } else {
    // Chance node: new tile appears in empty cell (90% = 2, 10% = 4)
    const empties: [number, number][] = [];
    for (let r = 0; r < GRID; r++)
      for (let c = 0; c < GRID; c++)
        if (g[r][c] === 0) empties.push([r, c]);

    if (empties.length === 0) return evaluate(g);

    let total = 0;
    // Sample a subset of empties for performance
    const sample = empties.length > 4
      ? empties.filter((_, i) => i % Math.ceil(empties.length / 4) === 0)
      : empties;

    for (const [r, c] of sample) {
      for (const [val, prob] of [[2, 0.9], [4, 0.1]] as [number, number][]) {
        const ng = cloneGrid(g);
        ng[r][c] = val;
        total += prob * expectimax(ng, depth - 1, true);
      }
    }
    return total / sample.length;
  }
}

export function getBotMove(
  tiles: { value: number; row: number; col: number }[],
  depth = 3
): Direction | null {
  const g = tileArrayToGrid(tiles);
  let bestDir: Direction | null = null;
  let bestScore = -Infinity;

  for (const dir of DIRECTIONS) {
    const { grid: ng, moved, score } = applyMove(g, dir);
    if (!moved) continue;
    const val = score + expectimax(ng, depth - 1, false);
    if (val > bestScore) {
      bestScore = val;
      bestDir = dir;
    }
  }

  return bestDir;
}
