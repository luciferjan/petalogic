import { SceneBuilder } from './builder';
import type { Rng } from '../core/rng';
import { emitPetal } from './represent';
import { spec } from './petal';
import { GOLDEN_ANGLE, TAU, clamp, add, mul, norm, type Vec3 } from '../geometry/math';
import type { TipKind } from './types';

/** Filament-and-anther stamens radiating from the flower centre. */
export function stamens(b: SceneBuilder, o: { n: number; len: number; r: number; spread: number; lift: number; anther: number; delay?: number; kind?: TipKind; tone?: number; anthTone?: number; w?: number; tipCi?: number }) {
  const rng = b.rng.fork('stamens' + o.n);
  for (let i = 0; i < o.n; i++) {
    const th = i * GOLDEN_ANGLE + rng.range(-0.2, 0.2), r0 = rng.range(0, o.r), e = rng.range(0.1, 0.1 + o.spread);
    const L = o.len * rng.range(0.7, 1.1), pts: Vec3[] = [[r0 * Math.cos(th), 0, r0 * Math.sin(th)]];
    let q = pts[0];
    for (let k = 0; k < 6; k++) {
      const ee = e + (k / 6) * o.lift, d: Vec3 = [Math.sin(ee) * Math.cos(th), Math.cos(ee), Math.sin(ee) * Math.sin(th)];
      q = add(q, mul(d, L / 6)); pts.push(q);
    }
    b.strand(pts, { ci: b.acc(o.tone ?? 0.45), w: o.w ?? 0.7, delay: o.delay ?? 0.9, tip: o.kind ?? 2, tipSize: o.anther * rng.range(0.8, 1.2), tipCi: o.tipCi ?? b.acc(o.anthTone ?? 0.85) });
  }
}

/** Phyllotaxis disc of tiny florets (golden-angle spiral). */
export function disc(b: SceneBuilder, o: { n: number; radius: number; dome: number; delay?: number; size?: number; tone?: number }) {
  const c = o.radius / Math.sqrt(o.n);
  for (let i = 1; i <= o.n; i++) {
    const r = c * Math.sqrt(i), a = i * GOLDEN_ANGLE, y = o.dome * (1 - (r / o.radius) ** 2);
    b.dot([r * Math.cos(a), y, r * Math.sin(a)], { ci: b.acc(clamp((o.tone ?? 0.4) + (i / o.n) * 0.4, 0, 1)), tipSize: (o.size ?? 1.5) * (0.7 + 0.5 * (i / o.n)), delay: o.delay ?? 0.95 });
  }
}

/** Mini five-petal flower used for terminal florets (baby's breath, cherry clusters, hydrangea). */
export function floret(b: SceneBuilder, o: { n: number; len: number; wid: number; e0: number; tone: number; delay: number; rnd: Rng; cup?: number; pal?: 'grad' | 'light' }) {
  const rot = o.rnd.range(0, TAU);
  for (let i = 0; i < o.n; i++) {
    emitPetal(b, spec({
      theta: rot + (i * TAU) / o.n, r0: 1, length: o.len, width: o.wid, e0: o.e0, e1: o.e0 + 0.25, cup: o.cup ?? 0.4, tone: o.tone,
      profile: (s) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * s)), 0.55), tipCut: 0.3, fil: 0.12,
    }), { delay: o.delay, pal: o.pal });
  }
}

/** Build a local frame whose +y axis points along `dir`. */
export function frameAlong(origin: Vec3, dir: Vec3, scale: number, twist = 0) {
  const ey = norm(dir);
  const ref: Vec3 = Math.abs(ey[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const ex0 = norm([ey[1] * ref[2] - ey[2] * ref[1], ey[2] * ref[0] - ey[0] * ref[2], ey[0] * ref[1] - ey[1] * ref[0]]);
  const ez0 = norm([ey[1] * ex0[2] - ey[2] * ex0[1], ey[2] * ex0[0] - ey[0] * ex0[2], ey[0] * ex0[1] - ey[1] * ex0[0]]);
  const c = Math.cos(twist), s = Math.sin(twist);
  const ex = add(mul(ex0, c), mul(ez0, s)), ez = add(mul(ez0, c), mul(ex0, -s));
  return { o: origin, ex, ey, ez, s: scale };
}
