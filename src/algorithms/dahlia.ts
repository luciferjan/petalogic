import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import { clamp, lerp, TAU } from '../engines/geometry/math';

/** Concentric rings of quilled, pointed petals with a strict decrease in length and elevation toward the heart. */
export const dahlia: SpeciesDef = {
  id: 'dahlia', name: 'Dahlia', latin: 'Dahlia pinnata', countLabel: 'Petals per ring', collection: 'A',
  blurb: 'Layer upon layer of quilled petals spiralling inward to a tight heart.',
  build(b) {
    const { p } = b, r = b.rng.fork('dahlia'), J = 1 - p.symmetry;
    const layers = 6 + Math.round(p.complexity * 7);
    b.filScale = clamp(3.2 / layers, 0.22, 0.4);
    for (let j = 0; j < layers; j++) {
      const q = j / (layers - 1), n = Math.round(lerp(p.petalCount * 1.4, p.petalCount * 0.7, q)), e0 = lerp(1.2, 0.12, Math.pow(q, 0.9));
      for (let i = 0; i < n; i++) {
        emitPetal(b, spec({
          theta: ((i + (j % 2) * 0.5) * TAU) / n + j * 0.37 + r.gauss() * 0.05 * J, r0: lerp(22, 3, q), y0: lerp(0, 36, q),
          length: lerp(235, 70, Math.pow(q, 0.85)) * p.petalLength * (1 + r.gauss() * 0.06 * J), width: lerp(60, 44, q) * p.petalWidth * (14 / n) ** 0.3,
          e0, e1: e0 + lerp(0.5, 0.1, q) * p.curvature, bendPow: 1.5, cup: lerp(0.5, 1.3, q), tone: lerp(0.05, 0.85, q) + r.range(-0.04, 0.04), phase: r.range(0, 6),
          profile: (s) => Math.pow(Math.sin(Math.PI * clamp(0.18 + 0.82 * s, 0, 0.999)), 0.55) * (1 - 0.5 * s * s) + 0.03,
        }), { delay: q * 0.9 });
      }
    }
    b.emitter([0, 40, 0]);
  },
};
