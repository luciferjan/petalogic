import { getScene } from '../engines/botanical/cache';
import { DEFAULT_VIEW, prepareFrame, drawFrame, renderScene, makeCanvas, type Frame } from '../engines/botanical/render';
import { resolveState } from '../engines/botanical/state';
import { lifecycleAt } from '../engines/botanical/lifecycle';
import { ParticleSystem } from '../engines/particles/system';
import { QUALITY } from '../engines/botanical/params';
import type { AnimState, Params, View } from '../engines/botanical/types';
import { canvasToBlob } from '../utils/download';
import { copyrightLine } from '../utils/site';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';

export interface StillOpts { width: number; height: number; transparent?: boolean; time?: number; state?: AnimState | null; view?: View; ground?: boolean }

function warmParticles(params: Params, scene: ReturnType<typeof getScene>, st: AnimState, view: View, W: number, H: number, time: number) {
  const count = Math.min(params.particleCount, QUALITY[params.quality].pcap);
  if (!count) return null;
  const ps = new ParticleSystem(count, params.seed, scene.emit);
  const fr = prepareFrame(scene, params, st, view, W, H, time);
  for (let i = 0; i < 90; i++) ps.update(1 / 30, { cx: fr.headW[0], cy: fr.headW[1], cz: fr.headW[2], radius: scene.headR * 1.1, time: time + i / 30, wind: params.wind, motion: params.particleMotion });
  return ps;
}

/** Render one still frame to a fresh canvas at the requested pixel size (resolution-independent). */
export function renderStill(params: Params, o: StillOpts): HTMLCanvasElement { return renderStillEx(params, o).canvas; }
export function renderStillEx(params: Params, o: StillOpts): { canvas: HTMLCanvasElement; head: { x: number; y: number; r: number }; scale: number } {
  const scene = getScene(params), st = resolveState(params, o.state), view = o.view ?? DEFAULT_VIEW(params);
  const c = makeCanvas(o.width, o.height), ctx = c.getContext('2d')!;
  const t = o.time ?? 1.5;
  const ps = warmParticles(params, scene, st, view, o.width, o.height, t);
  const fr = renderScene(ctx, o.width, o.height, scene, params, st, view, { time: t, transparent: o.transparent, particles: ps, ground: o.ground, fullBloom: true });
  return { canvas: c, head: fr.head, scale: fr.scale };
}

export async function exportPNG(params: Params, o: StillOpts): Promise<Blob> {
  const c = renderStill(params, o);
  return canvasToBlob(c, 'image/png');
}

export function exportJSON(params: Params, extra: Record<string, unknown> = {}): Blob {
  const doc = { app: 'PETALOGIC', schema: 1, createdAt: new Date().toISOString(), seed: params.seed, species: params.species, collection: params.collection, copyright: copyrightLine(), params, ...extra };
  return new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Vector export: every filament, vein and petal outline as SVG geometry. Bloom/particle glow are raster effects and are not included. */
export function frameToSVG(fr: Frame, o: { transparent?: boolean; meta?: Record<string, unknown> } = {}): string {
  const { W, H, scene: sc, cache: c, params: p } = fr, f = (n: number) => n.toFixed(1);
  const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`];
  out.push(`<title>PETALOGIC — ${esc(p.species)} (seed ${p.seed})</title><metadata>${esc(JSON.stringify({ app: 'PETALOGIC', seed: p.seed, params: p, copyright: copyrightLine(), ...o.meta }))}</metadata>`);
  const defs: string[] = [], body: string[] = [];
  if (!o.transparent) body.push(`<rect width="${W}" height="${H}" fill="${p.background}"/>`);
  const blend = fr.additive ? ' style="mix-blend-mode:screen"' : '';
  const rgba = (ci: number, k = 1) => { const v = fr.palRgb[ci]; return `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})`.replace('rgb', 'rgb') + `` + `;${(v[3] * k).toFixed(3)}`; };
  const col = (ci: number) => rgba(ci).split(';')[0], op = (ci: number) => rgba(ci).split(';')[1];
  const layers = ['root', 'stem', 'leaf', 'head'] as const;
  for (const layer of layers) {
    for (const pi of c.order) {
      const q = sc.petals[pi]; if (q.layer !== layer || c.palpha[pi] <= 0.002) continue;
      let d = ''; for (let i = 0; i < q.n; i++) d += `${i ? 'L' : 'M'}${f(c.sx[q.start + i])} ${f(c.sy[q.start + i])}`;
      const id = `g${pi}`, c0 = fr.palRgb[q.ci0], c1 = fr.palRgb[q.ci1];
      defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(c.sx[q.start])}" y1="${f(c.sy[q.start])}" x2="${f(c.sx[q.start + (q.n >> 1)])}" y2="${f(c.sy[q.start + (q.n >> 1)])}"><stop offset="0" stop-color="rgb(${c0[0] | 0},${c0[1] | 0},${c0[2] | 0})" stop-opacity="${(c0[3] * c.palpha[pi]).toFixed(3)}"/><stop offset="1" stop-color="rgb(${c1[0] | 0},${c1[1] | 0},${c1[2] | 0})" stop-opacity="${(c1[3] * c.palpha[pi]).toFixed(3)}"/></linearGradient>`);
      body.push(`<path d="${d}Z" fill="url(#${id})"/>`);
    }
    const g: string[] = [];
    for (const bt of sc.batches) {
      if (bt.layer !== layer) continue;
      let d = '';
      for (const si of bt.idx) { const s = sc.strands[si], n = c.cnt[si]; if (n < 2) continue; for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${f(c.sx[s.start + i])} ${f(c.sy[s.start + i])}`; }
      if (d) g.push(`<path d="${d}" stroke="${col(bt.ci)}" stroke-opacity="${op(bt.ci)}" stroke-width="${Math.max(0.4, bt.w * fr.scale).toFixed(2)}"/>`);
    }
    const tips: string[] = [];
    sc.strands.forEach((s, si) => { if (s.layer === layer && s.tip && c.cnt[si] > 0) tips.push(`<circle cx="${f(c.tipX[si])}" cy="${f(c.tipY[si])}" r="${Math.max(0.6, s.tipSize * fr.scale * 0.7).toFixed(2)}" fill="${col(s.tipCi)}" fill-opacity="${op(s.tipCi)}"/>`); });
    if (g.length || tips.length) body.push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"${blend}>${g.join('')}</g><g${blend}>${tips.join('')}</g>`);
  }
  out.push(`<defs>${defs.join('')}</defs>`, ...body, '</svg>');
  return out.join('\n');
}
export function exportSVG(params: Params, o: StillOpts): Blob {
  const scene = getScene(params), st = resolveState(params, o.state), view = o.view ?? DEFAULT_VIEW(params);
  const fr = prepareFrame(scene, params, st, view, o.width, o.height, o.time ?? 1.5);
  return new Blob([frameToSVG(fr, { transparent: o.transparent })], { type: 'image/svg+xml' });
}

