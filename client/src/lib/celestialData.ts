/**
 * celestialData.ts
 * Cosmic Merge Puzzle — Celestial body definitions for each tile value
 */

export interface CelestialBody {
  value: number;
  name: string;
  nameJa: string;
  emoji: string;
  description: string;
  particleColor: string;
  glowColor: string;
}

export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    value: 2,
    name: "Asteroid",
    nameJa: "小惑星",
    emoji: "🪨",
    description: "宇宙を漂う岩石の欠片",
    particleColor: "#aaaaaa",
    glowColor: "rgba(180,180,200,0.6)",
  },
  {
    value: 4,
    name: "Meteor",
    nameJa: "流れ星",
    emoji: "⭐",
    description: "大気圏で輝く流れ星",
    particleColor: "#aabbff",
    glowColor: "rgba(150,180,255,0.6)",
  },
  {
    value: 8,
    name: "Comet",
    nameJa: "彗星",
    emoji: "☄️",
    description: "氷と塵の尾を引く彗星",
    particleColor: "#88ccff",
    glowColor: "rgba(100,180,255,0.7)",
  },
  {
    value: 16,
    name: "Moon",
    nameJa: "月",
    emoji: "🌕",
    description: "クレーターに覆われた衛星",
    particleColor: "#eeeebb",
    glowColor: "rgba(230,230,180,0.7)",
  },
  {
    value: 32,
    name: "Blood Moon",
    nameJa: "赤い月",
    emoji: "🌒",
    description: "赤く染まる神秘の月",
    particleColor: "#ff8888",
    glowColor: "rgba(220,80,80,0.7)",
  },
  {
    value: 64,
    name: "Mercury",
    nameJa: "水星",
    emoji: "🌑",
    description: "太陽に最も近い岩石惑星",
    particleColor: "#ccaa88",
    glowColor: "rgba(180,150,100,0.7)",
  },
  {
    value: 128,
    name: "Venus",
    nameJa: "金星",
    emoji: "🌟",
    description: "厚い雲に覆われた灼熱の惑星",
    particleColor: "#ffdd88",
    glowColor: "rgba(240,200,80,0.7)",
  },
  {
    value: 256,
    name: "Earth",
    nameJa: "地球",
    emoji: "🌍",
    description: "生命溢れる青い惑星",
    particleColor: "#88ccff",
    glowColor: "rgba(80,160,220,0.7)",
  },
  {
    value: 512,
    name: "Mars",
    nameJa: "火星",
    emoji: "🔴",
    description: "赤い砂漠が広がる惑星",
    particleColor: "#ff8855",
    glowColor: "rgba(220,100,60,0.8)",
  },
  {
    value: 1024,
    name: "Jupiter",
    nameJa: "木星",
    emoji: "🟠",
    description: "縞模様の巨大ガス惑星",
    particleColor: "#ffaa66",
    glowColor: "rgba(240,150,60,0.8)",
  },
  {
    value: 2048,
    name: "Saturn",
    nameJa: "土星",
    emoji: "🪐",
    description: "美しいリングを持つ惑星",
    particleColor: "#ffdd66",
    glowColor: "rgba(255,220,80,0.9)",
  },
  {
    value: 4096,
    name: "Sun",
    nameJa: "太陽",
    emoji: "☀️",
    description: "燃え盛る恒星 — 最高の天体！",
    particleColor: "#ffaa22",
    glowColor: "rgba(255,140,30,1.0)",
  },
];

export function getCelestialBody(value: number): CelestialBody {
  const body = CELESTIAL_BODIES.find((b) => b.value === value);
  if (body) return body;
  // For values beyond 4096
  return {
    value,
    name: "Supernova",
    nameJa: "超新星",
    emoji: "💥",
    description: "宇宙最大の爆発現象",
    particleColor: "#ffffff",
    glowColor: "rgba(255,255,255,1.0)",
  };
}

export function getTileClassName(value: number): string {
  const knownValues = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];
  if (knownValues.includes(value)) return `tile-${value}`;
  return "tile-4096"; // fallback to sun style for ultra-high values
}
