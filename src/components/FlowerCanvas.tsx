import { forwardRef, useDeferredValue, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import p5 from 'p5';
import { getScene } from '../engines/botanical/cache';
import { DEFAULT_VIEW, drawFrame, prepareFrame, type Frame } from '../engines/botanical/render';
import { resolveState } from '../engines/botanical/state';
import { ParticleSystem } from '../engines/particles/system';
import { QUALITY } from '../engines/botanical/params';
import type { AnimState, Params, Scene, View } from '../engines/botanical/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface CanvasHandle {
  getCanvas(): HTMLCanvasElement | null; resetView(): void; zoomBy(f: number): void; setPanMode(on: boolean): void; getView(): View; getTime(): number; getScene(): Scene;
  fullscreen(): void; getFrame(): Frame | null;
}
interface Props {
  params: Params; playing?: boolean; stateRef?: { current: AnimState | null }; interactive?: boolean; ground?: boolean; className?: string; zoom?: number; pan?: [number, number];
  onStats?: (s: { fps: number; strands: number; points: number; build: number }) => void; label?: string;
}

/** p5.js sketch host. p5 owns the canvas, pixel density and draw loop; geometry comes from the procedural engine. */
export const FlowerCanvas = forwardRef<CanvasHandle, Props>(function FlowerCanvas({ params, playing = true, stateRef, interactive = false, ground = false, className = '', zoom = 1, pan, onStats, label }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const deferred = useDeferredValue(params);
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const t0 = useRef(0);
  const scene = useMemo(() => { try { const s0 = performance.now(); const s = getScene(deferred); t0.current = performance.now() - s0; return s; } catch (e) { setErr(String(e)); return null; } }, [deferred]);
  const live = useRef({ params: deferred, scene, playing: playing && !reduced, ground, stateRef, dirty: true, zoom, onStats });
  live.current.params = deferred; live.current.scene = scene; live.current.playing = playing && !reduced; live.current.ground = ground; live.current.stateRef = stateRef; live.current.onStats = onStats; live.current.dirty = true;
  const viewRef = useRef<View>({ ...DEFAULT_VIEW(deferred), zoom });
  const timeRef = useRef(0), panMode = useRef(false), frameRef = useRef<Frame | null>(null), p5Ref = useRef<p5 | null>(null), psRef = useRef<ParticleSystem | null>(null);
  const userTilt = useRef(false);
  useEffect(() => { if (!userTilt.current) viewRef.current.tilt = (deferred.viewTilt * Math.PI) / 180; }, [deferred.viewTilt]);
  useEffect(() => { viewRef.current.zoom = zoom; if (pan) { viewRef.current.panX = pan[0]; viewRef.current.panY = pan[1]; } live.current.dirty = true; }, [zoom, pan]);

  useImperativeHandle(ref, () => ({
    getCanvas: () => host.current?.querySelector('canvas') ?? null,
    resetView: () => { userTilt.current = false; viewRef.current = { ...DEFAULT_VIEW(live.current.params), zoom }; live.current.dirty = true; },
    zoomBy: (f) => { viewRef.current.zoom = Math.min(6, Math.max(0.35, viewRef.current.zoom * f)); live.current.dirty = true; },
    setPanMode: (on) => { panMode.current = on; },
    getView: () => ({ ...viewRef.current }), getTime: () => timeRef.current, getScene: () => live.current.scene!, getFrame: () => frameRef.current,
    fullscreen: () => { const el = host.current; if (el?.requestFullscreen) void el.requestFullscreen(); },
  }), [zoom]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let inst: p5 | null = null, visible = true;
    try {
      inst = new p5((s: p5) => {
        let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 60;
        const size = () => ({ w: Math.max(2, el.clientWidth), h: Math.max(2, el.clientHeight) });
        s.setup = () => {
          const { w, h } = size(); const c = s.createCanvas(w, h); c.parent(el);
          s.pixelDensity(Math.min(window.devicePixelRatio || 1, QUALITY[live.current.params.quality].dpr)); s.frameRate(60); setReady(true);
        };
        s.draw = () => {
          const L = live.current, sc = L.scene; if (!sc || !visible) return;
          const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
          if (L.playing) timeRef.current += dt * L.params.speed;
          if (!L.playing && !L.dirty && !L.stateRef?.current) return;
          L.dirty = false;
          const pd = s.pixelDensity(), W = Math.round(s.width * pd), H = Math.round(s.height * pd);
          const st = resolveState(L.params, L.stateRef?.current);
          const fr = prepareFrame(sc, L.params, st, viewRef.current, W, H, timeRef.current);
          frameRef.current = fr;
          const want = Math.min(L.params.particleCount, QUALITY[L.params.quality].pcap);
          if (want > 0) {
            if (!psRef.current || (psRef.current as { emitKey?: Scene }).emitKey !== sc) { psRef.current = new ParticleSystem(want, L.params.seed, sc.emit); (psRef.current as { emitKey?: Scene }).emitKey = sc; }
            psRef.current.setCount(want);
            psRef.current.update(L.playing ? dt * L.params.speed : 0, { cx: fr.headW[0], cy: fr.headW[1], cz: fr.headW[2], radius: sc.headR * 1.1, time: timeRef.current, wind: L.params.wind, motion: L.params.particleMotion });
          } else psRef.current = null;
          drawFrame((s as unknown as { drawingContext: CanvasRenderingContext2D }).drawingContext, fr, { particles: psRef.current, ground: L.ground });
          fpsAcc += dt; fpsN++;
          if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; L.onStats?.({ fps, strands: sc.stats.strands, points: sc.stats.points, build: t0.current }); }
        };
        const ro = new ResizeObserver(() => { const { w, h } = size(); if (w !== s.width || h !== s.height) { s.resizeCanvas(w, h); live.current.dirty = true; } });
        ro.observe(el);
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) live.current.dirty = true; }, { threshold: 0 });
        io.observe(el);
        (s as unknown as { remove: () => void }).remove = ((orig) => () => { ro.disconnect(); io.disconnect(); orig(); })((s as unknown as { remove: () => void }).remove);
      }, el);
      p5Ref.current = inst;
    } catch (e) { setErr(`Rendering is unavailable: ${String(e)}`); }
    return () => { inst?.remove(); p5Ref.current = null; };
  }, []);
  // pixel density follows quality
  useEffect(() => { p5Ref.current?.pixelDensity(Math.min(window.devicePixelRatio || 1, QUALITY[deferred.quality].dpr)); }, [deferred.quality]);

  // pointer interaction: orbit (drag), pan (shift/middle/pan mode), zoom (wheel / pinch)
  useEffect(() => {
    const el = host.current; if (!el || !interactive) return;
    const pts = new Map<number, { x: number; y: number }>(); let pinch = 0;
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId); if (!prev) { return; }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const v = viewRef.current, pd = p5Ref.current?.pixelDensity() ?? 1;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) v.zoom = Math.min(6, Math.max(0.35, v.zoom * (d / pinch))); pinch = d; }
      else if (panMode.current || e.shiftKey || e.buttons === 4 || e.buttons === 2) { v.panX += dx * pd; v.panY += dy * pd; }
      else { v.yaw += dx * 0.008; v.tilt = Math.min(Math.PI / 2, Math.max(0, v.tilt + dy * 0.006)); userTilt.current = true; }
      live.current.dirty = true;
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const v = viewRef.current; v.zoom = Math.min(6, Math.max(0.35, v.zoom * Math.exp(-e.deltaY * 0.0012))); live.current.dirty = true; };
    const dbl = () => { userTilt.current = false; viewRef.current = { ...DEFAULT_VIEW(live.current.params), zoom }; live.current.dirty = true; };
    const ctx = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('dblclick', dbl); el.addEventListener('contextmenu', ctx);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('dblclick', dbl); el.removeEventListener('contextmenu', ctx); };
  }, [interactive, zoom]);

  return (
    <div ref={host} className={`fcanvas ${interactive ? 'grab' : ''} ${className}`} role="img" aria-label={label ?? `Generative ${params.species} artwork, seed ${params.seed}`}>
      {!ready && !err && <div className="loading">GROWING…</div>}
      {err && <div className="errmsg"><div><div className="display" style={{ fontSize: 28 }}>The garden is resting</div><p className="mono" style={{ fontSize: 12 }}>{err}</p></div></div>}
    </div>
  );
});
