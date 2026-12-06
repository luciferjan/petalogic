import { Rng } from '../core/rng';
import { makeNoise, type Noise3 } from '../core/noise';
import { clamp, hexToRgb, lerp, type Vec3 } from '../geometry/math';
import { QUALITY } from './params';
import type { Batch, Layer, Params, PetalShape, Scene, Strand, TipKind } from './types';

/** Palette slot layout. */
export const SLOT = { GRAD: 0, ACC: 24, STEM: 32, LIGHT: 40, ROOT: 44, DARK: 47, END: 50 } as const;

export interface FrameXf { o: Vec3; ex: Vec3; ey: Vec3; ez: Vec3; s: number }
export interface StrandOpts { ci: number; w?: number; layer?: Layer; delay?: number; tip?: TipKind; tipSize?: number; tipCi?: number; amp?: number; anchor?: Vec3 }
export interface PetalOpts { ci0: number; ci1: number; alpha: number; layer?: Layer; delay?: number; nrm: Vec3; base: Vec3; tip: Vec3; anchor?: Vec3 }

const mixRgb = (a: number[], b: number[], t: number) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function makePalette(p: Params, rng: Rng): number[][] {
  const pr = hexToRgb(p.primary), se = hexToRgb(p.secondary), ac = hexToRgb(p.accent);
  const aMul = 1 - p.transparency * 0.75;
  const pal: number[][] = [];
  const jit = p.colorVariation * 34;
  for (let i = 0; i < 24; i++) {
    const c = mixRgb(pr, se, i / 23);
    const j = (rng.next() - 0.5) * jit, k = (rng.next() - 0.5) * jit * 0.6;
    pal.push([clamp(c[0] + j + k, 0, 255), clamp(c[1] + j - k * 0.5, 0, 255), clamp(c[2] + j * 0.8 + k, 0, 255), aMul * (p.collection === 'A' ? 0.3 : p.collection === 'C' ? 0.7 : 1)]);
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const c = t < 0.5 ? mixRgb([ac[0] * 0.55, ac[1] * 0.55, ac[2] * 0.55], ac, t * 2) : mixRgb(ac, [255, 255, 255], (t - 0.5) * 0.9);
    pal.push([c[0], c[1], c[2], aMul]);
  }
  const stemA = p.collection === 'A' ? [[38, 112, 60], [120, 178, 112]] : p.collection === 'B' ? [[30, 150, 105], [120, 255, 195]] : [[150, 152, 156], [235, 235, 240]];
  for (let i = 0; i < 8; i++) { const c = mixRgb(stemA[0], stemA[1], i / 7); pal.push([c[0], c[1], c[2], 0.9]); }
  const lights = p.collection === 'C' ? [[255, 255, 255], [233, 229, 217], [200, 200, 210], [170, 160, 200]] : [[255, 255, 255], [255, 248, 230], [255, 224, 235], [236, 236, 255]];
  for (const c of lights) pal.push([c[0], c[1], c[2], p.collection === 'A' ? 0.95 : 0.34]);
  pal.push([120, 92, 62, 0.8], [168, 134, 92, 0.8], [90, 66, 44, 0.8]);
  const dk = mixRgb(pr, [20, 8, 20], 0.82);
  pal.push([dk[0], dk[1], dk[2], 0.95], [dk[0] * 0.6, dk[1] * 0.6, dk[2] * 0.6, 0.95], [60, 40, 10, 0.95]);
  return pal;
}

export class SceneBuilder {
  p: Params;
  rng: Rng;
  noise: Noise3;
  pal: number[][];
  res: number;
  dens: number;
  cap: number;
  /** Species-level multiplier for filament counts (keeps very petal-rich species within budget). */
  filScale = 1;
  pts: number[] = [];
  strands: Strand[] = [];
  petals: PetalShape[] = [];
  emit: number[] = [];
  stemPts: Vec3[] = [];
  stemH: number;
  headR = 150;
  private xf: FrameXf | null = null;
  private idc = 0;
  private radii: number[] = [];

  constructor(p: Params) {
    this.p = p;
    this.rng = new Rng(`petalogic:${p.species}:${p.seed}`);
    this.noise = makeNoise(`${p.species}:${p.seed}`);
    const q = QUALITY[p.quality];
    this.res = q.res; this.dens = q.dens; this.cap = q.strandCap;
    this.pal = makePalette(p, this.rng.fork('palette'));
    this.stemH = p.stemHeight;
  }

  /** Gradient colour slot for t∈[0,1] (primary → secondary), with natural per-element jitter. */
  ci(t: number): number { return SLOT.GRAD + clamp(Math.round(t * 23 + (this.rng.next() - 0.5) * this.p.colorVariation * 5), 0, 23); }
  acc(t: number): number { return SLOT.ACC + clamp(Math.round(t * 7), 0, 7); }
  stemCi(t: number): number { return SLOT.STEM + clamp(Math.round(t * 7), 0, 7); }
  light(i = 0): number { return SLOT.LIGHT + clamp(i, 0, 3); }
  dark(i = 0): number { return SLOT.DARK + clamp(i, 0, 2); }
  paletteIdx(kind: 'grad' | 'green' | 'light' | 'acc' | 'dark', t: number): number {
    switch (kind) { case 'green': return this.stemCi(t); case 'light': return this.light(Math.round(t * 3)); case 'acc': return this.acc(t); case 'dark': return this.dark(Math.round(t * 2)); default: return this.ci(t); }
  }

