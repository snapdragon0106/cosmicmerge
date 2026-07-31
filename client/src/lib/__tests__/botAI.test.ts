/**
 * botAI.test.ts
 * Verifies the table-based bitboard engine against a straightforward
 * reference implementation of the 2048 move rules (the pre-optimization
 * array-of-arrays logic), across randomized boards.
 */

import { describe, expect, it } from "vitest";
import { getBotMove, simulateMove, type Direction } from "../botAI";

const GRID = 4;
type Grid = number[][];

// ---- Reference implementation (original array-based logic) ----

function slideRow(row: number[]): { row: number[]; score: number } {
  const filtered = row.filter(v => v !== 0);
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

function referenceMove(
  g: Grid,
  dir: Direction
): { grid: Grid; score: number; moved: boolean } {
  const ng = g.map(row => [...row]);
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
      const col = ng.map(row => row[c]);
      const newCol = processLine(col);
      if (newCol.some((v, i) => v !== col[i])) moved = true;
      for (let r = 0; r < GRID; r++) ng[r][c] = newCol[r];
    }
  } else {
    for (let c = 0; c < GRID; c++) {
      const col = ng.map(row => row[c]).reverse();
      const newCol = processLine(col).reverse();
      const origCol = ng.map(row => row[c]);
      if (newCol.some((v, i) => v !== origCol[i])) moved = true;
      for (let r = 0; r < GRID; r++) ng[r][c] = newCol[r];
    }
  }

  return { grid: ng, score: totalScore, moved };
}

// ---- Helpers ----

const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];

// Deterministic PRNG so failures are reproducible
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomGrid(
  rand: () => number,
  fillRate: number,
  maxExp: number
): Grid {
  const g: Grid = [];
  for (let r = 0; r < GRID; r++) {
    const row: number[] = [];
    for (let c = 0; c < GRID; c++) {
      if (rand() < fillRate) {
        const e = 1 + Math.floor(rand() * maxExp);
        row.push(2 ** e);
      } else {
        row.push(0);
      }
    }
    g.push(row);
  }
  return g;
}

function gridToTiles(g: Grid): { value: number; row: number; col: number }[] {
  const tiles: { value: number; row: number; col: number }[] = [];
  for (let r = 0; r < GRID; r++)
    for (let c = 0; c < GRID; c++)
      if (g[r][c] !== 0) tiles.push({ value: g[r][c], row: r, col: c });
  return tiles;
}

// ---- Tests ----

describe("bitboard move engine matches reference implementation", () => {
  it("agrees on grid, score and moved for randomized boards", () => {
    const rand = mulberry32(20260731);
    for (let iter = 0; iter < 5000; iter++) {
      // Vary density and tile range to hit merges, full boards, empty boards
      const fillRate = 0.2 + rand() * 0.8;
      const maxExp = 1 + Math.floor(rand() * 11); // tiles up to 2^12
      const g = randomGrid(rand, fillRate, maxExp);
      for (const dir of DIRECTIONS) {
        const ref = referenceMove(g, dir);
        const fast = simulateMove(g, dir);
        expect(
          fast.grid,
          `grid mismatch dir=${dir} board=${JSON.stringify(g)}`
        ).toEqual(ref.grid);
        expect(
          fast.score,
          `score mismatch dir=${dir} board=${JSON.stringify(g)}`
        ).toBe(ref.score);
        expect(
          fast.moved,
          `moved mismatch dir=${dir} board=${JSON.stringify(g)}`
        ).toBe(ref.moved);
      }
    }
  });

  it("handles classic merge edge cases", () => {
    // [2,2,2,0] merges the leftmost pair only
    expect(
      simulateMove(
        [
          [2, 2, 2, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        "left"
      ).grid[0]
    ).toEqual([4, 2, 0, 0]);
    // [2,2,2,2] double-merges into [4,4]
    expect(
      simulateMove(
        [
          [2, 2, 2, 2],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        "left"
      ).grid[0]
    ).toEqual([4, 4, 0, 0]);
    // A merged tile must not merge again in the same move: [4,2,2,0] → [4,4,0,0]
    expect(
      simulateMove(
        [
          [4, 2, 2, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        "left"
      ).grid[0]
    ).toEqual([4, 4, 0, 0]);
  });
});

describe("getBotMove", () => {
  it("returns a legal move that changes the board", () => {
    const rand = mulberry32(114514);
    for (let iter = 0; iter < 200; iter++) {
      const g = randomGrid(rand, 0.5, 6);
      const tiles = gridToTiles(g);
      if (tiles.length === 0) continue;
      const dir = getBotMove(tiles);
      const anyLegal = DIRECTIONS.some(d => referenceMove(g, d).moved);
      if (!anyLegal) {
        expect(dir).toBeNull();
      } else {
        expect(dir).not.toBeNull();
        expect(referenceMove(g, dir!).moved).toBe(true);
      }
    }
  });

  it("returns null on a stuck board", () => {
    // Checkerboard with no equal neighbors and no empty cells
    const g: Grid = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(getBotMove(gridToTiles(g))).toBeNull();
  });
});

describe("playing strength", () => {
  // Guards the evaluation function. A regression that breaks the heuristic —
  // for example one that stops keeping the largest tile in a corner — shows up
  // here as games ending far short of these tiles, while the move-generation
  // tests above would still pass. Runs at depth 2 to stay fast; the shipped
  // default searches deeper and reaches 4096 essentially every game.
  const SHALLOW_DEPTH = 2;

  function playGame(rand: () => number): {
    maxTile: number;
    cornerHeld: boolean;
  } {
    const g: Grid = Array.from({ length: GRID }, () => Array(GRID).fill(0));
    const spawn = () => {
      const empty: [number, number][] = [];
      for (let r = 0; r < GRID; r++)
        for (let c = 0; c < GRID; c++) if (g[r][c] === 0) empty.push([r, c]);
      if (empty.length === 0) return false;
      const [r, c] = empty[Math.floor(rand() * empty.length)];
      g[r][c] = rand() < 0.9 ? 2 : 4;
      return true;
    };
    spawn();
    spawn();

    for (;;) {
      const dir = getBotMove(gridToTiles(g), SHALLOW_DEPTH);
      if (dir === null) break;
      const moved = referenceMove(g, dir);
      if (!moved.moved) break;
      for (let r = 0; r < GRID; r++)
        for (let c = 0; c < GRID; c++) g[r][c] = moved.grid[r][c];
      if (!spawn() && !DIRECTIONS.some(d => referenceMove(g, d).moved)) break;
    }

    let maxTile = 0;
    for (let r = 0; r < GRID; r++)
      for (let c = 0; c < GRID; c++) if (g[r][c] > maxTile) maxTile = g[r][c];
    const corners = [
      g[0][0],
      g[0][GRID - 1],
      g[GRID - 1][0],
      g[GRID - 1][GRID - 1],
    ];
    return { maxTile, cornerHeld: corners.includes(maxTile) };
  }

  it("reaches large tiles and keeps the biggest one in a corner", () => {
    const rand = mulberry32(2048);
    const results = [playGame(rand), playGame(rand), playGame(rand)];

    // Thresholds sit well below observed play (depth 2 reached 1024+ in every
    // sampled game) so a passing run means the heuristic is intact, not lucky
    for (const r of results) expect(r.maxTile).toBeGreaterThanOrEqual(256);
    expect(Math.max(...results.map(r => r.maxTile))).toBeGreaterThanOrEqual(
      1024
    );
    expect(results.filter(r => r.cornerHeld).length).toBeGreaterThanOrEqual(2);
  });
});
