/**
 * GameBoard.tsx
 * Cosmic Merge Puzzle — 4x4 game board with swipe support
 * Design: Cosmic Arcade — space station control panel aesthetic
 */

import { useRef, useCallback } from "react";
import type { Direction, Tile } from "@/hooks/useGame";
import GameTile from "./GameTile";

const GRID_SIZE = 4;
const GAP = 8;

interface GameBoardProps {
  tiles: Tile[];
  onMove: (direction: Direction) => void;
  boardSize: number;
  slideMs: number;
  animationsEnabled: boolean;
}

export default function GameBoard({
  tiles,
  onMove,
  boardSize,
  slideMs,
  animationsEnabled,
}: GameBoardProps) {
  const tileSize = (boardSize - GAP * (GRID_SIZE + 1)) / GRID_SIZE;
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStartRef.current) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) < 20) return; // Too small

      if (absDx > absDy) {
        onMove(dx > 0 ? "right" : "left");
      } else {
        onMove(dy > 0 ? "down" : "up");
      }
      touchStartRef.current = null;
    },
    [onMove]
  );

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div
      className="game-board"
      style={{
        width: boardSize,
        height: boardSize,
        position: "relative",
        touchAction: "none",
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
    >
      {/* Background grid cells */}
      {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
        const row = Math.floor(i / GRID_SIZE);
        const col = i % GRID_SIZE;
        return (
          <div
            key={`cell-${i}`}
            className="grid-cell"
            style={{
              position: "absolute",
              width: tileSize,
              height: tileSize,
              left: col * (tileSize + GAP) + GAP,
              top: row * (tileSize + GAP) + GAP,
            }}
          />
        );
      })}

      {/* Tiles */}
      <div
        style={{
          position: "absolute",
          left: GAP,
          top: GAP,
        }}
      >
        {tiles.map((tile) => (
          <GameTile
            key={tile.id}
            tile={tile}
            tileSize={tileSize}
            gap={GAP}
            slideMs={slideMs}
            animationsEnabled={animationsEnabled}
          />
        ))}
      </div>
    </div>
  );
}
