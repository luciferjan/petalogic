import { SceneBuilder } from './builder';
import { makeFrame, outline, surf, surfAt, tipPull, type PetalSpec, type PFrame } from './petal';
import { add, clamp, cross, lerp, mul, norm, sub, type Vec3 } from '../geometry/math';
import type { Layer, TipKind } from './types';

export interface EmitOpts { delay?: number; layer?: Layer; pal?: 'grad' | 'green' | 'light' | 'acc' | 'dark'; leaf?: boolean; anchor?: Vec3 }

/** Emit one petal in the style of the active collection: A = filament bundle, B = translucent fill + glowing veins, C = X-ray line study. */
export function emitPetal(b: SceneBuilder, sp: PetalSpec, o: EmitOpts = {}): PFrame {
  const f = makeFrame(sp, b.res);
  const col = b.p.collection;
  if (o.leaf) fillMode(b, f, o, 'leaf');
  else if (col === 'A') filamentMode(b, f, o);
  else if (col === 'B') fillMode(b, f, o, 'B');
  else fillMode(b, f, o, 'C');
  return f;
}

function nrmAt(f: PFrame): Vec3 { return f.Nn[Math.floor(f.N / 2)]; }

function addFill(b: SceneBuilder, f: PFrame, o: EmitOpts, alpha: number) {
  const sp = f.spec, g = b.p.gradient;
  const k = o.pal ?? 'grad';
  b.petal(outline(f), {
    ci0: b.paletteIdx(k, sp.tone), ci1: b.paletteIdx(k, clamp(sp.tone + g * 0.85, 0, 1)), alpha, layer: o.layer, delay: o.delay,
    nrm: nrmAt(f), base: f.C[0], tip: f.C[f.N], anchor: o.anchor,
  });
}

function veins(b: SceneBuilder, f: PFrame, o: EmitOpts, ci: number, w: number) {
  const sp = f.spec, vc = b.p.veinComplexity, N = f.N, layer = o.layer ?? 'head';
  const nV = 1 + 2 * Math.round(1 + vc * 4 * Math.min(1, sp.width / 70));
  for (let k = 0; k < nV; k++) {
    const u0 = (nV === 1 ? 0 : (k / (nV - 1)) * 2 - 1) * 0.82;
    const end = 0.93 - 0.2 * Math.abs(u0), pts: Vec3[] = [];
    for (let i = 1; i <= Math.floor(end * N); i++) pts.push(surf(f, i, u0 * (0.2 + 0.8 * Math.pow(i / N, 0.8))));
    if (pts.length > 1) b.strand(pts, { ci, w, layer, delay: o.delay, anchor: o.anchor });
    if (vc > 0.35 && Math.abs(u0) < 0.9 && sp.width > 30) {
      const sgn = u0 === 0 ? (k % 2 ? 1 : -1) : Math.sign(u0);
      const step = Math.max(2, Math.round(5 - vc * 3));
      for (let j = 3; j < N - 2; j += step) {
        const s = j / N, uu = u0 * (0.2 + 0.8 * Math.pow(s, 0.8));
        const a = surf(f, j, uu), e = surfAt(f, s + 0.14, clamp(uu + sgn * 0.3, -0.92, 0.92));
        b.strand([a, e], { ci, w: w * 0.7, layer, delay: o.delay, anchor: o.anchor });
      }
    }
  }
}

function fillMode(b: SceneBuilder, f: PFrame, o: EmitOpts, kind: 'A' | 'B' | 'C' | 'leaf') {
  const p = b.p, layer = o.layer ?? 'head';
  let alpha: number;
  if (kind === 'leaf') alpha = p.collection === 'A' ? 0.26 : p.collection === 'B' ? 0.42 : 0.06;
  else if (kind === 'B') alpha = lerp(0.88, 0.16, p.translucency);
  else alpha = 0.06 + 0.05 * (1 - p.translucency);
  addFill(b, f, o, alpha);
  const out = outline(f);
  const col = p.collection;
  const rimCi = kind === 'leaf' ? b.stemCi(0.9) : col === 'C' ? b.light(1) : col === 'B' ? b.light(1) : b.paletteIdx(o.pal ?? 'grad', clamp(f.spec.tone + 0.35, 0, 1));
  b.strand([...out, out[0]], { ci: rimCi, w: col === 'C' ? 0.7 : 0.6, layer, delay: o.delay, anchor: o.anchor });
  const veinCi = kind === 'leaf' ? b.stemCi(0.75) : col === 'B' ? b.acc(0.55 + 0.4 * f.spec.tone) : col === 'C' ? b.light(2) : b.paletteIdx(o.pal ?? 'grad', 0.8);
  if (f.spec.length > 70) veins(b, f, o, veinCi, col === 'C' ? 0.45 : 0.6);
  if (col === 'B' && kind !== 'leaf' && f.spec.length > 70) {
    // glowing vein pulse points
    for (let i = 0; i < 4; i++) b.dot(surfAt(f, b.rng.range(0.2, 0.85), b.rng.range(-0.3, 0.3)), { ci: b.acc(0.9), tipSize: b.rng.range(0.9, 1.7), layer, delay: o.delay });
  }
}

