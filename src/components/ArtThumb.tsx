import { useCallback, useEffect, useRef, useState } from 'react';
import { getScene } from '../engines/botanical/cache';
import { DEFAULT_VIEW, drawFrame, prepareFrame } from '../engines/botanical/render';
import { resolveState } from '../engines/botanical/state';
import { ParticleSystem } from '../engines/particles/system';
import type { Params } from '../engines/botanical/types';
import { useInView, useReducedMotion } from '../hooks/useReducedMotion';

/** Lightweight lazy-rendered artwork tile (plain canvas, no p5 instance per tile). Animates on hover/focus when the piece is animated. */
export function ArtThumb({ params, animated = false, className = '', alwaysAnimate = false, zoom = 1 }: { params: Params; animated?: boolean; className?: string; alwaysAnimate?: boolean; zoom?: number }) {
  const [setRef, seen] = useInView<HTMLDivElement>('300px');
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement | null>(null);
  const [hover, setHover] = useState(false), [busy, setBusy] = useState(true);
  const reduced = useReducedMotion();
  const psRef = useRef<ParticleSystem | null>(null);
  const draw = useCallback((t: number, dt: number) => {
    const c = cv.current, el = box.current; if (!c || !el) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6), W = Math.max(2, Math.round(el.clientWidth * dpr)), H = Math.max(2, Math.round(el.clientHeight * dpr));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const sc = getScene(params), st = resolveState(params), view = { ...DEFAULT_VIEW(params), zoom };
    const fr = prepareFrame(sc, params, st, view, W, H, t);
    const n = Math.min(params.particleCount, 300);
    if (n > 0) {
      if (!psRef.current) { psRef.current = new ParticleSystem(n, params.seed, sc.emit); for (let i = 0; i < 70; i++) psRef.current.update(1 / 30, { cx: fr.headW[0], cy: fr.headW[1], cz: fr.headW[2], radius: sc.headR * 1.1, time: i / 30, wind: params.wind, motion: params.particleMotion }); }
      psRef.current.update(dt, { cx: fr.headW[0], cy: fr.headW[1], cz: fr.headW[2], radius: sc.headR * 1.1, time: t, wind: params.wind, motion: params.particleMotion });
    }
    drawFrame(c.getContext('2d')!, fr, { particles: n > 0 ? psRef.current : null });
  }, [params, zoom]);
  useEffect(() => { psRef.current = null; if (!seen) return; setBusy(true); const id = setTimeout(() => { try { draw(1.2, 0); } finally { setBusy(false); } }, 20); return () => clearTimeout(id); }, [seen, draw]);
  useEffect(() => {
    if (!seen || reduced || !((hover && animated) || alwaysAnimate)) return;
    let raf = 0, last = performance.now(), t = 1.2;
    const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; draw(t, dt); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [seen, hover, animated, alwaysAnimate, reduced, draw]);
  useEffect(() => { const el = box.current; if (!el || !seen) return; const ro = new ResizeObserver(() => draw(1.2, 0)); ro.observe(el); return () => ro.disconnect(); }, [seen, draw]);
  return (
    <div ref={(e) => { box.current = e; setRef(e); }} className={className} style={{ position: 'relative', width: '100%', height: '100%' }} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <canvas ref={cv} role="img" aria-label={`${params.species} artwork, collection ${params.collection}, seed ${params.seed}`} style={{ width: '100%', height: '100%' }} />
      {busy && <div className="fcanvas"><div className="loading">GROWING…</div></div>}
    </div>
  );
}
