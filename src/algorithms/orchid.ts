import type { SpeciesDef } from './types';
import { emitPetal } from '../engines/botanical/represent';
import { spec } from '../engines/botanical/petal';
import type { SceneBuilder } from '../engines/botanical/builder';
import type { Rng } from '../engines/core/rng';
import { cubicBezier, clamp, lerp, norm, cross, type Vec3 } from '../engines/geometry/math';

const PI = Math.PI;
function flower(b: SceneBuilder, r: Rng, delay: number) {
  const { p } = b, J = 1 - p.symmetry, L = p.petalLength;
  const round = (k: number) => (s: number) => Math.pow(Math.sin(PI * clamp(0.1 + 0.9 * s, 0, 0.999)), k) + 0.05;
  const parts: Array<[number, number, number, number, number, number, number]> = [
    // theta, length, width, e0, tone, ruffle, kind(0 sepal,1 petal,2 lip)
    [1.5 * PI, 150, 80, 1.42, 0.12, 0.05, 0],
    [0.19 * PI, 148, 76, 1.42, 0.12, 0.05, 0],
    [0.81 * PI, 148, 76, 1.42, 0.12, 0.05, 0],
    [0, 150, 175, 1.5, 0.05, 0.14, 1],
    [PI, 150, 175, 1.5, 0.05, 0.14, 1],
    [0.5 * PI, 88, 72, 1.25, 0.95, 0.2, 2],
  ];
  parts.forEach(([th, len, wid, e0, tone, ruf, kind], i) => {
    emitPetal(b, spec({
      theta: th + r.gauss() * 0.04 * J, r0: 4, length: len * L * (1 + r.gauss() * 0.04 * J), width: wid * p.petalWidth, e0, e1: e0 + 0.12 * p.curvature + (kind === 2 ? 0.3 : 0),
      cup: kind === 2 ? 0.9 : 0.25, ruffle: ruf, ruffleFreq: 3, tone: tone + r.range(-0.03, 0.03), phase: r.range(0, 6), twist: kind === 1 ? 0.15 * (i % 2 ? 1 : -1) : 0,
      profile: kind === 2 ? (s) => (s < 0.5 ? 0.5 + 0.5 * Math.sin(PI * s) : Math.max(0.12, 1.1 - 1.4 * (s - 0.5) * 1.6) * Math.sin(PI * 0.5 + (s - 0.5) * 2.6) ** 2 + 0.1) : round(kind === 1 ? 0.42 : 0.62),
    }), { delay: delay + (kind === 2 ? 0.2 : kind === 1 ? 0.1 : 0) });
  });
  b.strand([[0, 2, 0], [0, 28, 6], [0, 42, 22]], { ci: b.acc(0.7), w: 2.2, delay: delay + 0.25, tip: 2, tipSize: 5, tipCi: b.light(1) });
}

/** An arching raceme of zygomorphic blooms: dorsal sepal, two lateral sepals, two broad petals and a labellum. */
export const orchid: SpeciesDef = {
  id: 'orchid', name: 'Orchid', latin: 'Phalaenopsis amabilis', countLabel: 'Blooms on raceme', collection: 'B',
  blurb: 'Asymmetric blooms on an arching spray, each with a three-lobed lip.',
  build(b) {
    const { p } = b, r = b.rng.fork('orchid'), nF = p.petalCount;
    b.filScale = 0.55;
    const dx = r.sign(), p0: Vec3 = [0, 0, 0], p1: Vec3 = [dx * 40, 250, 0], p2: Vec3 = [dx * 330 * p.petalLength, 180, 25];
    const arch: Vec3[] = [];
    for (let i = 0; i <= 24; i++) arch.push(cubicBezier(p0, p1, [dx * 200, 330, 10], p2, i / 24));
    b.strand(arch, { ci: b.stemCi(0.45), w: 2, delay: 0 });
    for (let i = 0; i < nF; i++) {
      const s = lerp(0.12, 0.9, nF === 1 ? 0 : i / (nF - 1)), at = cubicBezier(p0, p1, [dx * 200, 330, 10], p2, s);
      const tg = norm([cubicBezier(p0, p1, [dx * 200, 330, 10], p2, s + 0.02)[0] - at[0], cubicBezier(p0, p1, [dx * 200, 330, 10], p2, s + 0.02)[1] - at[1], 0.001]);
      const fwd = norm([dx * 0.25 + tg[0] * 0.2, 0.3, 0.95]), ex: Vec3 = [1, 0, 0], ez = cross(ex, fwd);
      b.strand([[at[0], at[1], at[2]], [at[0] - dx * 12, at[1] + 18, at[2] + (i % 2 ? 24 : -4)]], { ci: b.stemCi(0.5), w: 1, delay: 0.05 * i });
      b.withFrame({ o: [at[0] - dx * 12, at[1] + 18, at[2] + (i % 2 ? 24 : -4)], ex, ey: fwd, ez, s: lerp(1, 0.55, s) }, () => flower(b, r, 0.06 * i));
      b.emitter(at);
    }
    const tip = cubicBezier(p0, p1, [dx * 200, 330, 10], p2, 1);
    for (let k = 0; k < 2; k++) b.dot([tip[0] + dx * 14 * (k + 1), tip[1] - 10 * k, tip[2]], { ci: b.ci(0.2 + 0.2 * k), tip: 2, tipSize: 7 - 2 * k, delay: 0.7 });
  },
};