function filamentMode(b: SceneBuilder, f: PFrame, o: EmitOpts) {
  const sp = f.spec, p = b.p, N = f.N, rng = b.rng, layer = o.layer ?? 'head';
  const size = Math.pow((sp.length * sp.width) / (215 * 110), 0.9);
  let m = Math.round((26 + 240 * p.filamentDensity) * b.dens * size * sp.fil * b.filScale);
  m = Math.max(m, 2);
  addFill(b, f, o, 0.1 * (1 - p.transparency));
  const k = o.pal ?? 'grad';
  for (let n = 0; n < m; n++) {
    const u0 = rng.range(-1, 1), sEnd = rng.range(0.5, 1), i0 = Math.floor(rng.range(0, 0.5) * rng.next() * N), i1 = Math.max(i0 + 2, Math.round(sEnd * N));
    const pts: Vec3[] = [];
    for (let i = i0; i <= i1; i++) {
      const s = i / N, j = b.noise(u0 * 3 + sp.theta * 2.1, s * 3.1, n * 0.17 + sp.tone) * 0.13;
      pts.push(surf(f, i, clamp(u0 * (0.82 + 0.18 * s) + j, -1.05, 1.05)));
    }
    if (p.filamentLength > 0.02) {
      let q = pts[pts.length - 1], d = norm(sub(q, pts[pts.length - 2]));
      const ext = sp.length * p.filamentLength * rng.range(0.04, 0.42) * 0.55, steps = 5;
      for (let s = 0; s < steps; s++) {
        d = norm(add(d, [b.noise(q[0] * 0.02, q[1] * 0.02, 3.3) * 0.7, b.noise(q[1] * 0.02, q[2] * 0.02, 7.7) * 0.5 - 0.12, b.noise(q[2] * 0.02, q[0] * 0.02, 1.1) * 0.7]));
        q = add(q, mul(d, ext / steps)); pts.push(q);
      }
    }
    const tone = clamp(sp.tone + p.gradient * (sEnd - 0.3) * 0.9 + rng.gauss() * 0.05, 0, 1);
    const tip: TipKind = rng.chance(0.25) ? (p.complexity > 0.65 && rng.chance(0.12) ? 4 : 1) : 0;
    b.strand(pts, { ci: b.paletteIdx(k, tone), w: rng.range(0.45, 0.95), layer, delay: o.delay, tip, tipSize: rng.range(0.8, 1.9), tipCi: b.light(rng.int(0, 2)) });
    if (rng.chance(p.branchDensity * 0.7) && pts.length > 4) {
      const nb = rng.int(1, 2);
      for (let q = 0; q < nb; q++) {
        const j = rng.int(Math.floor(pts.length * 0.35), pts.length - 2), base = pts[j];
        const tg = norm(sub(pts[j + 1], pts[j])), ti = Math.min(j, N);
        let d = norm(add(tg, add(mul(f.T[ti], rng.sign() * rng.range(0.4, 1)), mul(f.Nn[ti], rng.range(-0.3, 0.3)))));
        const bl = sp.length * rng.range(0.05, 0.18), bp: Vec3[] = [base];
        let c = base;
        for (let s = 0; s < 4; s++) { d = norm(add(d, [rng.gauss() * 0.15, rng.gauss() * 0.15 - 0.05, rng.gauss() * 0.15])); c = add(c, mul(d, bl / 4)); bp.push(c); }
        b.strand(bp, { ci: b.paletteIdx(k, clamp(tone + 0.08, 0, 1)), w: 0.45, layer, delay: o.delay, tip: 1, tipSize: rng.range(0.9, 1.8), tipCi: b.light(1) });
      }
    }
  }
}

export { cross, tipPull };
