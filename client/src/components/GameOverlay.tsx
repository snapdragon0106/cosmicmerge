/**
 * GameOverlay.tsx
 * Cosmic Merge Puzzle — Game over / Win overlay
 * Design: Cosmic Arcade — dramatic space collapse / supernova effect
 */

import { useEffect, useRef } from "react";

interface GameOverlayProps {
  type: "gameover" | "win";
  score: number;
  onNewGame: () => void;
  onContinue?: () => void;
}

export default function GameOverlay({ type, score, onNewGame, onContinue }: GameOverlayProps) {
  const isWin = type === "win";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        borderRadius: "1.25rem",
        background: isWin
          ? "rgba(10, 8, 30, 0.88)"
          : "rgba(5, 3, 15, 0.88)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        style={{
          textAlign: "center",
          padding: "1.5rem",
        }}
      >
        {/* Icon */}
        <div
          style={{
            fontSize: "3.5rem",
            lineHeight: 1,
            marginBottom: "0.75rem",
            filter: isWin
              ? "drop-shadow(0 0 20px rgba(255, 220, 50, 0.9))"
              : "drop-shadow(0 0 15px rgba(255, 80, 50, 0.7))",
            animation: isWin ? "solar-pulse 1.5s ease-in-out infinite" : undefined,
          }}
        >
          {isWin ? "🪐" : "💫"}
        </div>

        {/* Title */}
        <h2
          style={{
            fontFamily: "'Orbitron', sans-serif",
            fontSize: "1.4rem",
            fontWeight: 900,
            color: isWin ? "#ffdd44" : "#ff6644",
            textShadow: isWin
              ? "0 0 20px rgba(255, 220, 50, 0.8)"
              : "0 0 15px rgba(255, 80, 50, 0.7)",
            marginBottom: "0.375rem",
            letterSpacing: "0.05em",
          }}
        >
          {isWin ? "土星に到達！" : "GAME OVER"}
        </h2>

        {/* Subtitle */}
        <p
          style={{
            fontFamily: "'Exo 2', sans-serif",
            fontSize: "0.8rem",
            color: "rgba(255,255,255,0.65)",
            marginBottom: "0.75rem",
            letterSpacing: "0.05em",
          }}
        >
          {isWin
            ? "さらに先の太陽を目指せ！"
            : "宇宙の旅はここで終わった..."}
        </p>

        {/* Score */}
        <div
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "0.625rem",
            padding: "0.5rem 1.25rem",
            marginBottom: "1rem",
            display: "inline-block",
          }}
        >
          <div
            style={{
              fontFamily: "'Exo 2', sans-serif",
              fontSize: "0.6rem",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.5)",
              marginBottom: 2,
            }}
          >
            最終スコア
          </div>
          <div
            style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: "1.5rem",
              fontWeight: 700,
              color: isWin ? "#ffdd44" : "#ffffff",
              textShadow: isWin ? "0 0 12px rgba(255,220,50,0.7)" : "0 0 8px rgba(255,255,255,0.4)",
            }}
          >
            {score.toLocaleString()}
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: "0.625rem", justifyContent: "center" }}>
          {isWin && onContinue && (
            <button
              className="btn-cosmic"
              onClick={onContinue}
              style={{
                background: "linear-gradient(135deg, #aa8800, #ffcc00)",
                boxShadow: "0 0 15px rgba(255,200,0,0.5)",
              }}
            >
              続ける
            </button>
          )}
          <button className="btn-cosmic" onClick={onNewGame}>
            {isWin ? "最初から" : "再挑戦"}
          </button>
        </div>
      </div>
    </div>
  );
}
