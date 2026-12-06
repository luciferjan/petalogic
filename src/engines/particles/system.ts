import { Rng } from '../core/rng';
import { makeNoise, type Noise3 } from '../core/noise';
import { clamp } from '../geometry/math';

export interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; tone: number; trail: number[] }
export interface ParticleEnv { cx: number; cy: number; cz: number; radius: number; time: number; wind: number; motion: number; pointer?: { x: number; y: number; active: boolean } }

/** Noise-driven particle swarm: attraction to cluster centres, repulsion from the head shell and pointer, trails, lifespans. */
export class ParticleSystem {
  list: Particle[] = [];
  private rng: Rng;
  private noise: Noise3;
  private clusters: { x: number; y: number; z: number }[] = [];
  private emit: Float32Array;
  count: number;
  constructor(count: number, seed: number | string, emit?: Float32Array) {
    this.rng = new Rng(`particles:${seed}`);
    this.noise = makeNoise(`pn:${seed}`);
    this.emit = emit ?? new Float32Array(0);
    this.count = count;
    for (let i = 0; i < 6; i++) this.clusters.push({ x: 0, y: 0, z: 0 });
  }
  setCount(n: number) { this.count = n; if (this.list.length > n) this.list.length = n; }
  private spawn(env: ParticleEnv, fresh: boolean): Particle {
    const r = this.rng;
    let x: number, y: number, z: number;
    if (this.emit.length >= 3 && r.chance(0.55)) {
      const k = Math.floor(r.next() * (this.emit.length / 3)) * 3;
      x = env.cx + this.emit[k] * 0.6 + r.gauss() * 6; y = env.cy + this.emit[k + 1] * 0.6 + r.gauss() * 6; z = env.cz + this.emit[k + 2] * 0.6 + r.gauss() * 6;
    } else {
      const a = r.range(0, 6.283), e = Math.acos(r.range(-1, 1)), rr = env.radius * r.range(0.4, 1.6);
      x = env.cx + rr * Math.sin(e) * Math.cos(a); y = env.cy + rr * Math.cos(e) * 0.9; z = env.cz + rr * Math.sin(e) * Math.sin(a);
    }
    const max = r.range(3, 9);
    return { x, y, z, vx: 0, vy: 0, vz: 0, life: fresh ? r.range(0, max) : max, max, size: r.range(0.6, 2.2), tone: r.next(), trail: [] };
  }
  update(dt: number, env: ParticleEnv) {
    dt = Math.min(dt, 0.05);
    const r = this.rng, n = this.noise, t = env.time * 0.25;
    this.clusters.forEach((c, i) => {
      c.x = env.cx + n(i * 3.1, t, 0) * env.radius * 1.3; c.y = env.cy + n(i * 3.1, t, 5) * env.radius * 0.9; c.z = env.cz + n(i * 3.1, t, 9) * env.radius * 1.3;
    });
    while (this.list.length < this.count) this.list.push(this.spawn(env, true));
    const m = env.motion;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list[i] = this.spawn(env, false); continue; }
      let best = 1e12, bc = this.clusters[0];
      for (const c of this.clusters) { const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2 + (c.z - p.z) ** 2; if (d < best) { best = d; bc = c; } }
      const f = 0.02 * m;
      let ax = (bc.x - p.x) * f * 0.3, ay = (bc.y - p.y) * f * 0.3, az = (bc.z - p.z) * f * 0.3;
      const hx = p.x - env.cx, hy = p.y - env.cy, hz = p.z - env.cz, hd = Math.hypot(hx, hy, hz) || 1;
      if (hd < env.radius * 0.55) { const k = ((env.radius * 0.55 - hd) / hd) * 0.08 * m; ax += hx * k; ay += hy * k; az += hz * k; }
      const sc = 0.008;
      ax += n(p.x * sc, p.y * sc, t) * 26 * m + env.wind * 14; ay += n(p.y * sc, p.z * sc, t + 7) * 20 * m + 4 * m; az += n(p.z * sc, p.x * sc, t + 13) * 26 * m;
      if (env.pointer?.active) {
        const dx = p.x - env.pointer.x, dy = p.y - env.pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 90 * 90) { const k = (1 - Math.sqrt(d2) / 90) * 260; const d = Math.sqrt(d2) || 1; ax += (dx / d) * k; ay += (dy / d) * k; }
      }
      p.vx = (p.vx + ax * dt) * 0.96; p.vy = (p.vy + ay * dt) * 0.96; p.vz = (p.vz + az * dt) * 0.96;
      p.trail.push(p.x, p.y, p.z); if (p.trail.length > 18) p.trail.splice(0, 3);
      p.x += p.vx * dt * 60 * 0.1 * m + 0; p.y += p.vy * dt * 60 * 0.1 * m; p.z += p.vz * dt * 60 * 0.1 * m;
    }
    void r;
  }
  alpha(p: Particle) { return clamp(Math.sin((Math.PI * p.life) / p.max), 0, 1); }
}
