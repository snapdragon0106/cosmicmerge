/**
 * useGame.ts
 * Cosmic Merge Puzzle — Core game logic hook
 * Design: Cosmic Arcade (Retro-futuristic space aesthetic)
 *
 * Animation strategy:
 * - Each tile carries `prevRow`/`prevCol` so GameTile can animate from old → new position
 * - `isMerged` triggers a pop/scale burst after the slide completes
 * - `isNew` triggers a scale-in appear animation
 * - CLEAR_ANIMATIONS fires after slide duration to reset flags
 * - The effective slide duration shrinks with BOT speed so fast modes stay smooth,
 *   and animations can be disabled entirely for maximum throughput
 *
 * BOT driving strategy:
 * - slow…turbo: setInterval, one move per tick
 * - max + animations ON: requestAnimationFrame, one move per frame
 * - max + animations OFF: requestAnimationFrame + BOT_BURST — the reducer keeps
 *   applying moves until a time budget runs out, so React renders once per burst
 *   instead of once per move
 * At "max" the pace is set by how long the search takes, not by these timers.
 */

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { getBotMove } from "@/lib/botAI";

export type Direction = "up" | "down" | "left" | "right";

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  prevRow?: number; // position before the move (for slide animation)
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
  | { type: "BOT_BURST"; steps: number; budgetMs: number }
  | { type: "NEW_GAME" }
  | { type: "CONTINUE" }
  | { type: "CLEAR_ANIMATIONS" };

const GRID_SIZE = 4;
let nextId = 1;

function createTile(row: number, col: number, value: number): Tile {
  return { id: nextId++, value, row, col, isNew: true };
}

function getEmptyCells(tiles: Tile[]): { row: number; col: number }[] {
  const occupied = new Set(tiles.map(t => `${t.row},${t.col}`));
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
  const bestScore = parseInt(
    localStorage.getItem("cosmicBestScore") || "0",
    10
  );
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
  const grid: number[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(0)
  );
  tiles.forEach(t => (grid[t.row][t.col] = t.value));
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = grid[r][c];
      if (r < GRID_SIZE - 1 && grid[r + 1][c] === v) return true;
      if (c < GRID_SIZE - 1 && grid[r][c + 1] === v) return true;
    }
  }
  return false;
}

function moveTiles(
  tiles: Tile[],
  direction: Direction
): { tiles: Tile[]; scoreGained: number } {
  // Build a grid map: position → tile
  const grid: (Tile | null)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(null)
  );
  tiles.forEach(t => (grid[t.row][t.col] = t));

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

    const compacted = line.filter(t => t !== null) as Tile[];

    const merged: Tile[] = [];
    let i = 0;
    while (i < compacted.length) {
      if (
        i + 1 < compacted.length &&
        compacted[i].value === compacted[i + 1].value
      ) {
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
        const [r, c] = isHorizontal
          ? [primary, secondary]
          : [secondary, primary];
        newTiles.push({
          ...tile,
          row: r,
          col: c,
          prevRow: tile.row, // original position before move
          prevCol: tile.col,
        });
      }
    }
  }

  return { tiles: newTiles, scoreGained };
}

