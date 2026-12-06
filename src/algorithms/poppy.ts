import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec, surfAt } from '../engines/botanical/petal';
import { stamens } from '../engines/botanical/parts';
import { TAU, clamp } from '../engines/geometry/math';

/** Four crinkled, broad petals with a dark basal blotch, a ring of dark stamens and a ribbed seed capsule. */
export const poppy: SpeciesDef = {
  id: 'poppy', name: 'Poppy', latin: 'Papaver rhoeas', countLabel: 'Petals', collection: 'B',
  blurb: 'Tissue-paper petals with a velvet-dark heart and a ring of fine stamens.',
  build(b) {
    const { p } = b, r = b.rng.fork('poppy'), n = p.petalCount, J = 1 - p.symmetry;
    const rings = p.complexity > 0.4 ? 2 : 1;
    b.filScale = rings === 2 ? 0.55 : 0.8;
    for (let ring = 0; ring < rings; ring++) {
      const m = ring ? Math.max(4, Math.round(n * 0.75)) : n;
      for (let i = 0; i < m; i++) {
        const len = 190 * p.petalLength * (ring ? 0.8 : 1) * (1 + r.gauss() * 0.06 * J);
        const f = emitPetal(b, spec({
          theta: ((i + 0.5 + ring * 0.5) * TAU) / m + r.gauss() * 0.06 * J, r0: 8, y0: ring * 4, length: len,
          width: clamp((TAU * 0.36 * len) / m * 1.2, 90, 270) * p.petalWidth * (ring ? 0.85 : 1), e0: 0.95 - ring * 0.08, e1: 1.2 + 0.2 * p.curvature, bendPow: 1.2,
          cup: 0.75, ruffle: 0.42 + 0.2 * J, ruffleFreq: 5, tipCut: -0.6, tone: 0.1 + ring * 0.12 + r.range(0, 0.1), phase: r.range(0, 6),
          profile: (s) => (0.3 + 0.7 * Math.sin(Math.PI * 0.5 * Math.min(1, s * 1.6))) * (1 - 0.35 * s * s * s),
        }), { delay: ring * 0.2 + (i / m) * 0.15 });
        if (!ring) for (let k = 0; k < 14; k++) b.dot(surfAt(f, r.range(0.02, 0.28), r.range(-0.55, 0.55)), { ci: b.dark(r.int(0, 1)), tipSize: r.range(2, 4), delay: 0.3 });
      }
    }
    stamens(b, { n: 40 + Math.round(130 * p.complexity), len: 78, r: 16, spread: 0.95, lift: 0.5, anther: 1.8, delay: 0.85, tone: 0.1, tipCi: b.dark(0), w: 0.5 });
    for (let k = 0; k < 9; k++) { const a = (k * TAU) / 9; b.strand([[0, 28, 0], [Math.cos(a) * 12, 27, Math.sin(a) * 12], [Math.cos(a) * 26, 23, Math.sin(a) * 26]], { ci: b.acc(0.3), w: 1.4, delay: 0.9 }); }
    b.dot([0, 14, 0], { ci: b.stemCi(0.5), tip: 2, tipSize: 14, delay: 0.9 });
    b.emitter([0, 40, 0]);
  },
};
