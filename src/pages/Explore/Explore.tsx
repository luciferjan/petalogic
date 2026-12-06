import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Maximize2, Search, X } from 'lucide-react';
import { ArtThumb } from '../../components/ArtThumb';
import { FlowerCanvas } from '../../components/FlowerCanvas';
import { SPECIES, SPECIES_LIST } from '../../algorithms';
import { ARTWORKS, artworkParams, type Artwork } from '../../presets/artworks';
import { COLLECTIONS, PALETTES } from '../../presets';
import { defaultQuality } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';

type Sort = 'curated' | 'name' | 'species' | 'complexity' | 'seed';
const CX = { low: 1, medium: 2, high: 3 };

export default function Explore() {
  useTitle('Explore');
  const nav = useNavigate(); const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(''), [species, setSpecies] = useState('all'), [palette, setPalette] = useState('all'), [motion, setMotion] = useState('all'), [cx, setCx] = useState('all'), [sort, setSort] = useState<Sort>('curated');
  const col = sp.get('collection') ?? 'all';
  const [open, setOpen] = useState<Artwork | null>(null);
  const quality = defaultQuality() === 'high' ? 'balanced' : defaultQuality();
  const list = useMemo(() => {
    let r = ARTWORKS.filter((a) => (col === 'all' || a.collection === col) && (species === 'all' || a.species === species) && (palette === 'all' || a.palette === palette) && (motion === 'all' || a.motion === motion) && (cx === 'all' || a.complexity === cx));
    const s = q.trim().toLowerCase();
    if (s) r = r.filter((a) => `${a.name} ${a.species} ${SPECIES[a.species].name} ${a.desc} ${a.seed} ${COLLECTIONS[a.collection].name}`.toLowerCase().includes(s));
    const cmp: Record<Sort, (a: Artwork, b: Artwork) => number> = { curated: () => 0, name: (a, b) => a.name.localeCompare(b.name), species: (a, b) => a.species.localeCompare(b.species), complexity: (a, b) => CX[b.complexity] - CX[a.complexity], seed: (a, b) => a.seed - b.seed };
    return [...r].sort(cmp[sort]);
  }, [q, species, palette, motion, cx, col, sort]);
  const studio = (a: Artwork) => nav('/studio', { state: { config: artworkParams(a, defaultQuality()) } });
  const clear = () => { setQ(''); setSpecies('all'); setPalette('all'); setMotion('all'); setCx('all'); setSort('curated'); setSp({}); };

  return (
    <div className="page">
      <header className="page-head"><div className="wrap"><div className="eyebrow">The digital botanical gallery</div><h1 className="display">Explore <em>the exhibition.</em></h1><p className="lede">{ARTWORKS.length} procedurally generated artworks across three collections. Every seed below reproduces its flower exactly.</p></div></header>
      <div className="filters" role="search"><div className="wrap"><div className="row">
        <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--muted)' }} /><input className="field" style={{ paddingLeft: 30, width: 190 }} placeholder="Search name, seed…" aria-label="Search artworks" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="seg" role="group" aria-label="Collection">{['all', 'A', 'B', 'C'].map((c) => (<button key={c} className={col === c ? 'on' : ''} onClick={() => setSp(c === 'all' ? {} : { collection: c })}>{c === 'all' ? 'All' : c}</button>))}</div>
        <select className="field" aria-label="Flower species" value={species} onChange={(e) => setSpecies(e.target.value)}><option value="all">All species</option>{SPECIES_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select className="field" aria-label="Colour palette" value={palette} onChange={(e) => setPalette(e.target.value)}><option value="all">All palettes</option>{PALETTES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className="field" aria-label="Motion" value={motion} onChange={(e) => setMotion(e.target.value)}><option value="all">Static & animated</option><option value="static">Static</option><option value="animated">Animated</option></select>
        <select className="field" aria-label="Complexity" value={cx} onChange={(e) => setCx(e.target.value)}><option value="all">Any complexity</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
        <select className="field" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="curated">Curated order</option><option value="name">Name</option><option value="species">Species</option><option value="complexity">Complexity</option><option value="seed">Seed</option></select>
        <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{list.length} shown</span>
      </div></div></div>
      <main className="wrap">
        {list.length === 0 ? (<div className="empty"><div className="display">No flowers match.</div><p>Try loosening a filter.</p><button className="btn" onClick={clear}>Clear filters</button></div>) : (
          <div className="gallery">
            {list.map((a) => (
              <article className="art" key={a.id}>
                <div className="thumb"><ArtThumb params={artworkParams(a, quality)} animated={a.motion === 'animated'} /></div>
                <div className="cap">
                  <h3>{a.name}</h3>
                  <div className="meta"><span>{SPECIES[a.species].name}</span><span>{COLLECTIONS[a.collection].subtitle}</span><span>seed {a.seed}</span></div>
                  <div className="meta" style={{ marginTop: 8 }}><span className="chip gold">{a.motion}</span><span className="chip">{a.complexity}</span><span className="chip">{PALETTES.find((p) => p.id === a.palette)?.name}</span></div>
                  <p>{a.desc}</p>
                  <div className="acts"><button className="btn small" onClick={() => setOpen(a)}><Maximize2 size={13} /> Full screen</button><button className="btn small" onClick={() => studio(a)}>Open in Studio</button></div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={open.name}>
          <header><div><div className="display" style={{ fontSize: 30 }}>{open.name}</div><div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{SPECIES[open.species].latin} · seed {open.seed}</div></div><div style={{ display: 'flex', gap: 8 }}><button className="btn small" onClick={() => studio(open)}>Open in Studio</button><button className="btn small icon" aria-label="Close" onClick={() => setOpen(null)}><X size={16} /></button></div></header>
          <div style={{ minHeight: 0 }}><FlowerCanvas params={{ ...artworkParams(open, defaultQuality()), wind: 0.3, particleCount: open.motion === 'animated' ? 320 : 0 }} interactive /></div>
          <footer><span>Drag to orbit · scroll to zoom · double-click to reset</span><span className="mono">{open.desc}</span></footer>
        </div>
      )}
    </div>
  );
}