function tilesChanged(before: Tile[], after: Tile[]): boolean {
  if (before.length !== after.length) return true;
  const beforeMap = new Map(before.map(t => [`${t.row},${t.col}`, t.value]));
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
        tiles: state.tiles.map(t => ({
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

      const { tiles: movedTiles, scoreGained } = moveTiles(
        state.tiles,
        action.direction
      );

      if (!tilesChanged(state.tiles, movedTiles)) return state;

      const withNew = addRandomTile(movedTiles);
      const newScore = state.score + scoreGained;
      const newBest = Math.max(newScore, state.bestScore);

      if (newBest > state.bestScore) {
        localStorage.setItem("cosmicBestScore", String(newBest));
      }

      const hasWon =
        !state.continueAfterWin && withNew.some(t => t.value >= 2048);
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
    case "BOT_BURST": {
      // Max-speed BOT: apply many moves in a single action so React renders
      // only once per burst (one render per animation frame). The loop is
      // bounded by a time budget rather than a fixed step count, so it
      // self-tunes to the machine — and keeps full throughput even when the
      // page is hidden and wakeups are throttled to ~1/second.
      if (state.gameOver) return state;

      let tiles = state.tiles;
      let score = state.score;
      let moveCount = state.moveCount;
      let won = state.won;
      let continueAfterWin = state.continueAfterWin;
      let gameOver = false;
      let changed = false;

      const deadline = performance.now() + action.budgetMs;
      for (let i = 0; i < action.steps; i++) {
        if (performance.now() >= deadline) break;
        // The BOT plays through the win screen (same as the interval driver)
        if (won && !continueAfterWin) {
          won = false;
          continueAfterWin = true;
        }
        const dir = getBotMove(tiles);
        if (!dir) break;
        const { tiles: movedTiles, scoreGained } = moveTiles(tiles, dir);
        if (!tilesChanged(tiles, movedTiles)) break;
        tiles = addRandomTile(movedTiles);
        score += scoreGained;
        moveCount++;
        changed = true;
        if (!continueAfterWin && tiles.some(t => t.value >= 2048)) {
          continueAfterWin = true;
        }
        if (!canMove(tiles)) {
          gameOver = true;
          break;
        }
      }

      if (!changed) return state;

      const newBest = Math.max(score, state.bestScore);
      if (newBest > state.bestScore) {
        localStorage.setItem("cosmicBestScore", String(newBest));
      }

      // Bursts run with animations off — strip animation metadata so tiles
      // render statically at their final positions.
      const cleanTiles = tiles.map(t => ({
        ...t,
        isNew: false,
        isMerged: false,
        prevRow: undefined,
        prevCol: undefined,
      }));

      return {
        ...state,
        tiles: cleanTiles,
        score,
        bestScore: newBest,
        gameOver,
        won,
        continueAfterWin,
        moveCount,
      };
    }
    default:
      return state;
  }
}

// BOT speed presets (ms between moves; 0 = max, driven by requestAnimationFrame)
export const BOT_SPEEDS = {
  slow: 600,
  normal: 200,
  fast: 80,
  turbo: 30,
  max: 0,
} as const;

export type BotSpeed = keyof typeof BOT_SPEEDS;

// Base animation duration for slide (ms) — shrinks at high BOT speeds
export const SLIDE_DURATION_MS = 150;

// Effective slide duration for the current mode. Fast modes shorten the
// animation so it finishes before the next move lands.
function effectiveSlideMs(
  botActive: boolean,
  speed: BotSpeed,
  animations: boolean
): number {
  if (!animations) return 0;
  if (!botActive) return SLIDE_DURATION_MS;
  const interval = BOT_SPEEDS[speed];
  if (interval === 0) return 45; // max: one move per ~16ms frame
  return Math.min(SLIDE_DURATION_MS, Math.round(interval * 0.8));
}

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, initGame);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // BOT state
  const [botActive, setBotActive] = useState(false);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>("normal");
  const [botAnimations, setBotAnimations] = useState(true);
  const [botMps, setBotMps] = useState(0); // measured moves per second
  const stateRef = useRef(state);
  stateRef.current = state;

  const slideDurationMs = effectiveSlideMs(botActive, botSpeed, botAnimations);
  const slideMsRef = useRef(slideDurationMs);
  slideMsRef.current = slideDurationMs;

  const scheduleAnimClear = useCallback(() => {
    if (slideMsRef.current === 0) return; // animations disabled — nothing to clear
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    animTimerRef.current = setTimeout(() => {
      dispatch({ type: "CLEAR_ANIMATIONS" });
    }, slideMsRef.current + 60); // slight buffer after slide finishes
  }, []);

  const move = useCallback(
    (direction: Direction) => {
      dispatch({ type: "MOVE", direction });
      scheduleAnimClear();
    },
    [scheduleAnimClear]
  );

  const newGame = useCallback(() => {
    dispatch({ type: "NEW_GAME" });
  }, []);

  const continueGame = useCallback(() => {
    dispatch({ type: "CONTINUE" });
  }, []);

  // BOT tick — one move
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

  // Start/stop BOT driver
  useEffect(() => {
    if (!botActive) return;

    const interval = BOT_SPEEDS[botSpeed];
    if (interval > 0) {
      const id = setInterval(botTick, interval);
      return () => clearInterval(id);
    }

    // "max" speed: drive from requestAnimationFrame while visible.
    // rAF never fires on hidden pages, so fall back to setTimeout there —
    // browsers throttle hidden-page timers to ~1/second, but the burst's
    // time budget lets each wakeup still process a full batch of moves.
    let rafId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const loop = () => {
      if (stopped) return;
      if (botAnimations) {
        // One animated move per frame (~60 moves/s)
        botTick();
      } else {
        // Unlimited: think for a stretch, then render once. The ceiling here is
        // the search itself, not the renderer, so the budget spans a couple of
        // frames — trading update smoothness (which this mode has opted out of)
        // for a larger share of wall time spent deciding moves.
        dispatch({ type: "BOT_BURST", steps: 3000, budgetMs: 24 });
      }
      schedule();
    };
    const schedule = () => {
      if (stopped) return;
      if (document.visibilityState === "hidden") {
        timeoutId = setTimeout(loop, 16);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };
    schedule();
    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [botActive, botSpeed, botAnimations, botTick]);

  // Moves-per-second counter (updated twice a second to keep renders cheap)
  const mpsSampleRef = useRef({ count: 0, time: 0 });
  useEffect(() => {
    if (!botActive) {
      setBotMps(0);
      return;
    }
    mpsSampleRef.current = {
      count: stateRef.current.moveCount,
      time: performance.now(),
    };
    const id = setInterval(() => {
      const now = performance.now();
      const count = stateRef.current.moveCount;
      const dt = (now - mpsSampleRef.current.time) / 1000;
      if (dt > 0)
        setBotMps(Math.round((count - mpsSampleRef.current.count) / dt));
      mpsSampleRef.current = { count, time: now };
    }, 500);
    return () => clearInterval(id);
  }, [botActive]);

  // Stop BOT on game over
  useEffect(() => {
    if (state.gameOver && botActive) {
      setBotActive(false);
    }
  }, [state.gameOver, botActive]);

  const toggleBot = useCallback(() => {
    setBotActive(v => !v);
  }, []);

  const toggleBotAnimations = useCallback(() => {
    setBotAnimations(v => !v);
    // Drop any in-flight animation flags so tiles don't replay stale slides
    dispatch({ type: "CLEAR_ANIMATIONS" });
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
    botAnimations,
    toggleBotAnimations,
    botMps,
    slideDurationMs,
  };
}
