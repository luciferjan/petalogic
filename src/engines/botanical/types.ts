import type { Vec3 } from '../geometry/math';

export type Collection = 'A' | 'B' | 'C';
export type Quality = 'low' | 'balanced' | 'high';
export const SPECIES_IDS = ['cosmos', 'lily', 'rose', 'cherry', 'hydrangea', 'babysbreath', 'dahlia', 'orchid', 'poppy', 'abstract'] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export const NUM_KEYS = [
  'petalCount', 'petalLength', 'petalWidth', 'curvature', 'symmetry', 'stemHeight', 'leafCount', 'branching', 'viewTilt',
  'filamentDensity', 'filamentLength', 'branchDensity', 'particleCount', 'veinComplexity', 'complexity',
  'gradient', 'transparency', 'colorVariation',
  'glow', 'bloomFx', 'lightAngle', 'particleBrightness', 'contrast', 'translucency',
  'growth', 'wind', 'particleMotion', 'bloom', 'speed', 'stage',
] as const;
export type NumKey = (typeof NUM_KEYS)[number];

export type Params = {
  species: SpeciesId;
  collection: Collection;
  seed: number;
  quality: Quality;
  annotations: boolean;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
} & Record<NumKey, number>;

export type Layer = 'root' | 'stem' | 'leaf' | 'head';
export const LAYER_ORDER: Layer[] = ['root', 'stem', 'leaf', 'head'];
/** 0 none · 1 dot · 2 bulb · 3 cube · 4 ring */
export type TipKind = 0 | 1 | 2 | 3 | 4;

export interface Strand {
  start: number; n: number; ci: number; w: number; layer: Layer; delay: number;
  tip: TipKind; tipSize: number; tipCi: number; amp: number; ph: number; id: number;
  ax: number; ay: number; az: number;
}
export interface PetalShape {
  start: number; n: number; ci0: number; ci1: number; alpha: number; layer: Layer; delay: number; id: number;
  nx: number; ny: number; nz: number; bx: number; by: number; bz: number; tx: number; ty: number; tz: number;
  cx: number; cy: number; cz: number; ax: number; ay: number; az: number;
}
export interface Batch { key: string; ci: number; w: number; layer: Layer; idx: number[] }

export interface Scene {
  params: Params;
  pts: Float32Array;
  strands: Strand[];
  petals: PetalShape[];
  batches: Batch[];
  palette: number[][];        // [r,g,b,a]
  stem: Float32Array;         // xyz polyline of the main stem (world space)
  stemN: number;
  stemH: number;
  headR: number;              // practical head radius for framing
  emit: Float32Array;         // particle emitter anchor points (head-local xyz)
  stats: { strands: number; petals: number; points: number };
}

/** Time-varying plant state (0–1 channels). */
export interface AnimState {
  root: number; growth: number; leaf: number; bud: number; bloom: number;
  wilt: number; fall: number; seed: number;
}
export interface View { yaw: number; tilt: number; zoom: number; panX: number; panY: number }
export type { Vec3 };
