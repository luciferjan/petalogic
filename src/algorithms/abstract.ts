import type { SpeciesDef } from './types';
import { GOLDEN_ANGLE, TAU, fibonacci, clamp, type Vec3 } from '../engines/geometry/math';

/** A purely mathematical flower: a rose-curve silhouette woven from golden-angle wires, Fibonacci links and Lissajous orbits. */
export const abstract: SpeciesDef = {
  id: 'abstract', name: 'Abstract Computational', latin: 'Flos mathematicus', countLabel: 'Rose-curve order k', collection: 'A',
  blurb: 'A rose curve, phyllotaxis and Fibonacci links drawn as a living wireframe.',
  build(b) {
    const { p } = b, r = b.rng.fork('abs'), k = p.petalCount, R = 215 * p.petalLength, J = 1 - p.symmetry;
    const W = Math.round((260 + 900 * p.complexity * p.filamentDensity + 300 * p.filamentDensity) * b.dens);
    for (let w = 0; w < W; w++) {
      const th = w * GOLDEN_ANGLE, lobe = Math.pow(Math.abs(Math.cos((k * th) / 2)), 0.55), rw = R * (0.28 + 0.72 * lobe) * (1 + r.gauss() * 0.05 * (J + 0.2));
      const pts: Vec3[] = [], steps = 12;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, rr = rw * Math.pow(t, 0.9), y = rr * (0.18 + 0.32 * p.curvature) * Math.pow(t, 1.4) + 8 * Math.sin(t * 3 + th);
        const n1 = b.noise(Math.cos(th) * 2, t * 2.5, w * 0.01) * 0.08 * t * R;
        pts.push([rr * Math.cos(th) + n1, y, rr * Math.sin(th) + n1 * 0.6]);
      }
      const tone = clamp(0.5 + 0.5 * Math.cos(k * th) * p.gradient + r.gauss() * 0.04, 0, 1), roll = r.next();
      b.strand(pts, { ci: b.ci(tone), w: r.range(0.4, 0.8), delay: lobe * 0.5, tip: roll < 0.12 ? 3 : roll < 0.2 ? 4 : roll < 0.5 ? 1 : 0, tipSize: r.range(2, 4.4), tipCi: b.acc(r.range(0.3, 1)) });
    }
    const M = Math.round(70 + 90 * p.complexity), c = (R * 0.5) / Math.sqrt(M), pos: Vec3[] = [];
    for (let i = 0; i < M; i++) { const rr = c * Math.sqrt(i), a = i * GOLDEN_ANGLE; pos.push([rr * Math.cos(a), 12 * (1 - (rr / (R * 0.5)) ** 2) + 4, rr * Math.sin(a)]); }
    const steps = [fibonacci(6), fibonacci(7), fibonacci(8)];
    pos.forEach((q, i) => {
      b.dot(q, { ci: b.acc(0.8), tipSize: 1.8, delay: 0.9 });
      for (const f of steps) if (i + f < M) b.strand([q, pos[i + f]], { ci: b.acc(0.35), w: 0.35, delay: 0.9 });
    });
    for (let j = 0; j < 3; j++) {
      const pts: Vec3[] = [], rr = R * (0.58 + 0.14 * j);
      for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU; pts.push([rr * Math.cos(a), 24 * Math.sin((3 + j) * a + j) + 16 + 14 * j, rr * Math.sin(a)]); }
      b.strand(pts, { ci: b.light(j + 1), w: 0.4, delay: 0.6 + 0.1 * j, tip: 0 });
      for (let i = 0; i < 120; i += 15) b.dot(pts[i], { ci: b.light(0), tip: 4, tipSize: 3, delay: 0.7 });
    }
    b.emitter([0, 40, 0]);
  },
};
