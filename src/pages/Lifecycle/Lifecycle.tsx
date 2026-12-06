import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import { FlowerCanvas } from '../../components/FlowerCanvas';
import { SPECIES_LIST } from '../../algorithms';
import { defaultParams, SPECIES_DEFAULTS } from '../../engines/botanical/params';
import { STAGES, lifecycleAt, stageAt, stageMid } from '../../engines/botanical/lifecycle';
import type { AnimState, Collection, SpeciesId } from '../../engines/botanical/types';
import { COLLECTION_STYLE, PALETTES, applyPalette } from '../../presets';
import { exportGIF, exportPNG, exportWebM, lifecycleFrame } from '../../exporters';
import { downloadBlob, fileStem } from '../../utils/download';
import { defaultQuality, useReducedMotion } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';

const DURATION = 24; // seconds for one full lifecycle at 1×

export default function Lifecycle() {
  useTitle('Lifecycle');
  const reduced = useReducedMotion();
  const [species, setSpecies] = useState<SpeciesId>('cosmos'), [collection, setCollection] = useState<Collection>('A'), [pal, setPal] = useState('rose-quartz');
  const [playing, setPlaying] = useState(!reduced), [speed, setSpeed] = useState(1), [t, setT] = useState(0.5);
  const [status, setStatus] = useState({ msg: '', err: false });
  const tRef = useRef(0.5), stateRef = useRef<AnimState | null>(lifecycleAt(0.5)), playRef = useRef(playing), speedRef = useRef(speed);
  playRef.current = playing; speedRef.current = speed;
  const params = useMemo(() => applyPalette({ ...defaultParams(species, collection, 4242), ...COLLECTION_STYLE[collection].params, ...SPECIES_DEFAULTS[species], stemHeight: 400, leafCount: Math.max(2, SPECIES_DEFAULTS[species].leafCount ?? 2), particleCount: 140, quality: defaultQuality() === 'high' ? 'balanced' : defaultQuality(), wind: 0.3 }, pal), [species, collection, pal]);

  const apply = useCallback((v: number) => { tRef.current = v; stateRef.current = lifecycleAt(v); setT(v); }, []);
  useEffect(() => { apply(tRef.current); }, [apply]);
  useEffect(() => {
    let raf = 0, last = performance.now(), acc = 0, hold = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (playRef.current) {
        if (tRef.current >= 1) { hold += dt; if (hold > 1.6) { hold = 0; tRef.current = 0; } }
        else tRef.current = Math.min(1, tRef.current + (dt * speedRef.current) / DURATION);
        stateRef.current = lifecycleAt(tRef.current); acc += dt;
        if (acc > 0.05) { acc = 0; setT(tRef.current); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);
  const stage = stageAt(t);
  const exportClip = async (kind: 'gif' | 'webm' | 'png') => {
    setStatus({ msg: kind === 'png' ? 'Rendering…' : 'Recording lifecycle…', err: false });
    try {
      if (kind === 'png') downloadBlob(await exportPNG(params, { width: 1620, height: 2025, state: lifecycleAt(tRef.current), ground: true }), `${fileStem(params)}-t${Math.round(tRef.current * 100)}.png`);
      else {
        const total = 8, o = { width: 810, height: 1012, duration: total, fps: kind === 'gif' ? 12 : 30, onProgress: (p: number) => setStatus({ msg: `Encoding ${kind.toUpperCase()} ${Math.round(p * 100)}%`, err: false }) };
        const f = lifecycleFrame(params, total);
        downloadBlob(kind === 'gif' ? await exportGIF(f, o) : await exportWebM(f, o), `${fileStem(params)}-lifecycle.${kind}`);
      }
      setStatus({ msg: 'Export complete', err: false });
    } catch (e) { setStatus({ msg: e instanceof Error ? e.message : 'Export failed', err: true }); }
  };
  return (
    <div className="page">
      <header className="page-head" style={{ padding: '48px 0 28px' }}><div className="wrap"><div className="eyebrow">Ten stages · real geometry</div><h1 className="display" style={{ fontSize: 'clamp(40px,6vw,74px)' }}>The flower <em>lifecycle.</em></h1></div></header>
      <main>
        <div className="lc">
          <div>
            <div className="view"><FlowerCanvas params={params} stateRef={stateRef} playing={playing} ground interactive label={`Lifecycle animation of a ${species}: ${stage.name}`} /></div>
            <div className="lc-ctl">
              <div className="timeline">
                <input type="range" min={0} max={1000} value={Math.round(t * 1000)} aria-label="Lifecycle timeline" style={{ ['--p' as string]: `${t * 100}%` }} onChange={(e) => { setPlaying(false); apply(Number(e.target.value) / 1000); }} />
                <div className="marks">{STAGES.map((s) => <span key={s.id}>{s.id}</span>)}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <button className="btn small primary" onClick={() => { if (tRef.current >= 1) apply(0); setPlaying(!playing); }}>{playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}</button>
                <button className="btn small" onClick={() => { apply(0); setPlaying(true); }}><RotateCcw size={14} /> Restart</button>
                <div className="seg" role="group" aria-label="Speed">{[0.5, 1, 2, 4].map((s) => <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)}>{s}×</button>)}</div>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--gold)' }}>{stage.id}/10 · {stage.name.toUpperCase()} · t={t.toFixed(3)}</span>
                <div style={{ flex: 1 }} />
                <button className="btn small" onClick={() => void exportClip('png')}><Download size={13} /> PNG</button>
                <button className="btn small" onClick={() => void exportClip('gif')}><Download size={13} /> GIF</button>
                <button className="btn small" onClick={() => void exportClip('webm')}><Download size={13} /> WebM</button>
              </div>
              <div className={`status ${status.err ? 'err' : ''}`} role="status">{status.msg}</div>
            </div>
          </div>
          <aside aria-label="Lifecycle settings">
            <div className="eyebrow">Specimen</div>
            <div style={{ display: 'grid', gap: 10, margin: '12px 0 20px' }}>
              <select className="field" aria-label="Species" value={species} onChange={(e) => setSpecies(e.target.value as SpeciesId)}>{SPECIES_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <div className="seg" role="group" aria-label="Collection" style={{ width: '100%' }}>{(['A', 'B', 'C'] as Collection[]).map((c) => <button key={c} style={{ flex: 1 }} className={collection === c ? 'on' : ''} onClick={() => { setCollection(c); setPal(COLLECTION_STYLE[c].palettes[0]); }}>Collection {c}</button>)}</div>
              <select className="field" aria-label="Palette" value={pal} onChange={(e) => setPal(e.target.value)}>{PALETTES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </div>
            <div className="eyebrow">Stages</div>
            <ol className="stages">
              {STAGES.map((s) => (<li key={s.id} className={stage.id === s.id ? 'on' : ''}><button onClick={() => { setPlaying(false); apply(stageMid(s.id)); }}><span className="n">{String(s.id).padStart(2, '0')}</span><span><b>{s.name}</b><small>{s.note}</small></span></button></li>))}
            </ol>
          </aside>
        </div>
      </main>
    </div>
  );
}
