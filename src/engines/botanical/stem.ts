import { SceneBuilder } from './builder';
import { emitPetal } from './represent';
import { spec } from './petal';
import { GOLDEN_ANGLE, lerp, type Vec3 } from '../geometry/math';

export function buildStem(b: SceneBuilder) {
  const { p, rng } = b, H = b.stemH, N = 40;
  const r = rng.fork('stem');
  const lean = (1 - p.symmetry * 0.6) * r.range(-1, 1) * H * 0.12;
  const pts: Vec3[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([lean * Math.sin(t * Math.PI * 0.9) + b.noise(t * 2.2, 5.1) * H * 0.035 * (1 - p.symmetry * 0.5), t * H, b.noise(t * 2, 9.7) * H * 0.02]);
  }
  b.stemPts = pts;
  const w = p.collection === 'C' ? 1.5 : p.collection === 'B' ? 2.4 : 2.6;
  b.strand(pts, { ci: b.stemCi(0.35), w, layer: 'stem' });
  for (const off of [-1.7, 1.7]) b.strand(pts.map((v) => [v[0] + off, v[1], v[2]] as Vec3), { ci: b.stemCi(0.85), w: 0.7, layer: 'stem' });
  if (p.collection === 'B') b.strand(pts, { ci: b.acc(0.9), w: 0.6, layer: 'stem' });

  const lr = rng.fork('leaves');
  for (let i = 0; i < p.leafCount; i++) {
    const t = 0.1 + 0.5 * ((i + lr.range(0, 0.5)) / Math.max(1, p.leafCount));
    const at = pts[Math.round(t * N)], theta = i * GOLDEN_ANGLE + lr.range(-0.3, 0.3);
    const L = lerp(120, 200, 1 - t) * p.petalLength * lr.range(0.85, 1.1), e0 = lr.range(0.8, 1.2);
    b.withFrame({ o: at, ex: [1, 0, 0], ey: [0, 1, 0], ez: [0, 0, 1], s: 1 }, () => {
      emitPetal(b, spec({
        theta, r0: 2, length: L, width: lr.range(30, 46), e0, e1: e0 + 0.9 * p.curvature, cup: 0.35, twist: lr.range(-0.4, 0.4), tone: 0.3,
        profile: (s: number) => Math.pow(Math.sin(Math.PI * Math.pow(s, 0.7)), 0.8),
      }), { layer: 'leaf', leaf: true, pal: 'green', delay: i / Math.max(1, p.leafCount), anchor: [0, 0, 0] });
    });
  }
  const rr = rng.fork('roots');
  for (let i = 0; i < 7; i++) {
    const th = rr.range(0, 6.28), spread = rr.range(0.3, 1.1), L = rr.range(60, 150), rp: Vec3[] = [[0, 0, 0]];
    let q: Vec3 = [0, 0, 0], d: Vec3 = [Math.cos(th) * spread, -1, Math.sin(th) * spread];
    for (let k = 0; k < 8; k++) { d = [d[0] + rr.gauss() * 0.15, d[1], d[2] + rr.gauss() * 0.15]; q = [q[0] + d[0] * L / 8, q[1] + d[1] * L / 8 * 0.9, q[2] + d[2] * L / 8]; rp.push(q); }
    b.strand(rp, { ci: b.rng.pick([44, 45, 46]), w: 0.8, layer: 'root' });
  }
}
