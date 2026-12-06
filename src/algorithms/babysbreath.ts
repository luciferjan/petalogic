import type { SpeciesDef } from './types';
import { floret, frameAlong } from '../engines/botanical/parts';
import { clamp, add, cross, mul, norm, type Vec3 } from '../engines/geometry/math';

/** Recursive branching skeleton terminating in minute florets / glowing node tips. */
export const babysbreath: SpeciesDef = {
  id: 'babysbreath', name: "Baby's Breath", latin: 'Gypsophila paniculata', countLabel: 'Petals per floret', collection: 'A',
  blurb: 'A cloud of fine branches, each terminating in a tiny blossom.',
  build(b) {
    const { p } = b, r = b.rng.fork('bb'), col = p.collection;
    const depth = 3 + Math.round(p.branching * 2), cap = Math.round((60 + 520 * p.complexity) * (0.5 + 0.5 * b.dens));
    const R = 310 * p.petalLength;
    let terminals = 0;
    const grow = (pos: Vec3, dir: Vec3, len: number, d: number) => {
      const pts: Vec3[] = [pos], segs = 6;
      let q = pos, dd = dir;
      for (let k = 0; k < segs; k++) {
        dd = norm(add(dd, [b.noise(q[0] * 0.01, q[1] * 0.01, d) * 0.22, 0.02, b.noise(q[2] * 0.01, q[1] * 0.01, d + 9) * 0.22]));
        q = add(q, mul(dd, len / segs)); pts.push(q);
      }
      const lvl = 1 - d / depth, delay = clamp(lvl * 0.7, 0, 0.8);
      const ci = col === 'A' ? b.ci(0.12 + 0.55 * lvl) : b.stemCi(0.45 + 0.4 * lvl);
      const leaf = d === 0 || terminals >= cap;
      b.strand(pts, { ci, w: col === 'A' ? 0.55 + 0.25 * (1 - lvl) : 0.6, delay, tip: leaf && col === 'A' ? (r.chance(0.2) ? 4 : 1) : 0, tipSize: r.range(1.6, 3.2), tipCi: b.light(r.int(0, 2)), amp: 0.5 + lvl });
      if (leaf) {
        terminals++;
        if (col === 'A') {
          for (let k = 0; k < 2; k++) {
            const o = add(q, mul(norm([r.gauss(), r.gauss() * 0.5 + 0.3, r.gauss()]), r.range(8, 20) * p.petalLength));
            b.strand([q, o], { ci: b.ci(0.5), w: 0.4, delay, tip: 1, tipSize: 1.4, tipCi: b.light(1) });
          }
        } else {
          const f = frameAlong(q, dd, r.range(0.2, 0.34), r.range(0, 6));
          b.withFrame(f, () => floret(b, { n: p.petalCount, len: 42, wid: 34, e0: 1.05, tone: r.range(0.1, 0.7), delay, rnd: r, pal: col === 'C' ? 'light' : 'grad' }));
        }
        if (terminals % 6 === 0) b.emitter(q);
        return;
      }
      const kids = r.int(2, 3);
      for (let k = 0; k < kids; k++) {
        const ang = r.range(0.35, 0.85), axis = norm(cross(dd, norm([r.gauss(), r.gauss(), r.gauss()])));
        grow(q, norm(add(mul(dd, Math.cos(ang)), mul(axis, Math.sin(ang)))), len * r.range(0.56, 0.72), d - 1);
      }
    };
    const mains = 4 + Math.round(p.branching * 3);
    for (let i = 0; i < mains; i++) {
      const a = r.range(0, 6.28), e = r.range(0.1, 0.85);
      grow([0, 0, 0], norm([Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]), R * 0.42 * r.range(0.85, 1.1), depth);
    }
  },
};
