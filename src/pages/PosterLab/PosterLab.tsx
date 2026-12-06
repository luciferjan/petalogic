import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Shuffle } from 'lucide-react';
import { SPECIES, SPECIES_LIST } from '../../algorithms';
import { defaultParams, SPECIES_DEFAULTS } from '../../engines/botanical/params';
import type { Collection, Params, SpeciesId } from '../../engines/botanical/types';
import { COLLECTION_STYLE, PALETTES, applyPalette } from '../../presets';
import { renderStillEx } from '../../exporters';
import { ColorField, Group } from '../../components/Controls';
import { DEFAULT_POSTER, FONT_CSS, FORMATS, POSTER_PRESETS, drawPoster, type FlowerBitmap, type FontKey, type Format, type PosterCfg } from './poster';
import { canvasToBlob, downloadBlob } from '../../utils/download';
import { defaultQuality } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';

export default function PosterLab() {
  useTitle('Poster Lab');
  const [cfg, setCfg] = useState<PosterCfg>(DEFAULT_POSTER);
  const [species, setSpecies] = useState<SpeciesId>('dahlia'), [collection, setCollection] = useState<Collection>('A'), [pal, setPal] = useState('rose-quartz'), [seed, setSeed] = useState(2026);
  const [flowerBg, setFlowerBg] = useState('#0b120e'), [scale, setScale] = useState(2), [busy, setBusy] = useState(false), [fontsReady, setFontsReady] = useState(false);
  const [status, setStatus] = useState('');
  const cv = useRef<HTMLCanvasElement>(null);
  const [bitmap, setBitmap] = useState<FlowerBitmap>({ canvas: null, head: { x: 0, y: 0, r: 0 }, w: 1, h: 1 });
  const set = (p: Partial<PosterCfg>) => setCfg((c) => ({ ...c, ...p }));
  const params: Params = useMemo(() => applyPalette({ ...defaultParams(species, collection, seed), ...COLLECTION_STYLE[collection].params, ...SPECIES_DEFAULTS[species], seed, annotations: false, particleCount: 160, quality: defaultQuality() === 'low' ? 'low' : 'balanced', complexity: 0.7, background: flowerBg }, pal), [species, collection, pal, seed, flowerBg]);
  useEffect(() => { void document.fonts?.ready.then(() => setFontsReady(true)); }, []);
  const [bw, bh] = [900, 1125];
  useEffect(() => {
    setBusy(true);
    const id = setTimeout(() => { try { const r = renderStillEx({ ...params, background: cfg.bg === '#e9e5d9' ? '#e9e5d9' : cfg.bg }, { width: bw, height: bh, transparent: true }); setBitmap({ canvas: r.canvas, head: r.head, w: bw, h: bh }); } finally { setBusy(false); } }, 220);
    return () => clearTimeout(id);
  }, [params, cfg.bg]);
  const meta = useMemo(() => ({ latin: SPECIES[species].latin, petals: params.petalCount, seed, stemH: params.stemHeight, palette: [params.primary, params.secondary, params.accent, cfg.bg], species }), [params, species, seed, cfg.bg]);
  const [W, H] = FORMATS[cfg.format];
  useEffect(() => {
    const c = cv.current; if (!c) return; const k = 0.5; c.width = W * k; c.height = H * k;
    const ctx = c.getContext('2d')!; ctx.clearRect(0, 0, c.width, c.height); drawPoster(ctx, k, cfg, bitmap, meta);
  }, [cfg, bitmap, meta, W, H, fontsReady]);
  const applyPreset = (i: number) => { const p = POSTER_PRESETS[i]; setCfg({ ...DEFAULT_POSTER, ...p.cfg }); setFlowerBg(p.flowerBg); if (p.cfg.bg === '#e9e5d9') { setCollection('C'); setPal('violet-xray'); } };
  const exportPoster = async () => {
    setStatus('Rendering poster…');
    try {
      const k = scale, [fw, fh] = [Math.round(bw * k), Math.round(bh * k)];
      const r = renderStillEx({ ...params, background: cfg.bg, quality: 'high' }, { width: fw, height: fh, transparent: true });
      const out = document.createElement('canvas'); out.width = W * k; out.height = H * k;
      drawPoster(out.getContext('2d')!, k, cfg, { canvas: r.canvas, head: r.head, w: fw, h: fh }, meta);
      downloadBlob(await canvasToBlob(out), `petalogic-poster-${species}-${seed}.png`); setStatus(`Saved ${out.width}×${out.height} PNG`);
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Export failed'); }
  };
  return (
    <div className="page"><main>
      <div className="pl">
        <aside className="panel left" aria-label="Poster controls">
          <h3>Presets</h3>
          <div className="species-grid" style={{ gridTemplateColumns: '1fr' }}>{POSTER_PRESETS.map((p, i) => <button key={p.name} className="sp" onClick={() => applyPreset(i)}>{p.name}<small>{p.cfg.format} · {p.cfg.font}</small></button>)}</div>
          <Group title="Flower" open>
            <select className="field" aria-label="Species" value={species} onChange={(e) => setSpecies(e.target.value as SpeciesId)}>{SPECIES_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <div className="seg" role="group" aria-label="Collection">{(['A', 'B', 'C'] as Collection[]).map((c) => <button key={c} style={{ flex: 1 }} className={collection === c ? 'on' : ''} onClick={() => { setCollection(c); setPal(COLLECTION_STYLE[c].palettes[0]); }}>{c}</button>)}</div>
            <select className="field" aria-label="Palette" value={pal} onChange={(e) => setPal(e.target.value)}>{PALETTES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <div className="row2"><input className="field" aria-label="Seed" inputMode="numeric" value={seed} onChange={(e) => setSeed(Number(e.target.value.replace(/\D/g, '')) || 0)} /><button className="btn small" onClick={() => setSeed(Math.floor(Math.random() * 999999))}><Shuffle size={13} /> Random</button></div>
          </Group>
          <Group title="Composition" open>
            <div className="seg" role="group" aria-label="Format">{(['portrait', 'square', 'landscape'] as Format[]).map((f) => <button key={f} style={{ flex: 1 }} className={cfg.format === f ? 'on' : ''} onClick={() => set({ format: f })}>{f}</button>)}</div>
            <R label="Position X" v={cfg.fx} min={0.1} max={0.9} step={0.01} on={(v) => set({ fx: v })} /><R label="Position Y" v={cfg.fy} min={0.1} max={0.9} step={0.01} on={(v) => set({ fy: v })} /><R label="Scale" v={cfg.fscale} min={0.4} max={1.8} step={0.01} on={(v) => set({ fscale: v })} />
          </Group>
          <Group title="Typography" open>
            <input className="field" aria-label="Title" value={cfg.title} onChange={(e) => set({ title: e.target.value })} /><input className="field" aria-label="Subtitle" value={cfg.subtitle} onChange={(e) => set({ subtitle: e.target.value })} /><input className="field" aria-label="Caption" value={cfg.caption} onChange={(e) => set({ caption: e.target.value })} />
            <select className="field" aria-label="Font" value={cfg.font} onChange={(e) => set({ font: e.target.value as FontKey })}>{(Object.keys(FONT_CSS) as FontKey[]).map((f) => <option key={f} value={f}>{f === 'display' ? 'Cormorant Garamond' : f === 'ui' ? 'Manrope' : 'IBM Plex Mono'}</option>)}</select>
            <R label="Title size" v={cfg.titleSize} min={50} max={240} step={1} on={(v) => set({ titleSize: v })} />
            <div className="row2"><div className="seg">{(['left', 'center'] as const).map((a) => <button key={a} className={cfg.align === a ? 'on' : ''} onClick={() => set({ align: a })}>{a}</button>)}</div><div className="seg">{(['top', 'bottom'] as const).map((a) => <button key={a} className={cfg.textPos === a ? 'on' : ''} onClick={() => set({ textPos: a })}>{a}</button>)}</div></div>
          </Group>
          <Group title="Annotations & diagrams">
            <label className="colorf"><input type="checkbox" checked={cfg.labels} onChange={(e) => set({ labels: e.target.checked })} /> <span>Labels & callouts</span></label>
            <label className="colorf"><input type="checkbox" checked={cfg.measure} onChange={(e) => set({ measure: e.target.checked })} /> <span>Measurement lines</span></label>
            <label className="colorf"><input type="checkbox" checked={cfg.frame} onChange={(e) => set({ frame: e.target.checked })} /> <span>Frame</span></label>
            <select className="field" aria-label="Scientific diagram" value={cfg.diagram} onChange={(e) => set({ diagram: e.target.value as PosterCfg['diagram'] })}><option value="none">No diagram</option><option value="phyllotaxis">Phyllotaxis</option><option value="rose">Rose curve</option><option value="palette">Palette</option></select>
            <select className="field" aria-label="Grid system" value={cfg.grid} onChange={(e) => set({ grid: e.target.value as PosterCfg['grid'] })}><option value="none">No grid</option><option value="columns">12 columns</option><option value="baseline">Baseline grid</option><option value="crosshair">Crosshairs</option></select>
          </Group>
          <Group title="Colour">
            <div className="colors"><ColorField label="Background" value={cfg.bg} onChange={(v) => set({ bg: v })} /><ColorField label="Ink" value={cfg.ink} onChange={(v) => set({ ink: v })} /><ColorField label="Accent" value={cfg.accent} onChange={(v) => set({ accent: v })} /></div>
            <select className="field" aria-label="Background style" value={cfg.bgStyle} onChange={(e) => set({ bgStyle: e.target.value as PosterCfg['bgStyle'] })}><option value="solid">Solid</option><option value="gradient">Soft light</option><option value="grid">Fine grid</option></select>
          </Group>
          <div style={{ padding: 18, display: 'grid', gap: 10 }}>
            <div className="seg" role="group" aria-label="Export scale">{[1, 2, 3].map((s) => <button key={s} style={{ flex: 1 }} className={scale === s ? 'on' : ''} onClick={() => setScale(s)}>{s}× ({W * s}×{H * s})</button>)}</div>
            <button className="btn primary" onClick={() => void exportPoster()}><Download size={14} /> Export poster PNG</button>
            <div className="status" role="status">{status}</div>
          </div>
        </aside>
        <div className="stagebox"><canvas ref={cv} className="poster" aria-label="Poster preview" style={{ aspectRatio: `${W} / ${H}`, opacity: busy ? 0.7 : 1, transition: 'opacity .2s' }} /></div>
      </div>
    </main></div>
  );
}
function R({ label, v, min, max, step, on }: { label: string; v: number; min: number; max: number; step: number; on: (v: number) => void }) {
  return (<div className="ctl"><label><span>{label}</span><span className="v">{step < 1 ? v.toFixed(2) : v}</span></label><input type="range" min={min} max={max} step={step} value={v} style={{ ['--p' as string]: `${((v - min) / (max - min)) * 100}%` }} onChange={(e) => on(Number(e.target.value))} aria-label={label} /></div>);
}
