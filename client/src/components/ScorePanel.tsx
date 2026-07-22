/**
 * ScorePanel.tsx
 * Cosmic Merge Puzzle — HUD score display
 * Design: Cosmic Arcade — spaceship dashboard aesthetic
 */

interface ScorePanelProps {
  score: number;
  bestScore: number;
  moveCount: number;
}

interface StatCardProps {
  label: string;
  value: number;
  accent?: boolean;
  hero?: boolean;
}

function StatCard({ label, value, accent, hero }: StatCardProps) {
  return (
    <div
      className="score-panel"
      style={{
        padding: hero ? "0.625rem 1rem" : "0.5rem 0.875rem",
        minWidth: 80,
        textAlign: "center",
        flex: hero ? 1.3 : 1,
      }}
    >
      <div
        style={{
          fontFamily: "'Exo 2', sans-serif",
          fontSize: "0.6rem",
          fontWeight: 600,
          letterSpacing: "0.15em",
          textTransform: "uppercase" as const,
          color: "rgba(160, 130, 220, 0.7)",
          marginBottom: 4,
        }}
      >
        {label}
      </div>
      <div
        className={hero ? "cosmic-display" : undefined}
        style={{
          fontFamily: hero ? undefined : "'Orbitron', sans-serif",
          fontWeight: hero ? undefined : 700,
          fontSize: hero ? "1.7rem" : "1.05rem",
          fontVariantNumeric: "tabular-nums",
          color: accent ? "#e8c840" : "rgba(230, 220, 255, 0.95)",
          textShadow: accent
            ? "0 0 10px rgba(232, 200, 64, 0.7)"
            : "0 0 8px rgba(160, 130, 255, 0.5)",
          lineHeight: 1,
        }}
      >
        {value.toLocaleString()}
      </div>
    </div>
  );
}

export default function ScorePanel({ score, bestScore, moveCount }: ScorePanelProps) {
  return (
    <div style={{ display: "flex", gap: "0.5rem", width: "100%" }}>
      <StatCard label="スコア" value={score} accent hero />
      <StatCard label="ベスト" value={bestScore} />
      <StatCard label="手数" value={moveCount} />
    </div>
  );
}
