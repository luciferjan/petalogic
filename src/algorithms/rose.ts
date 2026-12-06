import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import { GOLDEN_ANGLE, TAU, clamp, lerp } from '../engines/geometry/math';

/** Golden-angle spiral of nested, cupped petals: outer petals reflex, inner petals wrap into a bud. */
export const rose: SpeciesDef = {
  id: 'rose', name: 'Rose', latin: 'Rosa × hybrida', countLabel: 'Petals', collection: 'B',
  blurb: 'A phyllotactic spiral of cupped petals that unfurls from a tight bud.',
  build(b) {
    const { p } = b, r = b.rng.fork('rose'), P = p.petalCount, J = 1 - p.symmetry;
    b.filScale = clamp(9 / P, 0.2, 0.6);
    for (let i = 0; i < P; i++) {
      const q = i / Math.max(1, P - 1), e0 = lerp(1.05, 0.06, Math.pow(q, 0.85));
      emitPetal(b, spec({
        theta: i * GOLDEN_ANGLE + r.gauss() * 0.06 * J, r0: lerp(34, 3, q), y0: lerp(0, 70, q),
        length: 150 * p.petalLength * lerp(1, 0.4, Math.pow(q, 0.9)) * (1 + r.gauss() * 0.06 * J), width: lerp(210, 84, q) * p.petalWidth,
        e0, e1: e0 + lerp(0.85, 0.12, q) * p.curvature, bendPow: 1.4, cup: lerp(0.5, 1.2, q), ruffle: lerp(0.22, 0.04, q), ruffleFreq: 2.5,
        tipCut: -0.5, tone: lerp(0.08, 0.7, q) + r.range(-0.04, 0.04), phase: r.range(0, 6),
        profile: (s) => 0.15 + Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.85 * s, 0, 0.98)), 0.5) * 0.85,
      }), { delay: q * 0.85 });
    }
    for (let i = 0; i < 5; i++) {
      emitPetal(b, spec({
        theta: (i * TAU) / 5 + 0.3, r0: 8, y0: -6, length: 75 * p.petalLength, width: 28, e0: 2.15, e1: 2.7 + 0.2 * p.curvature, cup: 0.3, tone: 0.5,
        profile: (s) => Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.8) + 0.02,
      }), { delay: 0, pal: 'green', leaf: true });
    }
    b.emitter([0, 60, 0]);
  },
};
