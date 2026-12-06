import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Download, Maximize2, Move, Pause, Play, RotateCcw, Shuffle, Sparkles, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import { FlowerCanvas, type CanvasHandle } from '../../components/FlowerCanvas';
import { ColorField, Group, Slider, countLabelOf } from '../../components/Controls';
import { SPECIES_LIST } from '../../algorithms';
import { defaultParams, sanitizeParams, SPECIES_DEFAULTS, PETAL_RANGE, RANGES } from '../../engines/botanical/params';
import { STAGES } from '../../engines/botanical/lifecycle';
import { Rng } from '../../engines/core/rng';
import type { Collection, Params, SpeciesId } from '../../engines/botanical/types';
import { COLLECTIONS, COLLECTION_STYLE, PALETTES, applyPalette, paletteOf } from '../../presets';
import { ARTWORKS, artworkParams } from '../../presets/artworks';
import { exportGIF, exportJSON, exportPNG, exportSVG, exportWebM, idleLoopFrame } from '../../exporters';
import { downloadBlob, fileStem } from '../../utils/download';
import { defaultQuality } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';

const SIZES: Record<string, [number, number]> = { 'Portrait 1080×1350': [1080, 1350], 'Portrait 2160×2700': [2160, 2700], 'Square 2048×2048': [2048, 2048], 'Landscape 1920×1080': [1920, 1080], 'Ultra 3840×2160': [3840, 2160], 'Poster 3000×4500': [3000, 4500] };

function initialParams(search: URLSearchParams, state: unknown): Params {
  const q = defaultQuality();
  const cfg = (state as { config?: Partial<Params> } | null)?.config;
  if (cfg) return sanitizeParams({ ...defaultParams('cosmos', 'A'), ...cfg, quality: cfg.quality ?? q }).params;
  const sp = (search.get('species') as SpeciesId) ?? 'cosmos', col = (search.get('collection') as Collection) ?? 'A';
  let p = defaultParams(sp, col, Number(search.get('seed')) || 20260);
  p = { ...p, ...COLLECTION_STYLE[col].params, quality: q };
  p = applyPalette(p, search.get('palette') ?? COLLECTION_STYLE[col].palettes[0]);
  return sanitizeParams(p).params;
}

