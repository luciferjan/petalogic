import { NUM_KEYS, type NumKey, type Params, type Quality, type SpeciesId, SPECIES_IDS, type Collection } from './types';
import { clamp, luminance, hexToRgb } from '../geometry/math';

export interface RangeDef { min: number; max: number; step: number; label: string; group: 'botanical' | 'detail' | 'colour' | 'light' | 'anim'; int?: boolean; hint?: string }

export const RANGES: Record<NumKey, RangeDef> = {
  petalCount: { min: 3, max: 60, step: 1, int: true, label: 'Petal count', group: 'botanical' },
  petalLength: { min: 0.5, max: 1.6, step: 0.01, label: 'Petal length', group: 'botanical' },
  petalWidth: { min: 0.4, max: 1.8, step: 0.01, label: 'Petal width', group: 'botanical' },
  curvature: { min: 0, max: 1.6, step: 0.01, label: 'Curvature', group: 'botanical' },
  symmetry: { min: 0, max: 1, step: 0.01, label: 'Symmetry', group: 'botanical', hint: '1 = perfectly regular, 0 = wild asymmetry' },
  stemHeight: { min: 220, max: 640, step: 1, label: 'Stem height', group: 'botanical' },
  leafCount: { min: 0, max: 8, step: 1, int: true, label: 'Leaf count', group: 'botanical' },
  branching: { min: 0, max: 1, step: 0.01, label: 'Branching complexity', group: 'botanical' },
  viewTilt: { min: 0, max: 90, step: 1, label: 'Viewing angle', group: 'botanical', hint: '0° side view · 90° top-down' },
  filamentDensity: { min: 0, max: 1, step: 0.01, label: 'Filament density', group: 'detail' },
  filamentLength: { min: 0, max: 1, step: 0.01, label: 'Filament length', group: 'detail' },
  branchDensity: { min: 0, max: 1, step: 0.01, label: 'Branch density', group: 'detail' },
  particleCount: { min: 0, max: 1800, step: 10, int: true, label: 'Particle count', group: 'detail' },
  veinComplexity: { min: 0, max: 1, step: 0.01, label: 'Vein complexity', group: 'detail' },
  complexity: { min: 0, max: 1, step: 0.01, label: 'Structural complexity', group: 'detail' },
  gradient: { min: 0, max: 1, step: 0.01, label: 'Gradient intensity', group: 'colour' },
  transparency: { min: 0, max: 0.9, step: 0.01, label: 'Transparency', group: 'colour' },
  colorVariation: { min: 0, max: 1, step: 0.01, label: 'Colour variation', group: 'colour' },
  glow: { min: 0, max: 1, step: 0.01, label: 'Glow intensity', group: 'light' },
  bloomFx: { min: 0, max: 1, step: 0.01, label: 'Bloom', group: 'light', hint: 'Soft light bloom (Balanced and High quality)' },
  lightAngle: { min: 0, max: 360, step: 1, label: 'Light direction', group: 'light' },
  particleBrightness: { min: 0, max: 1.5, step: 0.01, label: 'Particle brightness', group: 'light' },
  contrast: { min: 0.6, max: 1.6, step: 0.01, label: 'Contrast', group: 'light' },
  translucency: { min: 0, max: 1, step: 0.01, label: 'Petal translucency', group: 'light' },
  growth: { min: 0, max: 1, step: 0.005, label: 'Growth progress', group: 'anim' },
  wind: { min: 0, max: 1.5, step: 0.01, label: 'Wind intensity', group: 'anim' },
  particleMotion: { min: 0, max: 2, step: 0.01, label: 'Particle movement', group: 'anim' },
  bloom: { min: 0, max: 1, step: 0.005, label: 'Bloom progress', group: 'anim' },
  speed: { min: 0, max: 3, step: 0.05, label: 'Animation speed', group: 'anim' },
  stage: { min: 0, max: 10, step: 1, int: true, label: 'Lifecycle stage', group: 'anim', hint: '0 = manual sliders' },
};

export const QUALITY: Record<Quality, { dens: number; res: number; pcap: number; dpr: number; bloom: boolean; strandCap: number }> = {
  low: { dens: 0.3, res: 12, pcap: 250, dpr: 1, bloom: false, strandCap: 3500 },
  balanced: { dens: 0.65, res: 16, pcap: 900, dpr: 1.5, bloom: true, strandCap: 11000 },
  high: { dens: 1, res: 22, pcap: 1800, dpr: 2, bloom: true, strandCap: 26000 },
};

export const PETAL_RANGE: Record<SpeciesId, [number, number]> = {
  cosmos: [5, 16], lily: [3, 9], rose: [8, 60], cherry: [4, 8], hydrangea: [3, 6], babysbreath: [4, 6],
  dahlia: [6, 28], orchid: [2, 9], poppy: [4, 8], abstract: [2, 12],
};

