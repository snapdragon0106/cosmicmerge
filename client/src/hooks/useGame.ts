/**
 * useGame.ts
 * Cosmic Merge Puzzle — Core game logic hook
 * Design: Cosmic Arcade (Retro-futuristic space aesthetic)
 *
 * Animation strategy:
 * - Each tile carries `prevRow`/`prevCol` so GameTile can animate from old → new position
 * - `isMerged` triggers a pop/scale burst after the slide completes
 * - `isNew` triggers a scale-in appear animation
 * - CLEAR_ANIMATIONS fires after slide duration (150ms) to reset flags
 */

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { getBotMove } from "@/lib/botAI";

export type Direction = "up" | "down" | "left" | "right";

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  prevRow?: number;   // position before the move (for slide animation)
  prevCol?: number;
  isNew?: boolean;
  isMerged?: boolean;
}

export interface GameState {
  tiles: Tile[];
  score: number;
  bestScore: number;
  gameOver: boolean;
  won: boolean;
  continueAfterWin: boolean;
  moveCount: number;
}

type GameAction =
  | { type: "MOVE"; direction: Direction }
  | { type: "NEW_GAME" }
  | { type: "CONTINUE" }
  | { type: "CLEAR_ANIMATIONS" };

const GRID_SIZE = 4;
let nextId = 1;

function createTile(row: number, col: number, value: number): Tile {
  return { id: nextId++, value, row, col, isNew: true };
}

function getEmptyCells(tiles: Tile[]): { row: number; col: number }[] {
  const occupied = new Set(tiles.map((t) => `${t.row},${t.col}`));
  const empty: { row: number; col: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!occupied.has(`${r},${c}`)) empty.push({ row: r, col: c });
    }
  }
  return empty;
}

function addRandomTile(tiles: Tile[]): Tile[] {
  const empty = getEmptyCells(tiles);
  if (empty.length === 0) return tiles;
  const cell = empty[Math.floor(Math.random() * empty.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  return [...tiles, createTile(cell.row, cell.col, value)];
}

function initGame(): GameState {
  const bestScore = parseInt(localStorage.getItem("cosmicBestScore") || "0", 10);
  let tiles: Tile[] = [];
  tiles = addRandomTile(tiles);
  tiles = addRandomTile(tiles);
  return {
    tiles,
    score: 0,
    bestScore,
    gameOver: false,
    won: false,
    continueAfterWin: false,
    moveCount: 0,
  };
}

function canMove(tiles: Tile[]): boolean {
  if (getEmptyCells(tiles).length > 0) return true;
  const grid: number[][] = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
  tiles.forEach((t) => (grid[t.row][t.col] = t.value));
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = grid[r][c];
      if (r < GRID_SIZE - 1 && grid[r + 1][c] === v) return true;
      if (c < GRID_SIZE - 1 && grid[r][c + 1] === v) return true;
    }
  }
  return false;
}

function moveTiles(tiles: Tile[], direction: Direction): { tiles: Tile[]; scoreGained: number } {
  // Build a grid map: position → tile
  const grid: (Tile | null)[][] = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  tiles.forEach((t) => (grid[t.row][t.col] = t));

  let scoreGained = 0;
  const newTiles: Tile[] = [];

  const isHorizontal = direction === "left" || direction === "right";
  const isReverse = direction === "right" || direction === "down";

  for (let primary = 0; primary < GRID_SIZE; primary++) {
    // Extract the line in slide direction
    let line: (Tile | null)[] = [];
    for (let secondary = 0; secondary < GRID_SIZE; secondary++) {
      const [r, c] = isHorizontal ? [primary, secondary] : [secondary, primary];
      line.push(grid[r][c]);
    }

    if (isReverse) line = line.reverse();

    const compacted = line.filter((t) => t !== null) as Tile[];

    const merged: Tile[] = [];
    let i = 0;
    while (i < compacted.length) {
      if (i + 1 < compacted.length && compacted[i].value === compacted[i + 1].value) {
        const newValue = compacted[i].value * 2;
        scoreGained += newValue;
        // Keep the id of the first tile (it "absorbs" the second)
        merged.push({
          ...compacted[i],
          value: newValue,
          isMerged: true,
          isNew: false,
          // prevRow/prevCol will be set below
        });
        i += 2;
      } else {
        merged.push({ ...compacted[i], isNew: false, isMerged: false });
        i++;
      }
    }

    while (merged.length < GRID_SIZE) merged.push(null as unknown as Tile);

    if (isReverse) merged.reverse();

    for (let secondary = 0; secondary < GRID_SIZE; secondary++) {
      const tile = merged[secondary];
      if (tile) {
        const [r, c] = isHorizontal ? [primary, secondary] : [secondary, primary];
        newTiles.push({
          ...tile,
          row: r,
          col: c,
          prevRow: tile.row,   // original position before move
          prevCol: tile.col,
        });
      }
    }
  }

  return { tiles: newTiles, scoreGained };
}

