import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import { frameAlong } from '../engines/botanical/parts';
import { GOLDEN_ANGLE, TAU, clamp, lerp, norm, type Vec3 } from '../engines/geometry/math';

/** A domed cluster of hundreds of four-sepal florets distributed on a spherical cap by golden-angle phyllotaxis. */
export const hydrangea: SpeciesDef = {
  id: 'hydrangea', name: 'Hydrangea', latin: 'Hydrangea macrophylla', countLabel: 'Sepals per floret', collection: 'B',
  blurb: 'Hundreds of tiny florets packed onto a spherical cap by the golden angle.',
  build(b) {
    const { p } = b, r = b.rng.fork('hyd'), J = 1 - p.symmetry, R = 175 * p.petalLength;
    const NF = Math.round((40 + 240 * p.complexity) * (0.55 + 0.45 * b.dens)), phiMax = 1.9;
    b.filScale = 0.5;
    const centres: Vec3[] = [];
    for (let i = 0; i < NF; i++) {
      const t = (i + 0.5) / NF, cp = 1 - t * (1 - Math.cos(phiMax)), sp = Math.sqrt(1 - cp * cp), az = i * GOLDEN_ANGLE;
      const rr = R * (1 + b.noise(Math.cos(az) * 1.3, cp * 2, 4.1) * 0.12 * (1 + J));
      const pos: Vec3 = [rr * sp * Math.cos(az), rr * cp * 0.92 + R * 0.12, rr * sp * Math.sin(az)];
      centres.push(pos);
      const dir = norm([pos[0], pos[1] - R * 0.1, pos[2]]), s = r.range(0.85, 1.2) * (0.85 + 0.25 * (1 - t));
      const tone = clamp(0.1 + 0.7 * (0.5 + 0.5 * b.noise(pos[0] * 0.012, pos[2] * 0.012, 2.2)) + r.gauss() * 0.04, 0, 1);
      const n = p.petalCount, rot = r.range(0, TAU), dl = 0.1 + 0.85 * t;
      b.withFrame(frameAlong(pos, dir, s), () => {
        for (let k = 0; k < n; k++) {
          emitPetal(b, spec({
            theta: rot + (k * TAU) / n, r0: 2, length: 32 * (p.petalWidth * 0.5 + 0.5), width: 36 * (4 / n) ** 0.5, e0: 1.1, e1: 1.38, cup: 0.5, tone, tipCut: 0.2,
            profile: (u) => Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.9 * u, 0, 0.999)), 0.5) * 0.9 + 0.08,
          }), { delay: dl });
        }
        b.dot([0, 3, 0], { ci: b.acc(0.8), tipSize: 2.2, delay: dl });
      });
      if (i % 11 === 0) b.emitter(pos);
    }
    for (let i = 0; i < centres.length; i += 7) {
      const c = centres[i], mid: Vec3 = [c[0] * 0.5 + b.noise(i, 1) * 14, c[1] * 0.45 - 14, c[2] * 0.5 + b.noise(i, 2) * 14];
      b.strand([[0, -4, 0], mid, [c[0] * 0.96, c[1] * 0.96, c[2] * 0.96]], { ci: b.stemCi(0.55), w: 0.6, delay: 0.05 });
    }
  },
};
