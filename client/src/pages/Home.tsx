/**
 * Home.tsx
 * Cosmic Merge Puzzle — Main game page
 * Design: Cosmic Arcade — retro-futuristic space arcade game
 *
 * Layout: Centered game board with HUD above, BOT panel + guide below
 * Color: Deep space dark with neon purple/blue accents
 * Typography: Orbitron (titles/numbers), Exo 2 (UI)
 *
 * Style Decisions:
 * - First viewport always shows brand title, HUD, and playable board together
 * - Background includes layered starfield depth, purple nebula glow
 * - Every major surface uses neon game-console language: luminous purple-blue panels
 * - Glowing celestial tiles, digital HUD typography, energetic arcade contrast
 * - BOT panel uses green accent when active, purple when idle
 */

import { useEffect, useState } from "react";
import StarfieldBackground from "@/components/StarfieldBackground";
import GameBoard from "@/components/GameBoard";
import ScorePanel from "@/components/ScorePanel";
import CelestialGuide from "@/components/CelestialGuide";
import GameOverlay from "@/components/GameOverlay";
import BotPanel from "@/components/BotPanel";
import { useGame } from "@/hooks/useGame";
import type { BotSpeed } from "@/hooks/useGame";

const MIN_BOARD = 280;
const MAX_BOARD = 440;