export type FrameFn = (ctx: CanvasRenderingContext2D, W: number, H: number, t: number, i: number) => void;
export interface AnimOpts { width: number; height: number; duration: number; fps: number; onProgress?: (p: number) => void }

/** Real-time WebM capture of the live renderer via MediaRecorder. */
export async function exportWebM(draw: FrameFn, o: AnimOpts): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') throw new Error('WebM recording is not supported in this browser');
  const c = makeCanvas(o.width, o.height), ctx = c.getContext('2d')!;
  const stream = (c as HTMLCanvasElement).captureStream(o.fps);
  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) throw new Error('No WebM codec available');
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 }), chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((res) => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });
  rec.start();
  await new Promise<void>((resolve) => {
    const t0 = performance.now(); let i = 0;
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      draw(ctx, o.width, o.height, Math.min(t, o.duration), i++); o.onProgress?.(Math.min(1, t / o.duration));
      if (t < o.duration) requestAnimationFrame(tick); else resolve();
    };
    tick();
  });
  rec.stop();
  return done;
}

/** Offline GIF encoding: frames are rendered deterministically (no real-time dependency). */
export async function exportGIF(draw: FrameFn, o: AnimOpts): Promise<Blob> {
  const scale = Math.min(1, 540 / Math.max(o.width, o.height)), W = Math.round(o.width * scale), H = Math.round(o.height * scale);
  const c = makeCanvas(W, H), ctx = c.getContext('2d', { willReadFrequently: true })!, enc = GIFEncoder();
  const n = Math.max(2, Math.round(o.duration * o.fps));
  for (let i = 0; i < n; i++) {
    draw(ctx, W, H, (i / n) * o.duration, i);
    const { data } = ctx.getImageData(0, 0, W, H), pal = quantize(data, 256), idx = applyPalette(data, pal);
    enc.writeFrame(idx, W, H, { palette: pal, delay: Math.round(1000 / o.fps), repeat: 0 });
    o.onProgress?.((i + 1) / n);
    await new Promise((r) => setTimeout(r, 0));
  }
  enc.finish();
  return new Blob([enc.bytes() as BlobPart], { type: 'image/gif' });
}

/** Frame function that loops idle motion (wind + particles) at the given state. */
export function idleLoopFrame(params: Params, st?: AnimState | null, view?: View): FrameFn {
  const scene = getScene(params), state = resolveState(params, st), v = view ?? DEFAULT_VIEW(params);
  let ps: ParticleSystem | null = null, last = 0;
  return (ctx, W, H, t, i) => {
    const fr = prepareFrame(scene, params, state, v, W, H, t);
    if (i === 0 || !ps) { ps = params.particleCount ? new ParticleSystem(Math.min(params.particleCount, QUALITY[params.quality].pcap), params.seed, scene.emit) : null; last = t; }
    ps?.update(Math.max(0.001, t - last), { cx: fr.headW[0], cy: fr.headW[1], cz: fr.headW[2], radius: scene.headR * 1.1, time: t, wind: params.wind, motion: params.particleMotion });
    last = t;
    drawFrame(ctx, fr, { particles: ps });
  };
}
export { drawFrame };

/** Frame function that plays the whole lifecycle (seed → falling petals) over the clip duration. */
export function lifecycleFrame(params: Params, total = 8): FrameFn {
  const scene = getScene(params), v = DEFAULT_VIEW(params);
  return (ctx, W, H, t) => {
    const st = lifecycleAt(Math.min(1, t / total));
    drawFrame(ctx, prepareFrame(scene, params, st, v, W, H, t), { ground: true });
  };
}
