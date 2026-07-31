/**
 * Home.tsx
 * Cosmic Merge Puzzle — Main game page
 * Design: Cosmic Arcade — retro-futuristic space arcade game
 *
 * Layout:
 * - Narrow (phones): single centered column — HUD, board, then BOT panel and guide
 * - Wide (desktop): two columns — board on the left, BOT panel / guide / help on the
 *   right, so the whole UI fits one screen instead of running off the bottom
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

import { useLayoutEffect, useRef, useState } from "react";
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

// Side column (BOT panel, guide, help) shown next to the board on wide screens
const SIDE_WIDTH = 300;
const COLUMN_GAP = 16;
const ROW_GAP = 10;
const PAGE_PAD_X = 32; // 16px each side
const PAGE_PAD_Y = 36; // 12 top + 24 bottom

// Two columns as soon as the board can keep its minimum size beside the side
// column — below that the side column stacks under the board
const WIDE_MIN_WIDTH = MIN_BOARD + SIDE_WIDTH + COLUMN_GAP + PAGE_PAD_X;

// In stacked mode, leave the top of the BOT panel peeking above the fold so it
// is obvious the page scrolls
const SIDE_PEEK = 64;

function clamp(min: number, max: number, v: number): number {
  return Math.max(min, Math.min(max, v));
}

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
    botAnimations,
    toggleBotAnimations,
    botMps,
    slideDurationMs,
  } = useGame();
  const [boardSize, setBoardSize] = useState(360);
  const [isWide, setIsWide] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  // Responsive board sizing.
  // The vertical budget is measured from the elements actually stacked above and
  // below the board rather than a hard-coded constant, so changes to the HUD or
  // hint row can't push the board off-screen.
  useLayoutEffect(() => {
    function updateSize() {
      const wide = window.innerWidth >= WIDE_MIN_WIDTH;

      // Prefer the scroll container's height over window.innerHeight: on mobile
      // the visible height changes when browser chrome slides away without a
      // matching innerHeight update
      const vh = scrollerRef.current?.clientHeight ?? window.innerHeight;

      const headerH = headerRef.current?.offsetHeight ?? 46;
      const scoreH = scoreRef.current?.offsetHeight ?? 74;
      const hintH = hintRef.current?.offsetHeight ?? 28;
      // Everything sharing the board's column, plus page padding and row gaps
      const stackH = PAGE_PAD_Y + headerH + scoreH + hintH + ROW_GAP * 3;

      // Derive the container width from the mode rather than measuring it, so a
      // mode switch doesn't size the board against the previous layout's width
      const containerW = Math.min(
        window.innerWidth,
        wide
          ? MAX_BOARD + SIDE_WIDTH + COLUMN_GAP + PAGE_PAD_X
          : MAX_BOARD + PAGE_PAD_X
      );

      const availH = vh - stackH - (wide ? 0 : SIDE_PEEK);
      const availW = wide
        ? containerW - PAGE_PAD_X - SIDE_WIDTH - COLUMN_GAP
        : containerW - PAGE_PAD_X;

      setIsWide(wide);
      setBoardSize(prev => {
        const next = clamp(MIN_BOARD, MAX_BOARD, Math.min(availW, availH));
        return next === prev ? prev : next;
      });
    }

    updateSize();
    window.addEventListener("resize", updateSize);

    // Catches what the resize event misses: the container itself changing size,
    // fonts finishing loading, and the hint row swapping content
    const observer = new ResizeObserver(updateSize);
    for (const ref of [scrollerRef, headerRef, scoreRef, hintRef]) {
      if (ref.current) observer.observe(ref.current);
    }
    return () => {
      window.removeEventListener("resize", updateSize);
      observer.disconnect();
    };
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
        ref={scrollerRef}
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          maxWidth: isWide
            ? MAX_BOARD + SIDE_WIDTH + COLUMN_GAP + PAGE_PAD_X
            : MAX_BOARD + PAGE_PAD_X,
          padding: "12px 16px 24px",
          gap: `${ROW_GAP}px`,
          height: "100%",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {/* ===== HEADER / BRAND ===== */}
        <div
          ref={headerRef}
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
              className="cosmic-icon-chip"
              style={{
                width: 42,
                height: 42,
                background:
                  "radial-gradient(circle at 35% 35%, #ffee88, #ff9900, #cc4400)",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.3), 0 0 16px rgba(255,160,30,0.9), 0 0 32px rgba(255,100,0,0.5)",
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
              onClick={() => setShowGuide(v => !v)}
              className="cosmic-press"
              style={{
                fontFamily: "'Exo 2', sans-serif",
                fontSize: "0.65rem",
                fontWeight: 600,
                letterSpacing: "0.06em",
                background: showGuide
                  ? "rgba(140,80,255,0.3)"
                  : "rgba(80,40,160,0.2)",
                border: `1px solid ${showGuide ? "rgba(180,120,255,0.6)" : "rgba(120,70,220,0.4)"}`,
                borderRadius: "9999px",
                color: showGuide
                  ? "rgba(220,190,255,1)"
                  : "rgba(190,160,255,0.85)",
                padding: "0.38rem 0.875rem",
                cursor: "pointer",
                transition:
                  "background var(--dur-micro) var(--ease-smooth), box-shadow var(--dur-micro) var(--ease-smooth)",
                boxShadow: showGuide
                  ? "inset 0 1px 0 rgba(255,255,255,0.14), 0 0 10px rgba(140,80,255,0.3)"
                  : "none",
              }}
            >
              {showGuide ? "✕ 閉じる" : "📖 図鑑"}
            </button>
            <button
              onClick={newGame}
              className="btn-cosmic"
              style={{
                fontSize: "0.62rem",
                padding: "0.38rem 0.875rem",
              }}
            >
              🔄 NEW
            </button>
          </div>
        </div>

        {/* ===== MAIN — board column, plus side column on wide screens ===== */}
        <div
          style={{
            display: "flex",
            flexDirection: isWide ? "row" : "column",
            alignItems: isWide ? "flex-start" : "center",
            justifyContent: "center",
            gap: isWide ? COLUMN_GAP : ROW_GAP,
            width: "100%",
          }}
        >
          {/* ---- Board column ---- */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: ROW_GAP,
              width: isWide ? boardSize : "100%",
              flexShrink: 0,
            }}
          >
            {/* ===== SCORE HUD ===== */}
            <div ref={scoreRef} style={{ width: "100%" }}>
              <ScorePanel
                score={state.score}
                bestScore={state.bestScore}
                moveCount={state.moveCount}
              />
            </div>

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
                slideMs={slideDurationMs}
                animationsEnabled={botAnimations}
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

            {/* ===== CONTROLS HINT / BOT STATUS (measured for board sizing) ===== */}
            <div ref={hintRef} style={{ width: "100%" }}>
              {!botActive && (
                <div
                  style={{
                    display: "flex",
                    gap: "6px",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {["↑", "↓", "←", "→"].map(key => (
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
            </div>
          </div>

          {/* ---- Side column (stacks under the board on narrow screens) ---- */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: ROW_GAP,
              width: isWide ? SIDE_WIDTH : "100%",
              flexShrink: 0,
            }}
          >
            {/* ===== BOT PANEL ===== */}
            <BotPanel
              botActive={botActive}
              botSpeed={botSpeed}
              botAnimations={botAnimations}
              botMps={botMps}
              onToggle={toggleBot}
              onSpeedChange={(s: BotSpeed) => setBotSpeed(s)}
              onToggleAnimations={toggleBotAnimations}
              onNewBotGame={startNewBotGame}
            />

            {/* ===== CELESTIAL GUIDE ===== */}
            {showGuide && (
              <div
                className="cosmic-glass"
                style={{
                  width: "100%",
                  background: "rgba(8,5,22,0.42)",
                  backdropFilter: "blur(32px) saturate(2.4)",
                  border: "1px solid rgba(140,80,255,0.4)",
                  borderRadius: "1rem",
                  padding: "0.875rem",
                  boxShadow:
                    "inset 0 1px 0 var(--glass-hi), inset 0 -1px 0 var(--glass-lo), 0 0 24px rgba(100,50,200,0.25)",
                }}
              >
                <div
                  className="cosmic-section-label"
                  style={{
                    fontFamily: "'Orbitron', sans-serif",
                    fontSize: "0.52rem",
                    marginBottom: "0.625rem",
                    textShadow: "0 0 8px rgba(160,120,255,0.5)",
                  }}
                >
                  ✦ 天体進化図鑑
                </div>
                <CelestialGuide />
              </div>
            )}

            {/* ===== HOW TO PLAY ===== */}
            <div
              className="cosmic-glass"
              style={{
                width: "100%",
                background: "rgba(8,5,22,0.35)",
                backdropFilter: "blur(24px) saturate(2.2)",
                border: "1px solid rgba(100,70,180,0.3)",
                borderRadius: "0.875rem",
                padding: "0.75rem 1rem",
                boxShadow:
                  "inset 0 1px 0 var(--glass-hi), inset 0 -1px 0 var(--glass-lo)",
              }}
            >
              <div
                className="cosmic-section-label"
                style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: "0.48rem",
                  color: "rgba(150,120,220,0.65)",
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
