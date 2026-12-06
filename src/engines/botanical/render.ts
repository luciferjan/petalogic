import { clamp, hexToRgb, lerp, luminance, smoothstep, TAU } from '../geometry/math';
import type { AnimState, Params, PetalShape, Scene, Strand, View } from './types';
import { LAYER_ORDER } from './types';
import { QUALITY } from './params';
import type { ParticleSystem } from '../particles/system';

export type Ctx2D = CanvasRenderingContext2D;

/** Canvas factory so the renderer also runs outside the DOM (tests, Node previews). */
let canvasFactory: (w: number, h: number) => HTMLCanvasElement = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function setCanvasFactory(f: (w: number, h: number) => HTMLCanvasElement) { canvasFactory = f; scratch.clear(); sprites.clear(); }
export const makeCanvas = (w: number, h: number) => canvasFactory(w, h);

export const DEFAULT_VIEW = (p: Params): View => ({ yaw: 0, tilt: (p.viewTilt * Math.PI) / 180, zoom: 1, panX: 0, panY: 0 });

export interface RenderOpts {
  time?: number; transparent?: boolean; ground?: boolean; particles?: ParticleSystem | null; annotations?: boolean; bloomPass?: boolean; fullBloom?: boolean;
}

const ease = (x: number) => x * x * (3 - 2 * x);
const CAM = { cy: 1, sy: 0, ct: 1, st: 0, ox: 0, oy: 0, sc: 1, pivotY: 0 };
let WX = 0, WY = 0, WZ = 0, SX = 0, SY = 0, DEPTH = 0;
function proj(x: number, y: number, z: number) {
  const xr = x * CAM.cy + z * CAM.sy, zr = -x * CAM.sy + z * CAM.cy, vy = y - CAM.pivotY;
  SX = CAM.ox + xr * CAM.sc; SY = CAM.oy - (vy * CAM.ct - zr * CAM.st) * CAM.sc; DEPTH = zr * CAM.ct + vy * CAM.st;
}

/** Per-scene scratch buffers (projected points, tips), reused every frame. */
interface Cache { sx: Float32Array; sy: Float32Array; cnt: Int32Array; tipX: Float32Array; tipY: Float32Array; pcnt: Int32Array; pdepth: Float32Array; palpha: Float32Array; plight: Float32Array; order: number[] }
const caches = new WeakMap<Scene, Cache>();
function cacheFor(sc: Scene): Cache {
  let c = caches.get(sc);
  if (!c) {
    const np = sc.pts.length / 3;
    c = { sx: new Float32Array(np), sy: new Float32Array(np), cnt: new Int32Array(sc.strands.length), tipX: new Float32Array(sc.strands.length), tipY: new Float32Array(sc.strands.length), pcnt: new Int32Array(sc.petals.length), pdepth: new Float32Array(sc.petals.length), palpha: new Float32Array(sc.petals.length), plight: new Float32Array(sc.petals.length), order: [] };
    caches.set(sc, c);
  }
  return c;
}

export interface Frame {
  W: number; H: number; scene: Scene; params: Params; state: AnimState; cache: Cache; pal: string[]; palRgb: number[][]; additive: boolean;
  scale: number; headW: [number, number, number]; head: { x: number; y: number; r: number }; base: { x: number; y: number }; time: number; view: View;
}

export function stemDisp(sc: Scene, st: AnimState, p: Params, time: number, y: number): [number, number] {
  const u = clamp(y / sc.stemH, 0, 1), w = 0.1 + p.wind;
  const sway = w * 34 * Math.pow(u, 1.6) * (Math.sin(time * 1.25) + 0.45 * Math.sin(time * 2.6 + y * 0.01 + 1.3));
  const bend = st.wilt * sc.stemH * 0.5 * Math.pow(u, 2.2);
  return [bend + sway, sway * 0.4];
}
function stemAt(sc: Scene, y: number): [number, number, number] {
  const n = sc.stemN, f = clamp(y / sc.stemH, 0, 1) * n, i = Math.min(Math.floor(f), n - 1), k = f - i, s = sc.stem;
  return [lerp(s[i * 3], s[i * 3 + 3], k), lerp(s[i * 3 + 1], s[i * 3 + 4], k), lerp(s[i * 3 + 2], s[i * 3 + 5], k)];
}

