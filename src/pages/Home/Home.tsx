import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FlowerCanvas } from '../../components/FlowerCanvas';
import { ArtThumb } from '../../components/ArtThumb';
import { PhyllotaxisDiagram, RoseDiagram } from '../../components/Diagrams';
import { defaultParams } from '../../engines/botanical/params';
import { applyPalette, COLLECTIONS, COLLECTION_STYLE } from '../../presets';
import { ARTWORKS, artworkParams } from '../../presets/artworks';
import { defaultQuality } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';
import type { Collection } from '../../engines/botanical/types';

const FEATURED = ['a01', 'b01', 'c02', 'a02'];
const SHOW: Record<Collection, string> = { A: 'a02', B: 'b02', C: 'c05' };

export default function Home() {
  useTitle('Home');
  const nav = useNavigate();
  const hero = useMemo(() => applyPalette({ ...defaultParams('cosmos', 'A', 20260), ...COLLECTION_STYLE.A.params, complexity: 0.8, filamentDensity: 0.8, petalCount: 9, symmetry: 0.55, wind: 0.3, particleCount: 300, viewTilt: 42, stemHeight: 470, quality: defaultQuality() }, 'rose-quartz'), []);
  const go = (id: string) => nav('/studio', { state: { config: artworkParams(ARTWORKS.find((a) => a.id === id)!, defaultQuality()) } });
  return (
    <div className="page">
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-art"><FlowerCanvas params={hero} zoom={1.12} label="A live procedurally generated pink cosmos flower made of thousands of fine filaments" /></div>
          <div className="wrap" style={{ width: '100%' }}>
            <div className="hero-copy">
              <div className="eyebrow">Computational botany · Generative art</div>
              <h1 id="hero-title" className="display">Where mathematics <em>meets nature.</em></h1>
              <p className="lede">Discover the beauty of computational botany. Create, explore and animate extraordinary botanical structures through generative art.</p>
              <div className="hero-cta">
                <Link to="/explore" className="btn primary">Explore the Gallery <ArrowRight size={15} /></Link>
                <Link to="/studio" className="btn">Enter the Creative Studio</Link>
                <button className="btn" onClick={() => document.getElementById('process')?.scrollIntoView({ behavior: 'smooth' })}>Discover the Process</button>
              </div>
            </div>
          </div>
          <div className="hero-meta mono">LIVE · COSMOS BIPINNATUS<br />SEED 0x{hero.seed.toString(16).toUpperCase()} · φ = 137.508°</div>
        </section>

        <section className="section" aria-labelledby="feat">
          <div className="wrap">
            <div className="section-head"><div className="eyebrow">Featured experiments</div><h2 id="feat" className="display">Four flowers, <em>zero photographs.</em></h2><p className="lede">Each piece below is drawn by code the moment you see it. Hover to set it in motion, or open it in the Studio and take it apart.</p></div>
            <div className="grid c4">
              {FEATURED.map((id) => { const a = ARTWORKS.find((x) => x.id === id)!; return (
                <article className="art" key={id}>
                  <div className="thumb"><ArtThumb params={artworkParams(a, defaultQuality() === 'high' ? 'balanced' : defaultQuality())} animated={a.motion === 'animated'} /></div>
                  <div className="cap"><h3>{a.name}</h3><div className="meta"><span>{a.species}</span><span>{COLLECTIONS[a.collection].subtitle}</span><span>seed {a.seed}</span></div><div className="acts"><button className="btn small" onClick={() => go(id)}>Open in Studio</button></div></div>
                </article>); })}
            </div>
            <div style={{ marginTop: 34 }}><Link to="/explore" className="link-arrow">View the full gallery <ArrowRight size={14} /></Link></div>
          </div>
        </section>

        <section className="section" aria-labelledby="sci">
          <div className="wrap">
            <div className="section-head"><div className="eyebrow">The science behind the beauty</div><h2 id="sci" className="display">A flower is <em>an algorithm</em> that grew up.</h2><p className="lede">Nature builds with a few repeating rules. PETALOGIC borrows the same rules — angles, curves, noise and swarms — and lets them run in your browser.</p></div>
            <div className="grid c2" style={{ alignItems: 'center', marginBottom: 22 }}>
              <div className="card" style={{ display: 'grid', placeItems: 'center' }}><PhyllotaxisDiagram /><div className="formula">θ<sub>n</sub> = n · 137.508° &nbsp; r<sub>n</sub> = c√n</div></div>
              <div className="card" style={{ display: 'grid', placeItems: 'center' }}><RoseDiagram k={5} /><div className="formula">r = cos(kθ) &nbsp; k ∈ ℚ</div></div>
            </div>
            <div className="grid c4">
              {[
                ['01', 'Phyllotaxis', 'Seeds, florets and petals follow the golden angle, the most irrational way to turn — so nothing ever overlaps.', 'Vogel spiral · Fibonacci'],
                ['02', 'Parametric petals', 'Every petal is a centre-line curve with a width profile, cup, ruffle and twist, lofted into 3D.', 'C(s), w(s), u ∈ [−1, 1]'],
                ['03', 'Seeded noise', 'Perlin noise bends stems and filaments. A seed reproduces the exact same flower, forever.', 'mulberry32 · Perlin 3D'],
                ['04', 'Particle systems', 'Spores drift on noise fields, cluster, repel and fade over a lifespan, leaving trails of light.', 'attraction · repulsion · trails'],
              ].map(([n, t, d, f]) => (<div className="card" key={n}><span className="num">{n}</span><h3>{t}</h3><p style={{ fontSize: 14 }}>{d}</p><span className="formula">{f}</span></div>))}
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="col">
          <div className="wrap">
            <div className="section-head"><div className="eyebrow">Collections</div><h2 id="col" className="display">Three ways <em>of seeing.</em></h2></div>
            <div className="grid c3">
              {(['A', 'B', 'C'] as Collection[]).map((c) => { const a = ARTWORKS.find((x) => x.id === SHOW[c])!; return (
                <article key={c} className="art"><div className="thumb"><ArtThumb params={artworkParams(a, defaultQuality() === 'high' ? 'balanced' : defaultQuality())} animated={a.motion === 'animated'} /></div>
                  <div className="cap"><div className="eyebrow">{COLLECTIONS[c].subtitle}</div><h3 style={{ marginTop: 6 }}>{COLLECTIONS[c].name}</h3><p>{COLLECTIONS[c].blurb}</p><div className="acts"><Link className="btn small" to={`/explore?collection=${c}`}>View collection</Link></div></div></article>); })}
            </div>
          </div>
        </section>

        <section className="section" id="process" aria-labelledby="proc">
          <div className="wrap">
            <div className="section-head"><div className="eyebrow">Creative process</div><h2 id="proc" className="display">From equation <em>to bloom.</em></h2></div>
            <div className="process">
              {[['01', 'Mathematics', 'Angles, curves and ratios define the rules.'], ['02', 'Algorithms', 'Seeded procedures turn rules into structure.'], ['03', 'Geometry', 'Petals, stems and veins are lofted into 3D.'], ['04', 'Particles', 'Filaments, spores and light add life.'], ['05', 'Generative art', 'Rendered, lit and exported as original work.']].map(([n, t, d]) => (
                <div key={n}><span className="n">{n}</span><h4>{t}</h4><p>{d}</p></div>))}
            </div>
            <div className="hero-cta" style={{ marginTop: 40 }}><Link to="/studio" className="btn primary">Start creating <ArrowRight size={15} /></Link><Link to="/lifecycle" className="btn">Watch a flower grow</Link></div>
          </div>
        </section>
      </main>
    </div>
  );
}
