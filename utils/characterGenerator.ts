import { VisualFeatures } from '../types';

// String hash for consistent NPC generation
export const stringToSeed = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

// Better PRNG: hash-based selection avoids correlated features
// Uses a simple mulberry32-style step so each feature pick is independent
export const hashStep = (seed: number): number => {
  let t = (seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0);
};

const pick = <T,>(arr: T[], seed: number, slot: number): T => {
  const h = hashStep(seed + slot * 7919); // 7919 is prime, spreads slots apart
  return arr[h % arr.length];
};

// Grayscale palettes — keeping the pen-on-paper aesthetic
const SKIN_SHADES = [
  '#f4f1ea', // very light (paper-like)
  '#ede8df', // light
  '#e0d8cc', // warm medium
  '#d4c9b8', // medium
  '#c4b8a8', // darker medium
  '#b0a090', // dark
];

const HAIR_SHADES = [
  '#1a1a1a', // near black
  '#2a2a2a', // very dark
  '#3a3530', // dark warm
  '#5a5550', // medium dark
  '#7a7570', // medium (salt & pepper)
  '#9a9590', // light grey
];

const MALE_COLLARS: VisualFeatures['collar'][] = ['open', 'button_up', 'turtleneck', 'vneck'];
const FEMALE_COLLARS: VisualFeatures['collar'][] = ['dress_collar', 'vneck', 'button_up', 'open'];

export const generateVisualFeatures = (seed: number, gender: 'Male' | 'Female'): VisualFeatures => {
  const isMale = gender === 'Male';
  const age = 20 + (hashStep(seed) % 40);

  return {
    gender,
    faceShape: pick(['oval', 'square', 'angular', 'round', 'long'], seed, 0),
    hairStyle: isMale
      ? pick(['neat_part', 'slick_back', 'pompadour', 'messy', 'receding', 'bald'], seed, 1)
      : pick(['bob', 'waves', 'pixie', 'updo', 'victory_rolls'], seed, 1),
    eyes: pick(['tired', 'alert', 'narrow', 'wide', 'deep_set'], seed, 2),
    eyebrows: pick(['thick', 'thin', 'arched', 'straight', 'bushy'], seed, 3),
    nose: pick(['straight', 'hooked', 'button', 'wide', 'aquiline'], seed, 4),
    mouth: pick(['neutral', 'frown', 'smirk', 'full', 'thin'], seed, 5),
    facialHair: isMale
      ? pick(['none', 'none', 'none', 'stubble', 'mustache', 'goatee'], seed, 6)
      : 'none',
    glasses: (hashStep(seed + 42) % 5 === 0)
        ? pick(['round', 'horn_rimmed', 'browline'], seed, 7)
        : 'none',
    age_lines: age > 40,
    skinShade: pick(SKIN_SHADES, seed, 8),
    hairShade: pick(HAIR_SHADES, seed, 9),
    collar: isMale
      ? pick(MALE_COLLARS, seed, 10)
      : pick(FEMALE_COLLARS, seed, 10),
  };
};