export function prepareFrame(sc: Scene, p: Params, st: AnimState, view: View, W: number, H: number, time: number): Frame {
  const cache = cacheFor(sc), pts = sc.pts, H0 = sc.stemH;
  // ---- camera fit
  const R = sc.headR, ct = Math.cos(view.tilt), stt = Math.sin(view.tilt);
  const up = R * 1.2, down = H0 * ct + R * 0.9 * stt + 20;
  let scale = Math.min((0.9 * H) / (up + down), (0.92 * W) / (2.35 * R)) * view.zoom;
  CAM.cy = Math.cos(view.yaw); CAM.sy = Math.sin(view.yaw); CAM.ct = ct; CAM.st = stt; CAM.sc = scale; CAM.pivotY = H0;
  CAM.ox = W / 2 + view.panX; CAM.oy = H / 2 + ((up - down) * scale) / 2 + view.panY;
  // zoom is applied about the canvas centre
  const additive = luminance(p.background) < 0.45;
  // ---- palette
  const pal: string[] = [], palRgb: number[][] = [];
  const brown = [118, 86, 58], con = p.contrast, wilt = st.wilt;
  for (let i = 0; i < sc.palette.length; i++) {
    const c = sc.palette[i];
    let r = lerp(c[0], brown[0], wilt * 0.75), g = lerp(c[1], brown[1], wilt * 0.75), b = lerp(c[2], brown[2], wilt * 0.75);
    r = clamp((r - 128) * con + 128, 0, 255); g = clamp((g - 128) * con + 128, 0, 255); b = clamp((b - 128) * con + 128, 0, 255);
    const a = clamp(c[3] * (additive ? 0.85 : 1) * (1 - wilt * 0.2), 0, 1);
    palRgb.push([r, g, b, a]);
    pal.push(`rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`);
  }
  // ---- head placement
  const ytop = clamp(st.growth, 0, 1) * H0;
  const sp = stemAt(sc, ytop), [dx, dz] = stemDisp(sc, st, p, time, ytop);
  const HX = sp[0] + dx, HY = sp[1], HZ = sp[2] + dz;
  const hs = lerp(0.03, 1, ease(clamp(st.bud, 0, 1)));
  const wiltAng = st.wilt * 1.9, cphi = Math.cos(-wiltAng), sphi = Math.sin(-wiltAng);
  const windEff = 0.12 + p.wind, tt = time;
  const lightA = (p.lightAngle * Math.PI) / 180, Lx = Math.cos(lightA), Ly = Math.sin(lightA);

  // ---- strands
  for (let si = 0; si < sc.strands.length; si++) {
    const s = sc.strands[si];
    projectStrand(sc, cache, s, si, st, p, pts, ytop, HX, HY, HZ, hs, cphi, sphi, windEff, tt, time);
  }
  // ---- petals
  cache.order.length = 0;
  for (let pi = 0; pi < sc.petals.length; pi++) {
    const q = sc.petals[pi];
    projectPetal(sc, cache, q, pi, st, p, pts, ytop, HX, HY, HZ, hs, cphi, sphi, windEff, tt, time, Lx, Ly);
    if (cache.pcnt[pi] > 0) cache.order.push(pi);
  }
  cache.order.sort((a, b) => cache.pdepth[a] - cache.pdepth[b]);
  proj(HX, HY, HZ);
  const head = { x: SX, y: SY, r: sc.headR * scale * 0.9 };
  proj(0, 0, 0);
  return { W, H, scene: sc, params: p, state: st, cache, pal, palRgb, additive, scale, headW: [HX, HY, HZ], head, base: { x: SX, y: SY }, time, view };
  void scale;
}

let SHOW_ROOTS = false;
export const showRoots = (v: boolean) => { SHOW_ROOTS = v; };
let EL = { k: 1, lift: 0, fx: 0, fy: 0, fall: 0 };
function elementSetup(layer: string, delay: number, id: number, st: AnimState, hs: number) {
  if (layer !== 'head') return;
  const e = ease(clamp((st.bloom - delay * 0.55) / 0.45, 0, 1));
  const f = clamp((st.fall - delay * 0.55) / 0.45, 0, 1);
  EL.k = lerp(0.2, 1, e) * (1 - 0.18 * st.wilt); EL.lift = (1 - e) * 0.85; EL.fall = f;
  EL.fx = Math.sin(id * 7.31) * f * 80; EL.fy = f * f * (260 + (id % 7) * 30);
  void hs;
}

