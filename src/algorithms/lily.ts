import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec, surfAt } from '../engines/botanical/petal';
import { stamens } from '../engines/botanical/parts';
import { TAU, add, mul, type Vec3 } from '../engines/geometry/math';

/** Six recurved tepals, long arching stamens and a speckled throat. */
export const lily: SpeciesDef = {
  id: 'lily', name: 'Lily', latin: 'Lilium orientalis', countLabel: 'Tepals', collection: 'B',
  blurb: 'Large recurved tepals with dark speckles, elongated stamens and a green throat.',
  build(b) {
    const { p } = b, r = b.rng.fork('lily'), n = p.petalCount, J = 1 - p.symmetry;
    b.filScale = 0.85;
    for (let i = 0; i < n; i++) {
      const inner = i % 2, len = 285 * p.petalLength * (inner ? 0.95 : 1) * (1 + r.gauss() * 0.07 * J);
      const f = emitPetal(b, spec({
        theta: (i * TAU) / n + r.gauss() * 0.07 * J, r0: 4, length: len, width: (inner ? 92 : 66) * p.petalWidth,
        e0: 0.26 + 0.1 * inner, e1: 0.95 + 0.55 * p.curvature, bendPow: 1.8, recurve: 0.45 * p.curvature, cup: inner ? 0.65 : 0.45,
        ruffle: inner ? 0.28 : 0.1, ruffleFreq: 4, twist: r.range(-0.3, 0.3), tone: 0.12 + 0.08 * inner + r.range(0, 0.1), phase: r.range(0, 6),
        profile: (s) => Math.pow(Math.sin(Math.PI * Math.pow(s, 0.78)), 0.85) + 0.01,
      }), { delay: inner * 0.25 + (i / n) * 0.1 });
      if (inner) for (let k = 0; k < 8 + Math.round(10 * p.complexity); k++) b.dot(surfAt(f, r.range(0.22, 0.72), r.range(-0.45, 0.45)), { ci: b.dark(r.int(0, 1)), tipSize: r.range(1.2, 2.4), delay: 0.3 });
    }
    stamens(b, { n: 6, len: 235 * p.petalLength, r: 3, spread: 0.18, lift: 0.5, anther: 6.5, delay: 0.85, kind: 2, tone: 0.55, anthTone: 0.35, tipCi: b.dark(2), w: 1.1 });
    const pist: Vec3[] = []; let q: Vec3 = [0, 0, 0];
    for (let k = 0; k < 10; k++) { q = add(q, mul([0.12 * k * 0.1, 1, 0.05], 29 * p.petalLength)); pist.push(q); }
    b.strand([[0, 0, 0], ...pist], { ci: b.acc(0.9), w: 1.3, delay: 0.88, tip: 2, tipSize: 5, tipCi: b.acc(0.6) });
    for (let k = 0; k < 14; k++) { const th = k * 0.9; b.strand([[0, 0, 0], [Math.cos(th) * 10, 24, Math.sin(th) * 10], [Math.cos(th) * 22, 46, Math.sin(th) * 22]], { ci: b.stemCi(0.7), w: 0.8, delay: 0.5 }); }
    b.emitter([0, 120, 0]);
  },
};
