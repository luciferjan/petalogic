import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import { frameAlong, stamens } from '../engines/botanical/parts';
import type { SceneBuilder } from '../engines/botanical/builder';
import type { Rng } from '../engines/core/rng';
import { TAU, add, mul, norm, smoothstep, type Vec3 } from '../engines/geometry/math';

function blossom(b: SceneBuilder, r: Rng, delay: number) {
  const { p } = b, n = p.petalCount, J = 1 - p.symmetry, rot = r.range(0, TAU);
  for (let i = 0; i < n; i++) {
    emitPetal(b, spec({
      theta: rot + (i * TAU) / n + r.gauss() * 0.06 * J, r0: 6, length: 128 * p.petalLength * (1 + r.gauss() * 0.06 * J), width: 118 * p.petalWidth * (5 / n) ** 0.5,
      e0: 1.12, e1: 1.3 + 0.18 * p.curvature, cup: 0.3, ruffle: 0.07, ruffleFreq: 2, tipCut: 1.5, tone: 0.1 + r.range(0, 0.1), phase: r.range(0, 6), fil: 0.9,
      profile: (s) => 0.2 + 0.8 * smoothstep(0, 0.55, s) * (1 - 0.14 * s),
    }), { delay });
  }
  stamens(b, { n: 18 + Math.round(18 * p.complexity), len: 58, r: 10, spread: 0.85, lift: 0.55, anther: 2.4, delay: delay + 0.15, tone: 0.2, anthTone: 0.7 });
  b.strand([[0, 0, 0], [0, 30, 0], [2, 55, 1]], { ci: b.acc(0.8), w: 1, delay: delay + 0.1, tip: 1, tipSize: 2.6, tipCi: b.acc(0.9) });
}

/** Five notched petals with a fringe of stamens, plus satellite blossoms on curved pedicels. */
export const cherry: SpeciesDef = {
  id: 'cherry', name: 'Cherry Blossom', latin: 'Prunus serrulata', countLabel: 'Petals', collection: 'A',
  blurb: 'Notched, heart-shaped petals fading from blush to white, borne in clusters.',
  build(b) {
    const { p } = b, r = b.rng.fork('cherry');
    const sat = Math.round(p.complexity * 5);
    b.filScale = sat > 2 ? 0.7 : 0.9;
    blossom(b, r, 0);
    for (let k = 0; k < sat; k++) {
      const a = r.range(0, TAU), e = r.range(0.55, 1.35), dir = norm([Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)]);
      const L = r.range(90, 175) * p.petalLength, pts: Vec3[] = [[0, 0, 0]];
      let q: Vec3 = [0, 0, 0], d = dir;
      for (let s = 0; s < 8; s++) { d = norm(add(d, [r.gauss() * 0.05, -0.05, r.gauss() * 0.05])); q = add(q, mul(d, L / 8)); pts.push(q); }
      b.strand(pts, { ci: b.stemCi(0.5), w: 1, delay: 0.1 * k });
      const s = r.range(0.5, 0.78);
      b.withFrame(frameAlong(q, norm(add(d, [0, 0.4, 0.2])), s, r.range(0, 6)), () => blossom(b, r, 0.12 + 0.08 * k));
      if (r.chance(0.6)) {
        const bd = add(q, mul(norm(add(d, [r.gauss() * 0.4, 0.1, r.gauss() * 0.4])), r.range(40, 70)));
        b.strand([q, bd], { ci: b.stemCi(0.5), w: 0.8, delay: 0.1 * k, tip: 2, tipSize: 6, tipCi: b.ci(0.15) });
      }
      b.emitter(q);
    }
  },
};
