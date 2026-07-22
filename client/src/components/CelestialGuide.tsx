/**
 * CelestialGuide.tsx
 * Cosmic Merge Puzzle — Celestial body evolution guide
 * Design: Cosmic Arcade — compact reference panel
 */

import { CELESTIAL_BODIES } from "@/lib/celestialData";
import { getTileClassName } from "@/lib/celestialData";

export default function CelestialGuide() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(6, 1fr)",
        gap: "0.375rem",
        width: "100%",
      }}
    >
      {CELESTIAL_BODIES.map((body) => (
        <div
          key={body.value}
          className={getTileClassName(body.value)}
          style={{
            borderRadius: "0.5rem",
            padding: "0.35rem 0.2rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
          }}
          title={`${body.nameJa} (${body.value}): ${body.description}`}
        >
          <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>{body.emoji}</span>
          <span
            style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: "0.55rem",
              fontWeight: 700,
              color: "rgba(255,255,255,0.9)",
              lineHeight: 1,
            }}
          >
            {body.value}
          </span>
          <span
            style={{
              fontFamily: "'Exo 2', sans-serif",
              fontSize: "0.5rem",
              color: "rgba(255,255,255,0.65)",
              lineHeight: 1,
              textAlign: "center",
            }}
          >
            {body.nameJa}
          </span>
        </div>
      ))}
    </div>
  );
}