export default function Home() {
  const {
    state,
    move,
    newGame,
    continueGame,
    botActive,
    botSpeed,
    setBotSpeed,
    toggleBot,
    startNewBotGame,
  } = useGame();
  const [boardSize, setBoardSize] = useState(360);
  const [showGuide, setShowGuide] = useState(false);

  // Responsive board sizing
  useEffect(() => {
    function updateSize() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const available = Math.min(vw - 32, vh - 230);
      setBoardSize(Math.max(MIN_BOARD, Math.min(MAX_BOARD, available)));
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const showOverlay = state.gameOver || (state.won && !state.continueAfterWin);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      {/* Layered CSS starfield with nebulae */}
      <StarfieldBackground />

      {/* Game UI — scrollable */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          maxWidth: MAX_BOARD + 32,
          padding: "12px 16px 24px",
          gap: "10px",
          height: "100%",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {/* ===== HEADER / BRAND ===== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: 4,
          }}
        >
          {/* Logo + Title */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                background: "radial-gradient(circle at 35% 35%, #ffee88, #ff9900, #cc4400)",
                boxShadow: "0 0 16px rgba(255,160,30,0.9), 0 0 32px rgba(255,100,0,0.5)",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.4rem",
              }}
            >
              ☀️
            </div>
            <div>
              <div
                style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: "1.15rem",
                  fontWeight: 900,
                  color: "#ffffff",
                  textShadow:
                    "0 0 12px rgba(160,100,255,1), 0 0 24px rgba(100,50,200,0.7), 0 0 48px rgba(80,30,160,0.4)",
                  letterSpacing: "0.08em",
                  lineHeight: 1,
                }}
              >
                COSMIC
              </div>
              <div
                style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: "0.52rem",
                  fontWeight: 400,
                  color: "rgba(180,150,255,0.8)",
                  letterSpacing: "0.32em",
                  lineHeight: 1,
                  marginTop: 3,
                }}
              >
                MERGE PUZZLE
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={() => setShowGuide((v) => !v)}
              style={{
                fontFamily: "'Exo 2', sans-serif",
                fontSize: "0.65rem",
                fontWeight: 600,
                letterSpacing: "0.06em",
                background: showGuide
                  ? "rgba(140,80,255,0.3)"
                  : "rgba(80,40,160,0.2)",
                border: `1px solid ${showGuide ? "rgba(180,120,255,0.6)" : "rgba(120,70,220,0.4)"}`,
                borderRadius: "0.5rem",
                color: showGuide ? "rgba(220,190,255,1)" : "rgba(190,160,255,0.85)",
                padding: "0.38rem 0.75rem",
                cursor: "pointer",
                transition: "all 0.15s ease-out",
                boxShadow: showGuide ? "0 0 10px rgba(140,80,255,0.3)" : "none",
              }}
            >
              {showGuide ? "✕ 閉じる" : "📖 図鑑"}
            </button>
            <button
              onClick={newGame}
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: "0.62rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
                background: "linear-gradient(135deg, rgba(100,40,220,0.9), rgba(140,60,255,0.8))",
                border: "1px solid rgba(160,100,255,0.6)",
                borderRadius: "0.5rem",
                color: "white",
                padding: "0.38rem 0.875rem",
                cursor: "pointer",
                transition: "all 0.15s ease-out",
                boxShadow: "0 0 12px rgba(120,60,255,0.5), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            >
              🔄 NEW
            </button>
          </div>
        </div>

        {/* ===== SCORE HUD ===== */}
        <ScorePanel
          score={state.score}
          bestScore={state.bestScore}
          moveCount={state.moveCount}
        />

        {/* ===== GAME BOARD ===== */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          {/* Outer glow ring — green when BOT active */}
          <div
            style={{
              position: "absolute",
              inset: -3,
              borderRadius: "1.5rem",
              background: "transparent",
              boxShadow: botActive
                ? "0 0 0 1px rgba(50,220,120,0.4), 0 0 30px rgba(30,180,80,0.35), 0 0 60px rgba(20,140,60,0.2)"
                : "0 0 0 1px rgba(140,80,255,0.25), 0 0 30px rgba(100,50,200,0.3), 0 0 60px rgba(80,30,160,0.15)",
              pointerEvents: "none",
              zIndex: 1,
              transition: "box-shadow 0.4s ease",
            }}
          />
          <GameBoard
            tiles={state.tiles}
            onMove={move}
            boardSize={boardSize}
          />
          {showOverlay && !botActive && (
            <GameOverlay
              type={state.gameOver ? "gameover" : "win"}
              score={state.score}
              onNewGame={newGame}
              onContinue={state.won ? continueGame : undefined}
            />
          )}
        </div>

        {/* ===== CONTROLS HINT (hidden when BOT active) ===== */}
        {!botActive && (
          <div
            style={{
              display: "flex",
              gap: "6px",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {["↑", "↓", "←", "→"].map((key) => (
              <kbd
                key={key}
                style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  background: "rgba(80,40,160,0.3)",
                  border: "1px solid rgba(140,80,255,0.4)",
                  borderRadius: "0.35rem",
                  color: "rgba(200,170,255,0.85)",
                  padding: "0.2rem 0.45rem",
                  lineHeight: 1.4,
                  boxShadow: "0 0 6px rgba(120,60,255,0.2)",
                }}
              >
                {key}
              </kbd>
            ))}
            <span
              style={{
                fontFamily: "'Exo 2', sans-serif",
                fontSize: "0.6rem",
                color: "rgba(140,120,200,0.55)",
                marginLeft: 4,
              }}
            >
              / WASD / スワイプ
            </span>
          </div>
        )}

        {/* BOT status bar (shown when BOT active) */}
        {botActive && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#44ff88",
                boxShadow: "0 0 8px rgba(60,255,120,0.9)",
                animation: "bot-pulse 0.8s ease-in-out infinite",
              }}
            />
            <span
              style={{
                fontFamily: "'Exo 2', sans-serif",
                fontSize: "0.65rem",
                color: "rgba(80,220,130,0.85)",
                letterSpacing: "0.08em",
              }}
            >
              AI BOT が自動プレイ中...
            </span>
          </div>
        )}

        {/* ===== BOT PANEL ===== */}
        <BotPanel
          botActive={botActive}
          botSpeed={botSpeed}
          onToggle={toggleBot}
          onSpeedChange={(s: BotSpeed) => setBotSpeed(s)}
          onNewBotGame={startNewBotGame}
        />

        {/* ===== CELESTIAL GUIDE ===== */}
        {showGuide && (
          <div
            style={{
              width: "100%",
              background: "rgba(8,5,22,0.85)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(140,80,255,0.3)",
              borderRadius: "1rem",
              padding: "0.875rem",
              boxShadow:
                "0 0 24px rgba(100,50,200,0.25), inset 0 1px 0 rgba(255,255,255,0.06)",
            }}
          >
            <div
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: "0.52rem",
                fontWeight: 700,
                letterSpacing: "0.25em",
                color: "rgba(180,150,255,0.8)",
                textTransform: "uppercase",
                marginBottom: "0.625rem",
                textAlign: "center",
                textShadow: "0 0 8px rgba(160,120,255,0.5)",
              }}
            >
              ✦ 天体進化図鑑 ✦
            </div>
            <CelestialGuide />
          </div>
        )}

        {/* ===== HOW TO PLAY ===== */}
        <div
          style={{
            width: "100%",
            background: "rgba(8,5,22,0.7)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(100,70,180,0.2)",
            borderRadius: "0.875rem",
            padding: "0.75rem 1rem",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
          }}
        >
          <div
            style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: "0.48rem",
              fontWeight: 700,
              letterSpacing: "0.25em",
              color: "rgba(150,120,220,0.65)",
              textTransform: "uppercase",
              marginBottom: "0.375rem",
            }}
          >
            ✦ 遊び方
          </div>
          <div
            style={{
              fontFamily: "'Exo 2', sans-serif",
              fontSize: "0.7rem",
              color: "rgba(190,180,225,0.72)",
              lineHeight: 1.65,
            }}
          >
            同じ天体を合体させて、より大きな天体を作ろう。
            <br />
            🪨 小惑星から始まり 🪐 土星、そして ☀️ 太陽を目指せ！
          </div>
        </div>
      </div>

      <style>{`
        @keyframes bot-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.4); }
        }
      `}</style>
    </div>
  );
}