export default function Studio() {
  useTitle('Creative Studio');
  const loc = useLocation(); const [search] = useSearchParams();
  const [params, setParams] = useState<Params>(() => initialParams(search, loc.state));
  const [issues, setIssues] = useState<string[]>([]);
  const [playing, setPlaying] = useState(true);
  const [zoom, setZoom] = useState(1), [panning, setPanning] = useState(false);
  const [seedText, setSeedText] = useState(String(params.seed));
  const [panel, setPanel] = useState<'none' | 'left' | 'right'>('none');
  const [stats, setStats] = useState<{ fps: number; strands: number; points: number; build: number } | null>(null);
  const [exp, setExp] = useState(false), [fmt, setFmt] = useState<'png' | 'svg' | 'webm' | 'gif' | 'json'>('png');
  const [size, setSize] = useState('Portrait 2160×2700'), [transparent, setTransparent] = useState(false), [dur, setDur] = useState(4);
  const [status, setStatus] = useState<{ msg: string; err?: boolean; pct?: number }>({ msg: '' });
  const handle = useRef<CanvasHandle>(null), fileIn = useRef<HTMLInputElement>(null);

  const set = useCallback((patch: Partial<Params>) => {
    setParams((prev) => { const r = sanitizeParams({ ...prev, ...patch }, prev); setIssues(r.issues); return r.params; });
  }, []);
  useEffect(() => { setSeedText(String(params.seed)); }, [params.seed]);

  const setSpecies = (species: SpeciesId) => set({ ...SPECIES_DEFAULTS[species], species, petalCount: SPECIES_DEFAULTS[species].petalCount ?? PETAL_RANGE[species][0] });
  const setCollection = (c: Collection) => set({ ...COLLECTION_STYLE[c].params, collection: c, ...pick(PALETTES.find((p) => p.id === COLLECTION_STYLE[c].palettes[0])!) });
  const randomize = () => {
    const r = new Rng(`${Date.now()}`), [lo, hi] = PETAL_RANGE[params.species], pal = PALETTES.find((x) => x.id === r.pick(COLLECTION_STYLE[params.collection].palettes))!;
    set({ seed: r.int(1, 999999), petalCount: Math.round(lo + (hi - lo) * (0.2 + 0.6 * r.next())), petalLength: r.range(0.8, 1.25), petalWidth: r.range(0.8, 1.3), curvature: r.range(0.5, 1.4), symmetry: r.range(0.4, 0.95), complexity: r.range(0.35, 0.9), filamentDensity: r.range(0.4, 0.85), filamentLength: r.range(0.2, 0.8), branchDensity: r.range(0.2, 0.8), viewTilt: r.range(15, 60), ...pick(pal) });
  };
  const reset = () => { const c = params.collection; setParams(sanitizeParams({ ...defaultParams(params.species, c), ...COLLECTION_STYLE[c].params, ...pick(PALETTES.find((x) => x.id === COLLECTION_STYLE[c].palettes[0])!), quality: params.quality }).params); setIssues([]); handle.current?.resetView(); setZoom(1); };
  const generate = () => { const n = Number(seedText); set({ seed: Number.isFinite(n) ? n : params.seed }); };

  const runExport = async () => {
    const [w, h] = SIZES[size]; const stem = fileStem(params);
    setStatus({ msg: 'Rendering…', pct: 0 });
    try {
      const view = handle.current?.getView();
      if (fmt === 'png') downloadBlob(await exportPNG(params, { width: w, height: h, transparent, view }), `${stem}.png`);
      else if (fmt === 'svg') downloadBlob(exportSVG(params, { width: Math.min(w, 2160), height: Math.min(h, 2700), transparent, view }), `${stem}.svg`);
      else if (fmt === 'json') downloadBlob(exportJSON(params), `${stem}.json`);
      else {
        const f = idleLoopFrame(params, null, view), o = { width: Math.min(w, 1080), height: Math.min(h, 1350), duration: dur, fps: fmt === 'gif' ? 15 : 30, onProgress: (p: number) => setStatus({ msg: `Encoding ${fmt.toUpperCase()}…`, pct: p }) };
        downloadBlob(fmt === 'webm' ? await exportWebM(f, o) : await exportGIF(f, o), `${stem}.${fmt}`);
      }
      setStatus({ msg: `Saved ${stem}.${fmt}` });
    } catch (e) { setStatus({ msg: e instanceof Error ? e.message : 'Export failed', err: true }); }
  };
  const importJSON = async (f: File | undefined) => {
    if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d?.params) throw new Error('Not a PETALOGIC configuration'); const r = sanitizeParams({ ...d.params, quality: params.quality }); setParams(r.params); setIssues(r.issues); setStatus({ msg: `Loaded seed ${r.params.seed}` }); }
    catch (e) { setStatus({ msg: e instanceof Error ? e.message : 'Invalid file', err: true }); }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); } else if (e.key === '+' || e.key === '=') handle.current?.zoomBy(1.15); else if (e.key === '-') handle.current?.zoomBy(0.87); else if (e.key.toLowerCase() === 'r') handle.current?.resetView();
  };
  const preset = useMemo(() => paletteOf(params), [params]);
  const [lo, hi] = PETAL_RANGE[params.species];

  return (
    <div className="page">
      <main>
        <div className="studio-tabs">
          <button className={`btn small ${panel === 'left' ? 'active' : ''}`} onClick={() => setPanel(panel === 'left' ? 'none' : 'left')}>Flower & presets</button>
          <button className={`btn small ${panel === 'right' ? 'active' : ''}`} onClick={() => setPanel(panel === 'right' ? 'none' : 'right')}>Parameters</button>
        </div>
        <div className="studio">
          <aside className={`panel left ${panel === 'left' ? 'show' : ''}`} aria-label="Flower selection and presets">
            <h3>Species</h3>
            <div className="species-grid">
              {SPECIES_LIST.map((s) => (<button key={s.id} className={`sp ${params.species === s.id ? 'on' : ''}`} onClick={() => setSpecies(s.id)} aria-pressed={params.species === s.id}>{s.name}<small>{s.latin.split(' ')[0]}</small></button>))}
            </div>
            <h3>Collection</h3>
            <div style={{ padding: '0 18px 12px', display: 'grid', gap: 6 }}>
              {(['A', 'B', 'C'] as Collection[]).map((c) => (<button key={c} className={`sp ${params.collection === c ? 'on' : ''}`} onClick={() => setCollection(c)} aria-pressed={params.collection === c}>{c} · {COLLECTIONS[c].name}</button>))}
            </div>
            <h3>Palette</h3>
            <div className="swatches">
              {PALETTES.map((p) => (<button key={p.id} className={`swatch ${preset === p.id ? 'on' : ''}`} title={p.name} aria-label={p.name} onClick={() => set(pick(p))} style={{ background: `linear-gradient(135deg, ${p.primary} 0 50%, ${p.secondary} 50% 100%)` }} />))}
            </div>
            <h3>Presets</h3>
            <div style={{ padding: '0 18px 14px' }}>
              <select className="field" style={{ width: '100%' }} aria-label="Load preset" value="" onChange={(e) => { const a = ARTWORKS.find((x) => x.id === e.target.value); if (a) { const p = artworkParams(a, params.quality); setParams(sanitizeParams(p).params); setIssues([]); } }}>
                <option value="">Choose a curated preset…</option>
                {ARTWORKS.map((a) => (<option key={a.id} value={a.id}>{a.name} — {a.species}/{a.collection}</option>))}
              </select>
            </div>
            <h3>Generation</h3>
            <div style={{ padding: '0 18px 20px', display: 'grid', gap: 12 }}>
              <div className="ctl"><label htmlFor="q">Rendering quality</label>
                <select id="q" className="field" style={{ width: '100%' }} value={params.quality} onChange={(e) => set({ quality: e.target.value as Params['quality'] })}>
                  <option value="low">Low — fastest, mobile-safe</option><option value="balanced">Balanced</option><option value="high">High — maximum detail</option>
                </select>
              </div>
              <div className="row2"><button className="btn small" onClick={() => fileIn.current?.click()}><Upload size={14} /> Load JSON</button><button className="btn small" onClick={() => downloadBlob(exportJSON(params), `${fileStem(params)}.json`)}>Save JSON</button></div>
              <input ref={fileIn} type="file" accept="application/json" hidden onChange={(e) => { void importJSON(e.target.files?.[0]); e.target.value = ''; }} />
              <label className="colorf" style={{ cursor: 'pointer' }}><input type="checkbox" checked={params.annotations} onChange={(e) => set({ annotations: e.target.checked })} /> <span>Scientific annotations</span></label>
              <p className="notice">Drag to orbit · Shift-drag or ✥ to pan · scroll to zoom · double-click to reset · Space to play/pause.</p>
            </div>
          </aside>

          <section className="stage" aria-label="Artwork canvas" tabIndex={0} onKeyDown={onKey}>
            <div className="viewport">
              <FlowerCanvas ref={handle} params={params} playing={playing} interactive zoom={zoom} onStats={setStats} />
              <div className="vtools">
                <button className="btn icon tip" data-tip="Zoom in" aria-label="Zoom in" onClick={() => handle.current?.zoomBy(1.2)}><ZoomIn size={16} /></button>
                <button className="btn icon tip" data-tip="Zoom out" aria-label="Zoom out" onClick={() => handle.current?.zoomBy(0.83)}><ZoomOut size={16} /></button>
                <button className={`btn icon tip ${panning ? 'active' : ''}`} data-tip="Pan mode" aria-label="Toggle pan mode" aria-pressed={panning} onClick={() => { handle.current?.setPanMode(!panning); setPanning(!panning); }}><Move size={16} /></button>
                <button className="btn icon tip" data-tip="Reset view" aria-label="Reset view" onClick={() => { handle.current?.resetView(); setZoom(1); }}><RotateCcw size={16} /></button>
                <button className="btn icon tip" data-tip="Full screen" aria-label="Full screen" onClick={() => handle.current?.fullscreen()}><Maximize2 size={16} /></button>
              </div>
              {issues.length > 0 && <div className="issues" role="status">{issues.slice(0, 3).map((i) => <div key={i}>⚠ {i}</div>)}</div>}
              <div className="vinfo">SEED {params.seed} · {params.species.toUpperCase()} / {params.collection}{stats && <><br />{stats.strands.toLocaleString()} strands · {stats.points.toLocaleString()} pts · {Math.round(stats.fps)} fps</>}</div>
            </div>
            <div className="bar">
              <button className="btn primary small" onClick={generate}><Sparkles size={14} /> Generate</button>
              <div className="seed"><label className="sr" htmlFor="seed">Seed</label><input id="seed" className="field" inputMode="numeric" value={seedText} onChange={(e) => setSeedText(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && generate()} aria-label="Generation seed" /></div>
              <button className="btn small" onClick={randomize}><Shuffle size={14} /> Randomize</button>
              <button className="btn small" onClick={reset}><RotateCcw size={14} /> Reset</button>
              <div className="spacer" />
              <button className="btn small" onClick={() => setPlaying(!playing)} aria-pressed={playing}>{playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}</button>
              <div className="menu">
                <button className="btn primary small" aria-expanded={exp} onClick={() => setExp(!exp)}><Download size={14} /> Export</button>
                {exp && (
                  <div className="pop" role="dialog" aria-label="Export">
                    <h4>Export artwork</h4>
                    <div className="seg" role="group" aria-label="Format">{(['png', 'svg', 'webm', 'gif', 'json'] as const).map((f) => (<button key={f} className={fmt === f ? 'on' : ''} onClick={() => setFmt(f)}>{f.toUpperCase()}</button>))}</div>
                    {fmt !== 'json' && <select className="field" aria-label="Export size" value={size} onChange={(e) => setSize(e.target.value)}>{Object.keys(SIZES).map((k) => <option key={k}>{k}</option>)}</select>}
                    {(fmt === 'png' || fmt === 'svg') && <label className="colorf"><input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} /> <span>Transparent background</span></label>}
                    {(fmt === 'webm' || fmt === 'gif') && <div className="ctl"><label htmlFor="dur"><span>Duration</span><span className="v">{dur}s</span></label><input id="dur" type="range" min={2} max={10} step={1} value={dur} onChange={(e) => setDur(Number(e.target.value))} /></div>}
                    <p className="notice" style={{ fontSize: 11.5 }}>{fmt === 'svg' ? 'Vector geometry only; bloom and particle glow are raster effects.' : fmt === 'webm' ? 'Recorded in real time; animation sizes cap at 1080 px.' : fmt === 'gif' ? 'GIF frames are limited to 540 px for file size.' : fmt === 'json' ? 'Seed + all parameters. Reload it anytime to reproduce the flower.' : 'High-resolution render of the current view.'}</p>
                    <button className="btn primary" onClick={() => void runExport()}>Export {fmt.toUpperCase()}</button>
                    {status.pct !== undefined && status.pct < 1 && <div className="bartrack"><i style={{ width: `${(status.pct ?? 0) * 100}%` }} /></div>}
                    <div className={`status ${status.err ? 'err' : ''}`} role="status">{status.msg}</div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <aside className={`panel right ${panel === 'right' ? 'show' : ''}`} aria-label="Parameters">
            <Group title="Botanical" open>
              <Slider k="petalCount" p={params} set={set} label={countLabelOf(params)} /><p className="mono" style={{ fontSize: 10.5, margin: '-8px 0 0', color: 'var(--muted)' }}>{params.species}: {lo}–{hi}</p>
              <Slider k="petalLength" p={params} set={set} /><Slider k="petalWidth" p={params} set={set} /><Slider k="curvature" p={params} set={set} /><Slider k="symmetry" p={params} set={set} />
              <Slider k="stemHeight" p={params} set={set} /><Slider k="leafCount" p={params} set={set} /><Slider k="branching" p={params} set={set} /><Slider k="viewTilt" p={params} set={set} />
            </Group>
            <Group title="Detail & geometry" open>
              <Slider k="filamentDensity" p={params} set={set} /><Slider k="filamentLength" p={params} set={set} /><Slider k="branchDensity" p={params} set={set} />
              <Slider k="particleCount" p={params} set={set} /><Slider k="veinComplexity" p={params} set={set} /><Slider k="complexity" p={params} set={set} />
            </Group>
            <Group title="Colour">
              <div className="colors"><ColorField label="Primary" value={params.primary} onChange={(v) => set({ primary: v })} /><ColorField label="Secondary" value={params.secondary} onChange={(v) => set({ secondary: v })} /><ColorField label="Accent" value={params.accent} onChange={(v) => set({ accent: v })} /><ColorField label="Background" value={params.background} onChange={(v) => set({ background: v })} /></div>
              <Slider k="gradient" p={params} set={set} /><Slider k="transparency" p={params} set={set} /><Slider k="colorVariation" p={params} set={set} />
            </Group>
            <Group title="Lighting">
              <Slider k="glow" p={params} set={set} /><Slider k="bloomFx" p={params} set={set} /><Slider k="lightAngle" p={params} set={set} /><Slider k="particleBrightness" p={params} set={set} /><Slider k="contrast" p={params} set={set} /><Slider k="translucency" p={params} set={set} />
            </Group>
            <Group title="Animation" open>
              <div className="ctl"><label htmlFor="stage"><span>Lifecycle stage</span></label>
                <select id="stage" className="field" style={{ width: '100%' }} value={params.stage} onChange={(e) => set({ stage: Number(e.target.value) })}>
                  <option value={0}>Manual — use sliders</option>{STAGES.map((s) => (<option key={s.id} value={s.id}>{s.id}. {s.name}</option>))}
                </select>
              </div>
              <Slider k="growth" p={params} set={set} disabled={params.stage > 0} /><Slider k="bloom" p={params} set={set} label={RANGES.bloom.label} disabled={params.stage > 0} />
              <Slider k="wind" p={params} set={set} /><Slider k="particleMotion" p={params} set={set} /><Slider k="speed" p={params} set={set} />
            </Group>
          </aside>
        </div>
      </main>
    </div>
  );
}
const pick = (p: { primary: string; secondary: string; accent: string; background: string }) => ({ primary: p.primary, secondary: p.secondary, accent: p.accent, background: p.background });