function worldPoint(layer: string, lx: number, ly: number, lz: number, frac: number, amp: number, ph: number, ax: number, ay: number, az: number, st: AnimState, p: Params, sc: Scene, ytop: number, HX: number, HY: number, HZ: number, hs: number, cphi: number, sphi: number, windEff: number, tt: number, leafG: number) {
  if (layer === 'head') {
    const rho = Math.hypot(lx, lz);
    let x = lx * EL.k, z = lz * EL.k, y = ly + EL.lift * rho - st.wilt * rho * 0.4 * EL.k;
    const fl = windEff * amp * frac * frac * 7 * (1 + 0.5 * st.bloom);
    x += fl * Math.sin(tt * 1.7 + ph + frac * 2) * 1.2; z += fl * Math.cos(tt * 1.3 + ph * 1.3) * 0.8; y += fl * 0.3 * Math.sin(tt * 2.1 + ph);
    x *= hs; y *= hs; z *= hs;
    const rx = x * cphi - y * sphi, ry = x * sphi + y * cphi;
    WX = HX + rx + EL.fx; WY = HY + ry - EL.fy; WZ = HZ + z;
    if (EL.fall > 0 && WY < 0) WY = 0;
  } else {
    let x = lx, y = ly, z = lz;
    if (layer === 'leaf') { x = ax + (lx - ax) * leafG; y = ay + (ly - ay) * leafG; z = az + (lz - az) * leafG; }
    const [ddx, ddz] = stemDisp(sc, st, p, tt, Math.max(0, y));
    WX = x + ddx; WY = y; WZ = z + ddz;
    if (layer === 'leaf') { WY -= st.wilt * Math.max(0, (x - ax)) * 0.2; }
  }
}

function leafGrowth(s: { layer: string; delay: number; ay: number }, st: AnimState, ytop: number) {
  if (s.layer !== 'leaf') return 1;
  return ease(clamp((st.leaf - s.delay * 0.6) / 0.4, 0, 1)) * ease(clamp((ytop - s.ay) / 50, 0, 1)) * (1 - 0.25 * st.wilt);
}

function projectStrand(sc: Scene, c: Cache, s: Strand, si: number, st: AnimState, p: Params, pts: Float32Array, ytop: number, HX: number, HY: number, HZ: number, hs: number, cphi: number, sphi: number, windEff: number, tt: number, time: number) {
  c.cnt[si] = 0;
  if (s.layer === 'root') { if (st.root <= 0.001 || !SHOW_ROOTS) return; }
  if (s.layer === 'head' && (st.bud <= 0.001 || st.growth < 0.2)) return;
  const lg = leafGrowth(s, st, ytop);
  if (s.layer === 'leaf' && lg <= 0.001) return;
  elementSetup(s.layer, s.delay, s.id, st, hs);
  if (s.layer === 'head' && EL.fall >= 1 && s.n > 1) { /* fully fallen strands still drawn on the ground */ }
  const n = s.n, base = s.start * 3;
  let out = 0;
  const limit = s.layer === 'root' ? Math.max(2, Math.ceil(n * st.root)) : n;
  for (let i = 0; i < limit; i++) {
    const o = base + i * 3;
    let lx = pts[o], ly = pts[o + 1], lz = pts[o + 2];
    if (s.layer === 'root') { lx *= st.root; ly *= st.root; lz *= st.root; }
    if (s.layer === 'stem' && ly > ytop) {
      if (i > 0) { const pyv = pts[o - 2]; const k = (ytop - pyv) / (ly - pyv || 1); lx = lerp(pts[o - 3], lx, k); lz = lerp(pts[o - 1], lz, k); ly = ytop; worldPoint('stem', lx, ly, lz, i / (n - 1), s.amp, s.ph, 0, 0, 0, st, p, sc, ytop, HX, HY, HZ, hs, cphi, sphi, windEff, tt, lg); proj(WX, WY, WZ); c.sx[s.start + out] = SX; c.sy[s.start + out] = SY; out++; }
      break;
    }
    worldPoint(s.layer, lx, ly, lz, n > 1 ? i / (n - 1) : 1, s.amp, s.ph, s.ax, s.ay, s.az, st, p, sc, ytop, HX, HY, HZ, hs, cphi, sphi, windEff, tt, lg);
    proj(WX, WY, WZ);
    c.sx[s.start + out] = SX; c.sy[s.start + out] = SY; out++;
  }
  c.cnt[si] = out;
  if (out > 0) { c.tipX[si] = c.sx[s.start + out - 1]; c.tipY[si] = c.sy[s.start + out - 1]; }
  void time;
}

