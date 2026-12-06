import { TAU, type Vec3 } from '../geometry/math';

/** Parametric petal: a centre-line curve in the (radial, axial) plane plus a width profile. */
export interface PetalSpec {
  theta: number; r0: number; y0: number; length: number; width: number;
  e0: number; e1: number; bendPow: number; twist: number; cup: number;
  ruffle: number; ruffleFreq: number; tipCut: number; tipTeeth: number;
  profile: (s: number) => number; tone: number; recurve: number; phase: number; fil: number;
}
export type PartialSpec = Partial<PetalSpec> & Pick<PetalSpec, 'theta' | 'length' | 'width' | 'profile'>;

export function spec(s: PartialSpec): PetalSpec {
  return { r0: 6, y0: 0, e0: 1.2, e1: 1.4, bendPow: 1, twist: 0, cup: 0.2, ruffle: 0, ruffleFreq: 3, tipCut: 0, tipTeeth: 0, tone: 0.5, recurve: 0, phase: 0, fil: 1, ...s };
}

export interface PFrame { N: number; C: Vec3[]; T: Vec3[]; Nn: Vec3[]; D: Vec3[]; w: number[]; spec: PetalSpec }

export function makeFrame(s: PetalSpec, N: number): PFrame {
  const ct = Math.cos(s.theta), st = Math.sin(s.theta);
  let px = s.r0 * ct, py = s.y0, pz = s.r0 * st;
  const ds = s.length / N;
  const C: Vec3[] = [], T: Vec3[] = [], Nn: Vec3[] = [], D: Vec3[] = [], w: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const e = s.e0 + (s.e1 - s.e0) * Math.pow(t, s.bendPow) + s.recurve * t * t * t;
    const se = Math.sin(e), ce = Math.cos(e);
    const dir: Vec3 = [se * ct, ce, se * st];
    const T0: Vec3 = [-st, 0, ct], N0: Vec3 = [ce * ct, -se, ce * st];
    const tw = s.twist * t, c2 = Math.cos(tw), s2 = Math.sin(tw);
    C.push([px, py, pz]); D.push(dir);
    T.push([T0[0] * c2 + N0[0] * s2, T0[1] * c2 + N0[1] * s2, T0[2] * c2 + N0[2] * s2]);
    Nn.push([N0[0] * c2 - T0[0] * s2, N0[1] * c2 - T0[1] * s2, N0[2] * c2 - T0[2] * s2]);
    w.push(s.width * 0.5 * Math.max(0, s.profile(t)));
    px += dir[0] * ds; py += dir[1] * ds; pz += dir[2] * ds;
  }
  return { N, C, T, Nn, D, w, spec: s };
}

/** Point on the petal surface at centre-line index i and lateral coordinate u∈[-1,1]. */
export function surf(f: PFrame, i: number, u: number): Vec3 {
  const sp = f.spec, t = i / f.N, w = f.w[i], C = f.C[i], T = f.T[i], Nn = f.Nn[i];
  let off = -sp.cup * u * u * w;
  if (sp.ruffle) off += sp.ruffle * w * Math.pow(Math.abs(u), 1.5) * Math.sin(t * sp.ruffleFreq * TAU + u * 1.7 + sp.phase);
  return [C[0] + T[0] * u * w + Nn[0] * off, C[1] + T[1] * u * w + Nn[1] * off, C[2] + T[2] * u * w + Nn[2] * off];
}
export function surfAt(f: PFrame, s: number, u: number): Vec3 {
  const x = Math.min(Math.max(s, 0), 1) * f.N, i = Math.min(Math.floor(x), f.N - 1), k = x - i;
  const a = surf(f, i, u), b = surf(f, i + 1, u);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
/** How far (in length units) the tip centre is pulled back at lateral coordinate u (notches, teeth). */
export function tipPull(f: PFrame, u: number): number {
  const sp = f.spec;
  if (!sp.tipCut) return 0;
  const g = sp.tipTeeth > 0 ? 0.5 + 0.5 * Math.cos(sp.tipTeeth * Math.PI * u) : 1 - Math.abs(u);
  return sp.length * sp.tipCut * 0.1 * g;
}
export function outline(f: PFrame): Vec3[] {
  const N = f.N, out: Vec3[] = [];
  for (let i = 0; i <= N; i++) out.push(surf(f, i, 1));
  const D = f.D[N], steps = 8;
  for (let j = 1; j < steps; j++) {
    const u = 1 - (2 * j) / steps, p = surf(f, N, u), pull = tipPull(f, u);
    out.push([p[0] - D[0] * pull, p[1] - D[1] * pull, p[2] - D[2] * pull]);
  }
  for (let i = N; i >= 0; i--) out.push(surf(f, i, -1));
  return out;
}