function tilesChanged(before: Tile[], after: Tile[]): boolean {
  if (before.length !== after.length) return true;
  const beforeMap = new Map(before.map((t) => [`${t.row},${t.col}`, t.value]));
  for (const t of after) {
    if (beforeMap.get(`${t.row},${t.col}`) !== t.value) return true;
  }
  return false;
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "NEW_GAME": {
      return initGame();
    }
    case "CONTINUE": {
      return { ...state, won: false, continueAfterWin: true };
    }
    case "CLEAR_ANIMATIONS": {
      return {
        ...state,
        tiles: state.tiles.map((t) => ({
          ...t,
          isNew: false,
          isMerged: false,
          prevRow: undefined,
          prevCol: undefined,
        })),
      };
    }
    case "MOVE": {
      if (state.gameOver) return state;
      if (state.won && !state.continueAfterWin) return state;

      const { tiles: movedTiles, scoreGained } = moveTiles(state.tiles, action.direction);

      if (!tilesChanged(state.tiles, movedTiles)) return state;

      const withNew = addRandomTile(movedTiles);
      const newScore = state.score + scoreGained;
      const newBest = Math.max(newScore, state.bestScore);

      if (newBest > state.bestScore) {
        localStorage.setItem("cosmicBestScore", String(newBest));
      }

      const hasWon = !state.continueAfterWin && withNew.some((t) => t.value >= 2048);
      const isGameOver = !canMove(withNew);

      return {
        ...state,
        tiles: withNew,
        score: newScore,
        bestScore: newBest,
        gameOver: isGameOver,
        won: hasWon,
        moveCount: state.moveCount + 1,
      };
    }
    default:
      return state;
  }
}

// BOT speed presets (ms between moves)
export const BOT_SPEEDS = {
  slow: 600,
  normal: 200,
  fast: 80,
  turbo: 30,
} as const;

export type BotSpeed = keyof typeof BOT_SPEEDS;

// Animation duration for slide (ms) — CLEAR_ANIMATIONS fires after this
export const SLIDE_DURATION_MS = 150;

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, initGame);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // BOT state
  const [botActive, setBotActive] = useState(false);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>("normal");
  const botIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const scheduleAnimClear = useCallback(() => {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    animTimerRef.current = setTimeout(() => {
      dispatch({ type: "CLEAR_ANIMATIONS" });
    }, SLIDE_DURATION_MS + 60); // slight buffer after slide finishes
  }, []);

  const move = useCallback((direction: Direction) => {
    dispatch({ type: "MOVE", direction });
    scheduleAnimClear();
  }, [scheduleAnimClear]);

  const newGame = useCallback(() => {
    dispatch({ type: "NEW_GAME" });
  }, []);

  const continueGame = useCallback(() => {
    dispatch({ type: "CONTINUE" });
  }, []);

  // BOT tick
  const botTick = useCallback(() => {
    const s = stateRef.current;
    if (s.gameOver || (s.won && !s.continueAfterWin)) {
      if (s.won && !s.continueAfterWin) {
        dispatch({ type: "CONTINUE" });
      }
      return;
    }
    const dir = getBotMove(s.tiles);
    if (dir) {
      dispatch({ type: "MOVE", direction: dir });
      scheduleAnimClear();
    }
  }, [scheduleAnimClear]);

  // Start/stop BOT
  useEffect(() => {
    if (botIntervalRef.current) {
      clearInterval(botIntervalRef.current);
      botIntervalRef.current = null;
    }
    if (botActive) {
      botIntervalRef.current = setInterval(botTick, BOT_SPEEDS[botSpeed]);
    }
    return () => {
      if (botIntervalRef.current) clearInterval(botIntervalRef.current);
    };
  }, [botActive, botSpeed, botTick]);

  // Stop BOT on game over
  useEffect(() => {
    if (state.gameOver && botActive) {
      setBotActive(false);
    }
  }, [state.gameOver, botActive]);

  const toggleBot = useCallback(() => {
    setBotActive((v) => !v);
  }, []);

  const startNewBotGame = useCallback(() => {
    dispatch({ type: "NEW_GAME" });
    setBotActive(true);
  }, []);

  // Keyboard controls (only when BOT is not active)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (botActive) return;
      const map: Record<string, Direction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
        W: "up",
        S: "down",
        A: "left",
        D: "right",
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        move(dir);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [move, botActive]);

  return {
    state,
    move,
    newGame,
    continueGame,
    botActive,
    botSpeed,
    setBotSpeed,
    toggleBot,
    startNewBotGame,
  };
}