function projectPetal(sc: Scene, c: Cache, q: PetalShape, pi: number, st: AnimState, p: Params, pts: Float32Array, ytop: number, HX: number, HY: number, HZ: number, hs: number, cphi: number, sphi: number, windEff: number, tt: number, time: number, Lx: number, Ly: number) {
  c.pcnt[pi] = 0;
  if (q.layer === 'head' && (st.bud <= 0.001 || st.growth < 0.2)) return;
  const lg = leafGrowth(q, st, ytop);
  if (q.layer === 'leaf' && lg <= 0.001) return;
  elementSetup(q.layer, q.delay, q.id, st, hs);
  const base = q.start * 3;
  let dsum = 0;
  for (let i = 0; i < q.n; i++) {
    const o = base + i * 3;
    worldPoint(q.layer, pts[o], pts[o + 1], pts[o + 2], 0.6, 0.5, q.id, q.ax, q.ay, q.az, st, p, sc, ytop, HX, HY, HZ, hs, cphi, sphi, windEff, tt, lg);
    proj(WX, WY, WZ);
    c.sx[q.start + i] = SX; c.sy[q.start + i] = SY; dsum += DEPTH;
  }
  c.pcnt[pi] = q.n; c.pdepth[pi] = dsum / q.n;
  // shading from the petal normal (projected) relative to the light direction
  const f = EL.fall;
  const cx = (c.sx[q.start] + c.sx[q.start + (q.n >> 1)]) * 0.5, cy = (c.sy[q.start] + c.sy[q.start + (q.n >> 1)]) * 0.5;
  const nl = Math.hypot(q.nx, q.nz) || 1;
  const sxn = (q.nx * CAM.cy + q.nz * CAM.sy) / nl, syn = -(q.ny * CAM.ct);
  c.plight[pi] = 0.82 + 0.36 * clamp(sxn * Lx - syn * Ly, -1, 1) * 0.8 + (cx * 0 + cy * 0);
  c.palpha[pi] = q.alpha * (1 - 0.55 * f * f) * (q.layer === 'leaf' ? lg : 1);
  void time; void p;
}