  withFrame(f: FrameXf, fn: () => void) { const prev = this.xf; this.xf = f; fn(); this.xf = prev; }
  private tp(v: Vec3): Vec3 {
    const f = this.xf; if (!f) return v;
    return [f.o[0] + f.s * (f.ex[0] * v[0] + f.ey[0] * v[1] + f.ez[0] * v[2]), f.o[1] + f.s * (f.ex[1] * v[0] + f.ey[1] * v[1] + f.ez[1] * v[2]), f.o[2] + f.s * (f.ex[2] * v[0] + f.ey[2] * v[1] + f.ez[2] * v[2])];
  }
  tv(v: Vec3): Vec3 {
    const f = this.xf; if (!f) return v;
    return [f.ex[0] * v[0] + f.ey[0] * v[1] + f.ez[0] * v[2], f.ex[1] * v[0] + f.ey[1] * v[1] + f.ez[1] * v[2], f.ex[2] * v[0] + f.ey[2] * v[1] + f.ez[2] * v[2]];
  }
  get frameScale() { return this.xf ? this.xf.s : 1; }

  private push(v: Vec3, layer: Layer) {
    this.pts.push(v[0], v[1], v[2]);
    if (layer === 'head') this.radii.push(Math.hypot(v[0], v[2]) * 1 + Math.max(0, v[1]) * 0.35);
  }

  strand(points: Vec3[], o: StrandOpts): void {
    const layer = o.layer ?? 'head';
    if (points.length < 1 || this.strands.length >= this.cap) return;
    const start = this.pts.length / 3;
    for (const v of points) this.push(this.tp(v), layer);
    const a = this.tp(o.anchor ?? [0, 0, 0]);
    const fs = this.frameScale;
    this.strands.push({
      start, n: points.length, ci: o.ci, w: (o.w ?? 0.8) * (fs < 1 ? Math.max(0.55, Math.sqrt(fs)) : 1), layer, delay: o.delay ?? 0, tip: o.tip ?? 0,
      tipSize: (o.tipSize ?? 1.6) * (fs < 1 ? Math.max(0.5, fs) : 1),
      tipCi: o.tipCi ?? SLOT.LIGHT, amp: o.amp ?? this.rng.range(0.4, 1), ph: this.rng.range(0, 6.28), id: this.idc++, ax: a[0], ay: a[1], az: a[2],
    });
  }
  dot(pos: Vec3, o: StrandOpts): void { this.strand([pos], { ...o, tip: o.tip ?? 1, tipCi: o.tipCi ?? o.ci }); }

  petal(outline: Vec3[], o: PetalOpts): void {
    const layer = o.layer ?? 'head';
    const start = this.pts.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (const v of outline) { const w = this.tp(v); this.push(w, layer); cx += w[0]; cy += w[1]; cz += w[2]; }
    const n = outline.length, a = this.tp(o.anchor ?? [0, 0, 0]);
    const nv = this.tv(o.nrm), bs = this.tp(o.base), tp = this.tp(o.tip);
    this.petals.push({
      start, n, ci0: o.ci0, ci1: o.ci1, alpha: o.alpha, layer, delay: o.delay ?? 0, id: this.idc++,
      nx: nv[0], ny: nv[1], nz: nv[2], bx: bs[0], by: bs[1], bz: bs[2], tx: tp[0], ty: tp[1], tz: tp[2],
      cx: cx / n, cy: cy / n, cz: cz / n, ax: a[0], ay: a[1], az: a[2],
    });
  }

  emitter(v: Vec3) { const w = this.tp(v); this.emit.push(w[0], w[1], w[2]); }

  build(): Scene {
    const batches = new Map<string, Batch>();
    const order: Record<Layer, number> = { root: 0, stem: 1, leaf: 2, head: 3 };
    this.strands.forEach((s, i) => {
      if (s.n < 2) return;
      const key = `${order[s.layer]}|${s.ci}|${Math.round(s.w * 2) / 2}`;
      let b = batches.get(key);
      if (!b) { b = { key, ci: s.ci, w: Math.round(s.w * 2) / 2, layer: s.layer, idx: [] }; batches.set(key, b); }
      b.idx.push(i);
    });
    const sorted = [...batches.values()].sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
    const r = [...this.radii].sort((a, b) => a - b);
    const headR = r.length ? clamp(r[Math.floor(r.length * 0.97)] ?? 150, 80, 520) : 150;
    const stem = new Float32Array(this.stemPts.length * 3);
    this.stemPts.forEach((v, i) => { stem[i * 3] = v[0]; stem[i * 3 + 1] = v[1]; stem[i * 3 + 2] = v[2]; });
    const emit = new Float32Array(this.emit.slice(0, 900));
    return {
      params: this.p, pts: new Float32Array(this.pts), strands: this.strands, petals: this.petals, batches: sorted, palette: this.pal,
      stem, stemN: this.stemPts.length - 1, stemH: this.stemH, headR, emit,
      stats: { strands: this.strands.length, petals: this.petals.length, points: this.pts.length / 3 },
    };
  }
}
