/**
 * StarfieldBackground.tsx
 * Cosmic Merge Puzzle — Layered CSS starfield background
 * Design: Cosmic Arcade — deep space with CSS-animated stars and nebulae
 * Note: Uses CSS animations instead of Canvas so screenshots capture the visual correctly
 */

import { useMemo } from "react";

interface StarDot {
  x: number;
  y: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
}

function generateStars(count: number, seed: number): StarDot[] {
  const stars: StarDot[] = [];
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const x = ((s >>> 0) % 10000) / 100;
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const y = ((s >>> 0) % 10000) / 100;
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const size = (((s >>> 0) % 100) / 100) * 1.8 + 0.3;
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const opacity = (((s >>> 0) % 100) / 100) * 0.6 + 0.2;
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const duration = (((s >>> 0) % 100) / 100) * 3 + 2;
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const delay = (((s >>> 0) % 100) / 100) * 4;
    stars.push({ x, y, size, opacity, duration, delay });
  }
  return stars;
}

export default function StarfieldBackground() {
  const stars = useMemo(() => generateStars(180, 42), []);
  const brightStars = useMemo(() => generateStars(25, 99), []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {/* Deep space gradient base */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `
            radial-gradient(ellipse 80% 60% at 20% 30%, rgba(80, 30, 160, 0.35) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 70%, rgba(20, 60, 160, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse 50% 40% at 50% 90%, rgba(10, 100, 130, 0.18) 0%, transparent 50%),
            linear-gradient(160deg, #0d0a2e 0%, #070518 45%, #030310 100%)
          `,
        }}
      />

      {/* Nebula glow layers */}
      <div
        style={{
          position: "absolute",
          width: "60%",
          height: "60%",
          left: "5%",
          top: "10%",
          background: "radial-gradient(ellipse, rgba(100, 40, 220, 0.18) 0%, transparent 70%)",
          filter: "blur(40px)",
          animation: "nebula-drift1 12s ease-in-out infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "50%",
          height: "50%",
          right: "5%",
          bottom: "15%",
          background: "radial-gradient(ellipse, rgba(20, 80, 200, 0.15) 0%, transparent 70%)",
          filter: "blur(50px)",
          animation: "nebula-drift2 15s ease-in-out infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "40%",
          height: "40%",
          left: "30%",
          top: "40%",
          background: "radial-gradient(ellipse, rgba(60, 20, 180, 0.12) 0%, transparent 70%)",
          filter: "blur(60px)",
          animation: "nebula-drift3 18s ease-in-out infinite",
        }}
      />

      {/* Regular stars */}
      {stars.map((star, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size,
            height: star.size,
            borderRadius: "50%",
            background: "white",
            opacity: star.opacity,
            animation: `twinkle ${star.duration}s ease-in-out infinite`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}

      {/* Bright stars with cross glow */}
      {brightStars.map((star, i) => (
        <div
          key={`bright-${i}`}
          style={{
            position: "absolute",
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size * 1.5 + 1,
            height: star.size * 1.5 + 1,
            borderRadius: "50%",
            background: "white",
            opacity: star.opacity * 0.9,
            boxShadow: `0 0 ${star.size * 4}px ${star.size * 2}px rgba(200, 220, 255, 0.4)`,
            animation: `twinkle ${star.duration * 1.3}s ease-in-out infinite`,
            animationDelay: `${star.delay * 1.2}s`,
          }}
        />
      ))}

      {/* Shooting stars */}
      <div className="shooting-star-1" />
      <div className="shooting-star-2" />

      <style>{`
        @keyframes nebula-drift1 {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 1; }
          33% { transform: translate(3%, 2%) scale(1.05); opacity: 0.8; }
          66% { transform: translate(-2%, 3%) scale(0.95); opacity: 1.1; }
        }
        @keyframes nebula-drift2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-3%, -2%) scale(1.08); }
        }
        @keyframes nebula-drift3 {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 1; }
          40% { transform: translate(2%, -3%) scale(1.1); opacity: 0.7; }
          80% { transform: translate(-1%, 2%) scale(0.9); opacity: 1.2; }
        }
        @keyframes twinkle {
          0%, 100% { opacity: var(--base-opacity, 0.3); transform: scale(1); }
          50% { opacity: 1; transform: scale(1.4); }
        }
        @keyframes shoot1 {
          0% { transform: translate(0, 0) rotate(35deg); opacity: 0; }
          5% { opacity: 1; }
          30% { opacity: 0.8; }
          100% { transform: translate(400px, 200px) rotate(35deg); opacity: 0; }
        }
        @keyframes shoot2 {
          0% { transform: translate(0, 0) rotate(25deg); opacity: 0; }
          5% { opacity: 1; }
          30% { opacity: 0.7; }
          100% { transform: translate(350px, 150px) rotate(25deg); opacity: 0; }
        }
        .shooting-star-1 {
          position: absolute;
          left: 10%;
          top: 15%;
          width: 100px;
          height: 1.5px;
          background: linear-gradient(to right, transparent, white, transparent);
          border-radius: 2px;
          animation: shoot1 6s linear infinite;
          animation-delay: 2s;
          opacity: 0;
        }
        .shooting-star-2 {
          position: absolute;
          left: 40%;
          top: 8%;
          width: 80px;
          height: 1px;
          background: linear-gradient(to right, transparent, rgba(200,220,255,0.9), transparent);
          border-radius: 2px;
          animation: shoot2 9s linear infinite;
          animation-delay: 6s;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}