// ---------- drawing ----------
const scratch = new Map<string, HTMLCanvasElement>();
function scratchCanvas(key: string, w: number, h: number): HTMLCanvasElement {
  let c = scratch.get(key);
  if (!c || c.width !== w || c.height !== h) { c = makeCanvas(w, h); scratch.set(key, c); }
  return c;
}
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(rgb: string): HTMLCanvasElement {
  let s = sprites.get(rgb);
  if (!s) {
    s = makeCanvas(64, 64);
    const g = s.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.25, `rgba(${rgb},0.55)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites.set(rgb, s);
  }
  return s;
}

export function drawFrame(ctx: Ctx2D, fr: Frame, opts: RenderOpts = {}) {
  const { W, H, scene: sc, params: p, cache: c, pal, additive, scale } = fr;
  const col = p.collection, st = fr.state;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (opts.transparent) ctx.clearRect(0, 0, W, H);
  else {
    ctx.fillStyle = p.background; ctx.fillRect(0, 0, W, H);
    const bg = hexToRgb(p.background), lift = additive ? 1 : -1;
    const g = ctx.createRadialGradient(fr.head.x, fr.head.y, 0, fr.head.x, fr.head.y, Math.max(W, H) * 0.75);
    g.addColorStop(0, `rgba(${clamp(bg[0] + 7 * lift, 0, 255)},${clamp(bg[1] + 9 * lift, 0, 255)},${clamp(bg[2] + 8 * lift, 0, 255)},0.9)`); g.addColorStop(1, `rgba(${bg[0]},${bg[1]},${bg[2]},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // glow backdrop
  if (p.glow > 0 && st.bud > 0.1 && !opts.transparent) {
    const ac = hexToRgb(col === 'A' ? p.primary : p.accent), pr = hexToRgb(p.primary);
    const la = (p.lightAngle * Math.PI) / 180, gx = fr.head.x + Math.cos(la) * fr.head.r * 0.2, gy = fr.head.y - Math.sin(la) * fr.head.r * 0.2;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, fr.head.r * 1.9);
    const a = p.glow * 0.2 * st.bud * (1 - st.wilt * 0.6);
    g.addColorStop(0, `rgba(${pr[0]},${pr[1]},${pr[2]},${a})`); g.addColorStop(0.5, `rgba(${ac[0]},${ac[1]},${ac[2]},${a * 0.35})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  }
  if (opts.ground) drawGround(ctx, fr);

  const blend = additive ? 'lighter' : 'source-over';
  const wscale = Math.max(scale, 0.0001);
  for (const layer of LAYER_ORDER) {
    // filled shapes (back to front)
    ctx.globalCompositeOperation = 'source-over';
    for (const pi of layer === 'head' ? c.order : c.order.filter((i) => sc.petals[i].layer === layer)) {
      const q = sc.petals[pi];
      if (q.layer !== layer || c.palpha[pi] <= 0.002) continue;
      const a = c.palpha[pi], l = c.plight[pi];
      ctx.beginPath();
      for (let i = 0; i < q.n; i++) { const x = c.sx[q.start + i], y = c.sy[q.start + i]; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.closePath();
      const c0 = fr.palRgb[q.ci0], c1 = fr.palRgb[q.ci1];
      const x0 = c.sx[q.start], y0 = c.sy[q.start], x1 = c.sx[q.start + Math.floor(q.n / 2) - 4 + 4 * 0] ?? x0, y1 = c.sy[q.start + Math.floor(q.n / 2)] ?? y0;
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      const sh = (v: number[]) => `rgba(${clamp(v[0] * l, 0, 255) | 0},${clamp(v[1] * l, 0, 255) | 0},${clamp(v[2] * l, 0, 255) | 0},${(a * v[3]).toFixed(3)})`;
      gr.addColorStop(0, sh(c0)); gr.addColorStop(1, sh(c1));
      ctx.fillStyle = gr; ctx.fill();
    }
    // strands, batched by colour and width
    ctx.globalCompositeOperation = blend;
    const xray = col === 'C' && layer === 'head';
    const passes = xray ? [{ dx: -1.4 * wscale, tint: 'rgba(90,190,255,', k: 0.5 }, { dx: 1.4 * wscale, tint: 'rgba(255,80,190,', k: 0.5 }, { dx: 0, tint: '', k: 1 }] : [{ dx: 0, tint: '', k: 1 }];
    for (const pass of passes) {
      for (const bt of sc.batches) {
        if (bt.layer !== layer) continue;
        const rgb = fr.palRgb[bt.ci];
        ctx.lineWidth = Math.max(0.4, bt.w * wscale * (layer === 'stem' ? 1 : 1));
        ctx.strokeStyle = pass.tint ? `${pass.tint}${(rgb[3] * pass.k * 0.8).toFixed(3)})` : pal[bt.ci];
        ctx.beginPath();
        let any = false;
        for (const si of bt.idx) {
          const s = sc.strands[si], n = c.cnt[si];
          if (n < 2) continue;
          any = true;
          ctx.moveTo(c.sx[s.start] + pass.dx, c.sy[s.start]);
          for (let i = 1; i < n; i++) ctx.lineTo(c.sx[s.start + i] + pass.dx, c.sy[s.start + i]);
        }
        if (any) ctx.stroke();
      }
    }
    // tips
    ctx.globalCompositeOperation = blend;
    drawTips(ctx, fr, layer, wscale);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (opts.particles && p.particleCount > 0 && st.bloom > 0.12 && st.bud > 0.9) drawParticles(ctx, fr, opts.particles, additive);
  ctx.restore();
  if (!opts.transparent && opts.bloomPass !== false && QUALITY[p.quality].bloom && p.bloomFx > 0.01) bloomPass(ctx, fr, opts.fullBloom);
  if (opts.annotations ?? p.annotations) drawAnnotations(ctx, fr);
}

function drawTips(ctx: Ctx2D, fr: Frame, layer: string, ws: number) {
  const { scene: sc, cache: c } = fr;
  const buckets = new Map<string, number[]>();
  for (let si = 0; si < sc.strands.length; si++) {
    const s = sc.strands[si];
    if (s.layer !== layer || s.tip === 0 || c.cnt[si] < 1) continue;
    const key = `${s.tip}|${s.tipCi}`;
    let b = buckets.get(key); if (!b) { b = []; buckets.set(key, b); }
    b.push(si);
  }
  for (const [key, list] of buckets) {
    const [kind, ci] = key.split('|').map(Number);
    ctx.fillStyle = fr.pal[ci]; ctx.strokeStyle = fr.pal[ci]; ctx.lineWidth = Math.max(0.4, 0.5 * ws);
    if (kind === 1 || kind === 2) {
      ctx.beginPath();
      for (const si of list) { const s = sc.strands[si], r = Math.max(0.55, s.tipSize * ws * (kind === 2 ? 1.3 : 0.62)); ctx.moveTo(c.tipX[si] + r, c.tipY[si]); ctx.arc(c.tipX[si], c.tipY[si], r, 0, TAU); }
      ctx.fill();
    } else if (kind === 4) {
      ctx.beginPath();
      for (const si of list) { const s = sc.strands[si], r = Math.max(1, s.tipSize * ws * 0.9); ctx.moveTo(c.tipX[si] + r, c.tipY[si]); ctx.arc(c.tipX[si], c.tipY[si], r, 0, TAU); }
      ctx.stroke();
    } else {
      ctx.beginPath();
      for (const si of list) {
        const s = sc.strands[si], r = Math.max(1.2, s.tipSize * ws * 0.9), x = c.tipX[si], y = c.tipY[si], o = r * 0.45;
        ctx.rect(x - r, y - r, r * 2, r * 2); ctx.rect(x - r + o, y - r - o, r * 2, r * 2);
        ctx.moveTo(x - r, y - r); ctx.lineTo(x - r + o, y - r - o); ctx.moveTo(x + r, y - r); ctx.lineTo(x + r + o, y - r - o); ctx.moveTo(x + r, y + r); ctx.lineTo(x + r + o, y + r - o);
      }
      ctx.stroke();
    }
  }
}

function drawParticles(ctx: Ctx2D, fr: Frame, ps: ParticleSystem, additive: boolean) {
  const p = fr.params, ac = hexToRgb(p.accent), pr = hexToRgb(p.primary);
  const sprs = [sprite(`${ac[0]},${ac[1]},${ac[2]}`), sprite('255,255,255'), sprite(`${pr[0]},${pr[1]},${pr[2]}`)];
  ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
  const br = p.particleBrightness;
  const sc = fr.scale, ws = fr.scale;
  let k = 0;
  for (const q of ps.list) {
    const a = ps.alpha(q) * br * 0.9; if (a <= 0.01) continue;
    proj(q.x, q.y, q.z);
    const size = q.size * 5 * sc * Math.max(0.6, ws * 0.9) + 2;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(sprs[q.tone < 0.45 ? 0 : q.tone < 0.8 ? 1 : 2], SX - size, SY - size, size * 2, size * 2);
    if (q.trail.length >= 6 && ++k % 3 === 0) {
      ctx.globalAlpha = Math.min(1, a * 0.35); ctx.strokeStyle = `rgba(${ac[0]},${ac[1]},${ac[2]},1)`; ctx.lineWidth = Math.max(0.4, 0.6 * sc);
      ctx.beginPath();
      for (let i = 0; i < q.trail.length; i += 3) { proj(q.trail[i], q.trail[i + 1], q.trail[i + 2]); if (i) ctx.lineTo(SX, SY); else ctx.moveTo(SX, SY); }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function bloomPass(ctx: Ctx2D, fr: Frame, full?: boolean) {
  const { W, H } = fr, p = fr.params;
  const src = ctx.canvas;
  const dens = full ? 8 : 10;
  const sw = Math.max(8, Math.round(W / dens)), shh = Math.max(8, Math.round(H / dens));
  const a = scratchCanvas('bloomA', sw, shh), actx = a.getContext('2d')!;
  actx.globalCompositeOperation = 'copy'; actx.imageSmoothingEnabled = true; actx.drawImage(src, 0, 0, sw, shh);
  const b = scratchCanvas('bloomB', Math.max(4, sw >> 2), Math.max(4, shh >> 2)), bctx = b.getContext('2d')!;
  bctx.globalCompositeOperation = 'copy'; bctx.imageSmoothingEnabled = true; bctx.drawImage(a, 0, 0, b.width, b.height);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = fr.additive ? 'lighter' : 'multiply'; ctx.imageSmoothingEnabled = true;
  if (fr.additive) {
    ctx.globalAlpha = p.bloomFx * 0.4; ctx.drawImage(a, 0, 0, W, H);
    ctx.globalAlpha = p.bloomFx * 0.45; ctx.drawImage(b, 0, 0, W, H);
  }
  ctx.restore();
}

function drawGround(ctx: Ctx2D, fr: Frame) {
  const { base, scale, state: st, params: p } = fr;
  const rw = 260 * scale;
  const g = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, rw);
  g.addColorStop(0, 'rgba(120,92,62,0.45)'); g.addColorStop(1, 'rgba(120,92,62,0)');
  ctx.save(); ctx.translate(base.x, base.y); ctx.scale(1, 0.18); ctx.translate(-base.x, -base.y);
  ctx.fillStyle = g; ctx.fillRect(base.x - rw, base.y - rw, rw * 2, rw * 2); ctx.restore();
  ctx.strokeStyle = 'rgba(197,167,107,0.35)'; ctx.lineWidth = Math.max(0.6, scale * 0.8);
  ctx.beginPath(); ctx.moveTo(base.x - rw, base.y); ctx.lineTo(base.x + rw, base.y); ctx.stroke();
  if (st.seed > 0.01) {
    ctx.save(); ctx.globalAlpha = st.seed; ctx.translate(base.x, base.y + 4 * scale);
    const w = 9 * scale * (1 - 0.3 * st.root), h = 15 * scale * (1 - 0.3 * st.root);
    const gr = ctx.createLinearGradient(-w, -h, w, h); gr.addColorStop(0, '#b08a5a'); gr.addColorStop(1, '#4e3722');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,190,0.5)'; ctx.lineWidth = Math.max(0.5, scale * 0.6); ctx.beginPath(); ctx.ellipse(0, 0, w * 0.7, h * 0.7, 0.5, 3.6, 5.2); ctx.stroke();
    ctx.restore();
  }
  void p;
}

export function drawAnnotations(ctx: Ctx2D, fr: Frame) {
  const { head, scale, params: p, W } = fr;
  const ac = hexToRgb(p.collection === 'A' ? p.secondary : p.accent), px = Math.max(10, Math.round(W / 90));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.strokeStyle = `rgba(${ac[0]},${ac[1]},${ac[2]},0.5)`; ctx.fillStyle = `rgba(${ac[0]},${ac[1]},${ac[2]},0.8)`; ctx.lineWidth = Math.max(0.6, scale * 0.7);
  const r = head.r * 1.12;
  ctx.beginPath(); ctx.arc(head.x, head.y, r, 0, TAU); ctx.setLineDash([4 * scale, 6 * scale]); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, l = i % 6 === 0 ? 10 : 5; ctx.beginPath(); ctx.moveTo(head.x + Math.cos(a) * r, head.y + Math.sin(a) * r); ctx.lineTo(head.x + Math.cos(a) * (r + l * scale), head.y + Math.sin(a) * (r + l * scale)); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(head.x - 14 * scale, head.y); ctx.lineTo(head.x + 14 * scale, head.y); ctx.moveTo(head.x, head.y - 14 * scale); ctx.lineTo(head.x, head.y + 14 * scale); ctx.stroke();
  ctx.font = `${px}px "IBM Plex Mono", ui-monospace, monospace`;
  const lx = head.x + r * 0.78, ly = head.y - r * 0.8;
  ctx.beginPath(); ctx.moveTo(head.x + r * 0.7, head.y - r * 0.7); ctx.lineTo(lx + 24 * scale, ly - 14 * scale); ctx.lineTo(lx + 120 * scale, ly - 14 * scale); ctx.stroke();
  ctx.fillText(`SEED 0x${p.seed.toString(16).toUpperCase()}`, lx + 28 * scale, ly - 18 * scale);
  ctx.fillText(`n=${p.petalCount}  φ=137.508°`, lx + 28 * scale, ly - 18 * scale + px * 1.35);
  ctx.fillText(`r=${(fr.scene.headR).toFixed(1)}  ${p.species.toUpperCase()}`, head.x - r, head.y + r + px * 2);
  ctx.restore();
}

/** One-call convenience used by the live canvas, thumbnails and exporters. */
export function renderScene(ctx: Ctx2D, W: number, H: number, sc: Scene, p: Params, st: AnimState, view: View, opts: RenderOpts = {}): Frame {
  showRoots(!!opts.ground);
  const fr = prepareFrame(sc, p, st, view, W, H, opts.time ?? 0);
  drawFrame(ctx, fr, opts);
  return fr;
}
void smoothstep;
