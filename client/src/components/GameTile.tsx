/**
 * GameTile.tsx
 * Cosmic Merge Puzzle — Individual tile with framer-motion animations
 * Design: Cosmic Arcade — glowing celestial bodies
 *
 * Animation strategy:
 * - Slide: framer-motion `animate` on x/y (GPU transform, not left/top)
 *   The tile starts at prevRow/prevCol offset and animates to 0,0 (its actual position)
 * - Merge pop: scale 1 → 1.22 → 1 with spring physics
 * - New tile: scale 0.1 → 1 with spring bounce
 * - Particle burst on merge: Canvas overlay
 */

import { useEffect, useRef } from "react";
import { motion, useAnimation } from "framer-motion";
import type { Tile } from "@/hooks/useGame";
import { getCelestialBody, getTileClassName } from "@/lib/celestialData";

interface GameTileProps {
  tile: Tile;
  tileSize: number;
  gap: number;
  slideMs: number;             // effective slide duration (shrinks at high BOT speed)
  animationsEnabled: boolean;  // false = render statically for max throughput
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

// Snappy ease-out for slides
const SLIDE_EASE = [0.23, 1, 0.32, 1] as const;

// Below this slide duration, merge pops and particles are skipped — at such
// speeds they would overlap constantly and just burn frame time.
const EFFECTS_MIN_SLIDE_MS = 50;

export default function GameTile({ tile, tileSize, gap, slideMs, animationsEnabled }: GameTileProps) {
  const celestial = getCelestialBody(tile.value);
  const tileClass = getTileClassName(tile.value);
  const controls = useAnimation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animRef = useRef<number>(0);
  const didMergeRef = useRef(false);

  // Final position in pixels (absolute within the tile layer)
  const finalLeft = tile.col * (tileSize + gap);
  const finalTop = tile.row * (tileSize + gap);

  // Offset from previous position (used as initial translate)
  const prevLeft = tile.prevCol !== undefined ? tile.prevCol * (tileSize + gap) : finalLeft;
  const prevTop = tile.prevRow !== undefined ? tile.prevRow * (tileSize + gap) : finalTop;
  const dx = prevLeft - finalLeft;
  const dy = prevTop - finalTop;

  // Trigger slide animation whenever position changes
  useEffect(() => {
    if (!animationsEnabled) {
      // Static rendering: snap straight to the final position
      controls.set({ x: 0, y: 0, scale: 1, opacity: 1 });
      return;
    }
    const slideS = slideMs / 1000;
    if (tile.isNew) {
      // New tile: pop in from scale 0
      controls.set({ x: 0, y: 0, scale: 0.1, opacity: 0 });
      controls.start({
        scale: 1,
        opacity: 1,
        transition: {
          type: "spring",
          stiffness: 500,
          damping: 22,
          mass: 0.6,
          delay: slideS * 0.6, // appear after slide settles
        },
      });
    } else if (dx !== 0 || dy !== 0) {
      // Slide from previous position
      controls.set({ x: dx, y: dy, scale: 1, opacity: 1 });
      controls.start({
        x: 0,
        y: 0,
        transition: {
          duration: slideS,
          ease: SLIDE_EASE,
        },
      });
    } else {
      controls.set({ x: 0, y: 0, scale: 1, opacity: 1 });
    }
  }, [tile.row, tile.col, tile.isNew, animationsEnabled]);

  // Merge pop burst — skipped at high speed where pops would constantly overlap
  const showEffects = animationsEnabled && slideMs >= EFFECTS_MIN_SLIDE_MS;
  useEffect(() => {
    if (tile.isMerged && !didMergeRef.current) {
      didMergeRef.current = true;
      if (!showEffects) return;
      // Wait for slide to finish, then pop
      const t = setTimeout(() => {
        controls.start({
          scale: [1, 1.22, 0.95, 1],
          transition: {
            duration: 0.32,
            times: [0, 0.35, 0.7, 1],
            ease: "easeOut",
          },
        });
        spawnParticles();
      }, slideMs);
      return () => clearTimeout(t);
    }
    if (!tile.isMerged) {
      didMergeRef.current = false;
    }
  }, [tile.isMerged, showEffects]);

  function spawnParticles() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const count = 16;
    particlesRef.current = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const speed = 2.5 + Math.random() * 3.5;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: 2.5 + Math.random() * 2.5,
        color: celestial.particleColor,
      };
    });

    let lastTime = performance.now();
    function animateParticles(now: number) {
      const dt = Math.min((now - lastTime) / 16, 3);
      lastTime = now;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.09 * dt;
        p.life -= 0.025 * dt;
        if (p.life > 0) {
          alive = true;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      if (alive) {
        animRef.current = requestAnimationFrame(animateParticles);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(animateParticles);
  }

  useEffect(() => {
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  // Adaptive font sizes
  const digits = String(tile.value).length;
  const baseFontSize = tileSize * 0.19;
  const fontSize = digits <= 3 ? baseFontSize : baseFontSize * (3.2 / digits);
  const emojiSize = tileSize * 0.36;
  const nameFontSize = Math.max(tileSize * 0.09, 8);

  return (
    <motion.div
      className={`tile ${tileClass}`}
      animate={controls}
      style={{
        width: tileSize,
        height: tileSize,
        left: finalLeft,
        top: finalTop,
        zIndex: tile.isMerged ? 10 : 5,
        gap: 1,
        // Use transform for GPU-accelerated animation
        position: "absolute",
        willChange: animationsEnabled ? "transform" : undefined,
      }}
    >
      {/* Particle canvas — centered over tile (only mounted when effects run) */}
      {showEffects && (
        <canvas
          ref={canvasRef}
          width={tileSize * 2.5}
          height={tileSize * 2.5}
          style={{
            position: "absolute",
            left: -(tileSize * 0.75),
            top: -(tileSize * 0.75),
            pointerEvents: "none",
            zIndex: 20,
          }}
        />
      )}

      {/* Celestial emoji */}
      <span
        style={{
          fontSize: emojiSize,
          lineHeight: 1,
          filter: `drop-shadow(0 0 6px ${celestial.glowColor})`,
          display: "block",
        }}
        aria-hidden="true"
      >
        {celestial.emoji}
      </span>

      {/* Value */}
      <span
        style={{
          fontFamily: "'Orbitron', sans-serif",
          fontSize,
          fontWeight: 700,
          color: "rgba(255,255,255,0.95)",
          textShadow: `0 0 8px ${celestial.glowColor}, 0 1px 2px rgba(0,0,0,0.5)`,
          lineHeight: 1,
        }}
      >
        {tile.value}
      </span>

      {/* Name label */}
      <span
        style={{
          fontFamily: "'Exo 2', sans-serif",
          fontSize: nameFontSize,
          fontWeight: 600,
          color: "rgba(255,255,255,0.72)",
          letterSpacing: "0.03em",
          lineHeight: 1,
          textAlign: "center",
          padding: "0 3px",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          maxWidth: "92%",
        }}
      >
        {celestial.nameJa}
      </span>
    </motion.div>
  );
}
