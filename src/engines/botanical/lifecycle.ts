import { clamp, lerp, smoothstep } from '../geometry/math';
import type { AnimState } from './types';

export interface Stage { id: number; name: string; from: number; to: number; note: string }
export const STAGES: Stage[] = [
  { id: 1, name: 'Seed', from: 0, to: 0.06, note: 'A dormant seed rests in the soil.' },
  { id: 2, name: 'Germination', from: 0.06, to: 0.14, note: 'Roots descend; a first sprout breaks the surface.' },
  { id: 3, name: 'Stem Growth', from: 0.14, to: 0.34, note: 'The stem extends along a noise-bent path.' },
  { id: 4, name: 'Leaf Development', from: 0.34, to: 0.46, note: 'Leaves unfold from nodes at golden-angle intervals.' },
  { id: 5, name: 'Bud Formation', from: 0.46, to: 0.56, note: 'The flower head swells into a closed bud.' },
  { id: 6, name: 'Petal Expansion', from: 0.56, to: 0.68, note: 'Petals unfurl outward, outer layers first.' },
  { id: 7, name: 'Full Bloom', from: 0.68, to: 0.76, note: 'The bloom reaches its widest extent.' },
  { id: 8, name: 'Mature Flower', from: 0.76, to: 0.84, note: 'A stable, fully developed flower.' },
  { id: 9, name: 'Wilting', from: 0.84, to: 0.93, note: 'The head droops, colour fades and petals curl.' },
  { id: 10, name: 'Falling Petals', from: 0.93, to: 1.0, note: 'Petals detach and fall under gravity.' },
];

export const stageAt = (t: number): Stage => STAGES.find((s) => t >= s.from && t < s.to) ?? STAGES[STAGES.length - 1];
export const stageMid = (id: number) => { const s = STAGES[clamp(id, 1, 10) - 1]; return (s.from + s.to) / 2; };

/** Deterministic mapping from normalised lifecycle time to plant state. Every channel is monotone within its own stage. */
export function lifecycleAt(tIn: number): AnimState {
  const t = clamp(tIn, 0, 1);
  const root = smoothstep(0.04, 0.16, t);
  const sprout = smoothstep(0.08, 0.14, t) * 0.08;
  const growth = t < 0.14 ? sprout : lerp(0.08, 1, smoothstep(0.14, 0.34, t));
  const leaf = smoothstep(0.32, 0.46, t);
  const bud = smoothstep(0.44, 0.56, t);
  const bloom = smoothstep(0.56, 0.72, t);
  const wilt = smoothstep(0.84, 0.93, t);
  const fall = smoothstep(0.92, 1.0, t);
  const seed = 1 - smoothstep(0.08, 0.2, t);
  return { root, growth, leaf, bud, bloom, wilt, fall, seed };
}

/** State from manual studio sliders (growth / bloom). */
export function manualState(growth: number, bloom: number): AnimState {
  const g = clamp(growth, 0, 1);
  return { root: g > 0 ? 1 : 0, growth: g, leaf: smoothstep(0.25, 0.8, g), bud: smoothstep(0.6, 0.95, g), bloom: clamp(bloom, 0, 1), wilt: 0, fall: 0, seed: 0 };
}
