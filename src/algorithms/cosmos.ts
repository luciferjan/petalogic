import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import { disc, stamens } from '../engines/botanical/parts';
import { TAU, clamp, smoothstep } from '../engines/geometry/math';

/** Radial petals with serrated tips, a phyllotaxis disc and a ring of stamens. */
export const cosmos: SpeciesDef = {
  id: 'cosmos', name: 'Cosmos', latin: 'Cosmos bipinnatus', countLabel: 'Petals', collection: 'A',
  blurb: 'Eight broad, serrated petals around a golden-angle disc of florets.',
  build(b) {
    const { p } = b, r = b.rng.fork('cosmos'), n = p.petalCount, J = 1 - p.symmetry, L0 = 215 * p.petalLength;
    const layers = p.complexity > 0.5 ? 2 : 1;
    b.filScale = layers === 2 ? 0.7 : 1;
    for (let l = 0; l < layers; l++) {
      for (let i = 0; i < n; i++) {
        const len = L0 * (l ? 0.82 : 1) * (1 + r.gauss() * 0.1 * J);
        const wid = clamp((TAU * 0.42 * len) / n * 1.3, 34, 200) * p.petalWidth * (l ? 0.9 : 1);
        emitPetal(b, spec({
          theta: ((i + (l ? 0.5 : 0)) * TAU) / n + r.gauss() * 0.09 * J, r0: 16, y0: l * 3, length: len, width: wid,
          e0: 1.28 - 0.06 * l, e1: 1.34 + 0.2 * p.curvature - 0.07 * l, bendPow: 1.3, cup: 0.28, ruffle: 0.08 + 0.14 * J, ruffleFreq: 1.5,
          tipCut: 0.9, tipTeeth: 4, tone: 0.06 + r.range(0, 0.14) + l * 0.1, phase: r.range(0, 6),
          profile: (s) => 0.12 + 0.88 * Math.pow(smoothstep(0, 0.72, s), 0.8) * (1 - 0.1 * s),
        }), { delay: l * 0.25 + (i / n) * 0.2 });
      }
    }
    disc(b, { n: 90 + Math.round(260 * p.complexity), radius: 34, dome: 10, delay: 0.95 });
    stamens(b, { n: 12 + Math.round(26 * p.complexity), len: 30, r: 22, spread: 0.55, lift: 0.3, anther: 2.2, delay: 0.92 });
    b.emitter([0, 20, 0]);
  },
};
