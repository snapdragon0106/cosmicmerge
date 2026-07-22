/**
 * BotPanel.tsx
 * Cosmic Merge Puzzle — BOT control panel
 * Design: Cosmic Arcade — AI autopilot HUD
 */

import { BOT_SPEEDS, type BotSpeed } from "@/hooks/useGame";

interface BotPanelProps {
  botActive: boolean;
  botSpeed: BotSpeed;
  onToggle: () => void;
  onSpeedChange: (speed: BotSpeed) => void;
  onNewBotGame: () => void;
}

const SPEED_LABELS: Record<BotSpeed, string> = {
  slow: "低速",
  normal: "普通",
  fast: "高速",
  turbo: "超高速",
};

const SPEED_COLORS: Record<BotSpeed, string> = {
  slow: "#44aaff",
  normal: "#44ffaa",
  fast: "#ffcc44",
  turbo: "#ff6644",
};

export default function BotPanel({
  botActive,
  botSpeed,
  onToggle,
  onSpeedChange,
  onNewBotGame,
}: BotPanelProps) {
  const speeds = Object.keys(BOT_SPEEDS) as BotSpeed[];

  return (
    <div
      className="cosmic-glass"
      style={{
        width: "100%",
        background: botActive
          ? "rgba(10, 30, 20, 0.78)"
          : "rgba(8, 5, 22, 0.7)",
        border: `1px solid ${botActive ? "rgba(50, 220, 120, 0.45)" : "rgba(100, 70, 200, 0.3)"}`,
        borderRadius: "1rem",
        padding: "0.75rem 0.875rem",
        boxShadow: botActive
          ? "inset 0 1px 0 var(--glass-hi), inset 0 -1px 0 var(--glass-lo), 0 0 24px rgba(40, 200, 100, 0.25)"
          : "inset 0 1px 0 var(--glass-hi), inset 0 -1px 0 var(--glass-lo), 0 0 16px rgba(80, 40, 180, 0.18)",
        transition: "background var(--dur-standard) var(--ease-smooth), border var(--dur-standard) var(--ease-smooth), box-shadow var(--dur-standard) var(--ease-smooth)",
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.625rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Status indicator */}
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: botActive ? "#44ff88" : "rgba(150,130,200,0.4)",
              boxShadow: botActive ? "0 0 8px rgba(60,255,120,0.8)" : "none",
              transition: "all 0.3s ease",
              animation: botActive ? "bot-pulse 1.2s ease-in-out infinite" : "none",
            }}
          />
          <span
            style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: "0.6rem",
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: botActive ? "#66ffaa" : "rgba(160, 130, 220, 0.75)",
              textTransform: "uppercase",
              textShadow: botActive ? "0 0 8px rgba(60,255,120,0.5)" : "none",
              transition: "all 0.3s ease",
            }}
          >
            🤖 AI BOT {botActive ? "— 稼働中" : "— 待機中"}
          </span>
        </div>

        {/* Toggle button */}
        <button
          onClick={onToggle}
          className="cosmic-press"
          style={{
            fontFamily: "'Orbitron', sans-serif",
            fontSize: "0.58rem",
            fontWeight: 700,
            letterSpacing: "0.08em",
            background: botActive
              ? "linear-gradient(135deg, rgba(200,50,50,0.8), rgba(255,80,60,0.7))"
              : "linear-gradient(135deg, rgba(30,160,80,0.8), rgba(50,220,100,0.7))",
            border: `1px solid ${botActive ? "rgba(255,100,80,0.6)" : "rgba(60,220,120,0.6)"}`,
            borderRadius: "9999px",
            color: "white",
            padding: "0.3rem 0.9rem",
            cursor: "pointer",
            transition: "transform var(--dur-press) var(--ease-spring), box-shadow var(--dur-standard) var(--ease-smooth)",
            boxShadow: botActive
              ? "inset 0 1px 0 rgba(255,255,255,0.2), 0 0 10px rgba(255,80,60,0.4)"
              : "inset 0 1px 0 rgba(255,255,255,0.2), 0 0 10px rgba(40,200,90,0.4)",
          }}
        >
          {botActive ? "⏹ 停止" : "▶ 開始"}
        </button>
      </div>

      {/* Speed selector */}
      <div
        style={{
          display: "flex",
          gap: "0.375rem",
          alignItems: "center",
          marginBottom: "0.5rem",
        }}
      >
        <span
          style={{
            fontFamily: "'Exo 2', sans-serif",
            fontSize: "0.58rem",
            color: "rgba(150,130,200,0.65)",
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
            marginRight: 2,
          }}
        >
          速度：
        </span>
        {speeds.map((speed) => {
          const isSelected = botSpeed === speed;
          const color = SPEED_COLORS[speed];
          return (
            <button
              key={speed}
              onClick={() => onSpeedChange(speed)}
              className="cosmic-press"
              style={{
                fontFamily: "'Exo 2', sans-serif",
                fontSize: "0.6rem",
                fontWeight: isSelected ? 700 : 400,
                background: isSelected
                  ? `rgba(${hexToRgb(color)}, 0.25)`
                  : "rgba(255,255,255,0.04)",
                border: `1px solid ${isSelected ? color + "99" : "rgba(255,255,255,0.1)"}`,
                borderRadius: "9999px",
                color: isSelected ? color : "rgba(180,160,220,0.6)",
                padding: "0.25rem 0.6rem",
                cursor: "pointer",
                transition: "background var(--dur-micro) var(--ease-smooth), color var(--dur-micro) var(--ease-smooth), box-shadow var(--dur-micro) var(--ease-smooth)",
                boxShadow: isSelected ? `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 8px ${color}44` : "none",
                flex: 1,
                textAlign: "center",
              }}
            >
              {SPEED_LABELS[speed]}
            </button>
          );
        })}
      </div>

      {/* New game with BOT */}
      <button
        onClick={onNewBotGame}
        className="cosmic-press"
        style={{
          width: "100%",
          fontFamily: "'Orbitron', sans-serif",
          fontSize: "0.58rem",
          fontWeight: 700,
          letterSpacing: "0.1em",
          background: "linear-gradient(135deg, rgba(60,30,140,0.7), rgba(100,50,200,0.6))",
          border: "1px solid rgba(140,80,255,0.4)",
          borderRadius: "9999px",
          color: "rgba(200,180,255,0.9)",
          padding: "0.4rem",
          cursor: "pointer",
          transition: "box-shadow var(--dur-standard) var(--ease-smooth)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), 0 0 8px rgba(100,50,200,0.25)",
        }}
      >
        🚀 BOTで新規ゲーム開始
      </button>

      <style>{`
        @keyframes bot-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.3); }
        }
      `}</style>
    </div>
  );
}

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "255,255,255";
  return `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`;
}