export const BASE_DEFAULTS: Params = {
  species: 'cosmos', collection: 'A', seed: 20260, quality: 'balanced', annotations: false,
  primary: '#FF5F9E', secondary: '#FFE3EE', accent: '#FFC27A', background: '#050706',
  petalCount: 8, petalLength: 1, petalWidth: 1, curvature: 1, symmetry: 0.75, stemHeight: 430, leafCount: 2, branching: 0.5, viewTilt: 38,
  filamentDensity: 0.6, filamentLength: 0.5, branchDensity: 0.5, particleCount: 260, veinComplexity: 0.5, complexity: 0.55,
  gradient: 0.6, transparency: 0.15, colorVariation: 0.4,
  glow: 0.45, bloomFx: 0.5, lightAngle: 315, particleBrightness: 0.8, contrast: 1, translucency: 0.5,
  growth: 1, wind: 0.25, particleMotion: 0.8, bloom: 1, speed: 1, stage: 0,
};

const HEX = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export function normHex(v: unknown, fallback: string): string {
  if (typeof v !== 'string' || !HEX.test(v.trim())) return fallback.toLowerCase();
  let h = v.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return '#' + h.toLowerCase();
}

export interface Sanitised { params: Params; issues: string[] }

/** Clamp, round and repair a (possibly partial or hostile) configuration so it can never produce an invalid flower. */
export function sanitizeParams(input: Partial<Params>, base: Params = BASE_DEFAULTS): Sanitised {
  const issues: string[] = [];
  const p: Params = { ...base, ...input } as Params;
  if (!SPECIES_IDS.includes(p.species)) { issues.push(`Unknown species “${String(p.species)}” → cosmos`); p.species = 'cosmos'; }
  if (!['A', 'B', 'C'].includes(p.collection)) { p.collection = 'A' as Collection; issues.push('Unknown collection → A'); }
  if (!['low', 'balanced', 'high'].includes(p.quality)) p.quality = 'balanced';
  p.annotations = !!p.annotations;
  const seed = Number(p.seed);
  p.seed = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) % 4294967295 : base.seed;
  for (const k of NUM_KEYS) {
    const r = RANGES[k];
    let v = Number(p[k]);
    if (!Number.isFinite(v)) { v = base[k]; issues.push(`${r.label} was invalid and was reset`); }
    v = clamp(v, r.min, r.max);
    if (r.int) v = Math.round(v);
    p[k] = v;
  }
  const [lo, hi] = PETAL_RANGE[p.species];
  const pc = clamp(p.petalCount, lo, hi);
  if (pc !== p.petalCount) issues.push(`${p.species} supports ${lo}–${hi} for this control`);
  p.petalCount = pc;
  const cap = QUALITY[p.quality].pcap;
  if (p.particleCount > cap) { issues.push(`Particles capped at ${cap} for ${p.quality} quality`); p.particleCount = cap; }
  p.primary = normHex(p.primary, base.primary);
  p.secondary = normHex(p.secondary, base.secondary);
  p.accent = normHex(p.accent, base.accent);
  p.background = normHex(p.background, base.background);
  if (Math.abs(luminance(p.background) - luminance(p.primary)) < 0.1 && p.collection !== 'C') {
    issues.push('Primary colour is nearly invisible on this background');
  }
  p.stage = Math.round(p.stage);
  return { params: p, issues };
}

export function defaultParams(species: SpeciesId, collection: Collection, seed = 20260): Params {
  return sanitizeParams({ ...BASE_DEFAULTS, species, collection, seed, ...SPECIES_DEFAULTS[species] }).params;
}

export const SPECIES_DEFAULTS: Record<SpeciesId, Partial<Params>> = {
  cosmos: { petalCount: 8, stemHeight: 440, leafCount: 2, viewTilt: 48 },
  lily: { petalCount: 6, stemHeight: 430, leafCount: 4, viewTilt: 28, curvature: 1.1 },
  rose: { petalCount: 26, stemHeight: 420, leafCount: 3, viewTilt: 30 },
  cherry: { petalCount: 5, stemHeight: 420, leafCount: 1, viewTilt: 42, complexity: 0.6 },
  hydrangea: { petalCount: 4, stemHeight: 400, leafCount: 3, viewTilt: 25, complexity: 0.65 },
  babysbreath: { petalCount: 5, stemHeight: 430, leafCount: 0, viewTilt: 15, complexity: 0.6, branching: 0.6 },
  dahlia: { petalCount: 14, stemHeight: 420, leafCount: 3, viewTilt: 52, complexity: 0.6 },
  orchid: { petalCount: 5, stemHeight: 460, leafCount: 2, viewTilt: 14, complexity: 0.6 },
  poppy: { petalCount: 4, stemHeight: 450, leafCount: 2, viewTilt: 40 },
  abstract: { petalCount: 5, stemHeight: 440, leafCount: 0, viewTilt: 34, complexity: 0.7 },
};
export const rgbOf = (hex: string) => hexToRgb(hex);
