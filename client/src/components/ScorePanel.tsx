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
}

function StatCard({ label, value, accent }: StatCardProps) {
  return (
    <div
      style={{
        background: "rgba(12, 8, 35, 0.75)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(140, 80, 255, 0.28)",
        borderRadius: "0.875rem",
        boxShadow: "0 0 16px rgba(100, 50, 200, 0.18)",
        padding: "0.5rem 0.875rem",
        minWidth: 80,
        textAlign: "center",
        flex: 1,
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
        style={{
          fontFamily: "'Orbitron', sans-serif",
          fontWeight: 700,
          fontSize: "1.05rem",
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
      <StatCard label="スコア" value={score} accent />
      <StatCard label="ベスト" value={bestScore} />
      <StatCard label="手数" value={moveCount} />
    </div>
  );
}
