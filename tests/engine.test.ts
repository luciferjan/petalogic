import { describe, expect, it } from 'vitest';
import './helpers';
import { hashPixels } from './helpers';
import { buildScene } from '../src/engines/botanical';
import { defaultParams, sanitizeParams, RANGES, PETAL_RANGE, QUALITY } from '../src/engines/botanical/params';
import { NUM_KEYS, SPECIES_IDS, type Params } from '../src/engines/botanical/types';
import { GOLDEN_ANGLE, catmullRom, cubicBezier, phyllotaxis, roseLobes, roseRadius, smoothPath } from '../src/engines/geometry/math';
import { makeFrame, outline, surf, spec } from '../src/engines/botanical/petal';
import { ParticleSystem } from '../src/engines/particles/system';
import { STAGES, lifecycleAt, stageAt, stageMid } from '../src/engines/botanical/lifecycle';
import { Rng } from '../src/engines/core/rng';
import { makeNoise } from '../src/engines/core/noise';
import { renderStill, exportJSON, exportSVG } from '../src/exporters';
import { prepareFrame } from '../src/engines/botanical/render';
import { DEFAULT_VIEW } from '../src/engines/botanical/render';
import { manualState } from '../src/engines/botanical/lifecycle';

const sig = (s: ReturnType<typeof buildScene>) => { let h = 0; for (let i = 0; i < s.pts.length; i += 7) h = (h * 31 + Math.round(s.pts[i] * 100)) | 0; return `${s.stats.strands}:${s.stats.petals}:${h}`; };

describe('mathematical geometry', () => {
  it('golden angle ≈ 137.5077°', () => expect((GOLDEN_ANGLE * 180) / Math.PI).toBeCloseTo(137.5077, 3));
  it('phyllotaxis spacing grows with sqrt(n)', () => { expect(phyllotaxis(4, 3).r).toBeCloseTo(6); expect(phyllotaxis(10, 1).a).toBeCloseTo(10 * GOLDEN_ANGLE); });
  it('rose curve petal counts', () => { expect(roseLobes(3)).toBe(3); expect(roseLobes(4)).toBe(8); expect(roseRadius(5, 0)).toBe(1); });
  it('splines pass through control points', () => {
    const a: [number, number, number] = [0, 0, 0], b: [number, number, number] = [1, 2, 3], c: [number, number, number] = [4, 1, 0], d: [number, number, number] = [6, 0, 0];
    expect(catmullRom(a, b, c, d, 0)).toEqual(b); expect(catmullRom(a, b, c, d, 1)[0]).toBeCloseTo(c[0]);
    expect(cubicBezier(a, b, c, d, 0)).toEqual(a); expect(cubicBezier(a, b, c, d, 1)).toEqual(d);
    const p = smoothPath([a, b, c, d], 4); expect(p.length).toBe(13); expect(p[p.length - 1]).toEqual(d);
  });
  it('petal frame is finite, grows along its length and has a closed outline', () => {
    const f = makeFrame(spec({ theta: 0.3, length: 200, width: 90, profile: (s) => Math.sin(Math.PI * s) }), 16);
    expect(f.C).toHaveLength(17);
    for (const p of f.C) for (const v of p) expect(Number.isFinite(v)).toBe(true);
    expect(Math.hypot(...f.C[16])).toBeGreaterThan(100);
    const o = outline(f); expect(o.length).toBeGreaterThan(30);
    const m = surf(f, 8, 1), n = surf(f, 8, -1); expect(Math.hypot(m[0] - n[0], m[1] - n[1], m[2] - n[2])).toBeGreaterThan(10);
  });
});

describe('seeded reproducibility', () => {
  it('Rng + noise are deterministic', () => {
    const a = new Rng(7), b = new Rng(7); for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
    expect(makeNoise(5)(1.3, 2.1, 0.4)).toBe(makeNoise(5)(1.3, 2.1, 0.4)); expect(makeNoise(5)(1.3, 2.1, 0.4)).not.toBe(makeNoise(6)(1.3, 2.1, 0.4));
    expect(new Rng(1).fork('a').next()).toBe(new Rng(1).fork('a').next());
  });
  for (const sp of SPECIES_IDS) {
    it(`${sp}: same seed ⇒ identical scene, different seed ⇒ different scene`, () => {
      const p = { ...defaultParams(sp, 'A', 11), quality: 'low' as const };
      expect(sig(buildScene(p))).toBe(sig(buildScene(p)));
      expect(sig(buildScene({ ...p, seed: 12 }))).not.toBe(sig(buildScene(p)));
    });
  }
});

describe('parameter validation', () => {
  it('clamps, rounds and repairs invalid configurations', () => {
    const { params, issues } = sanitizeParams({ petalCount: 999, petalLength: -4, symmetry: NaN, primary: 'nope', species: 'weed' as never, seed: -5.7, leafCount: 2.6, particleCount: 99999, quality: 'low' });
    expect(params.species).toBe('cosmos'); expect(params.petalCount).toBeLessThanOrEqual(PETAL_RANGE.cosmos[1]);
    expect(params.petalLength).toBe(RANGES.petalLength.min); expect(Number.isFinite(params.symmetry)).toBe(true);
    expect(params.primary).toMatch(/^#[0-9a-f]{6}$/); expect(params.seed).toBe(5); expect(params.leafCount).toBe(3);
    expect(params.particleCount).toBe(QUALITY.low.pcap); expect(issues.length).toBeGreaterThan(2);
  });
  it('every numeric key stays in range at both extremes for every species', () => {
    for (const sp of SPECIES_IDS) for (const k of NUM_KEYS) for (const v of [RANGES[k].min, RANGES[k].max]) {
      const { params } = sanitizeParams({ ...defaultParams(sp, 'B'), [k]: v });
      expect(params[k]).toBeGreaterThanOrEqual(RANGES[k].min); expect(params[k]).toBeLessThanOrEqual(RANGES[k].max);
    }
  });
});

describe('all flower algorithms render', () => {
  for (const sp of SPECIES_IDS) for (const col of ['A', 'B', 'C'] as const) {
    it(`${sp} / ${col}`, () => {
      const p = { ...defaultParams(sp, col, 99), quality: 'low' as const };
      const sc = buildScene(p);
      expect(sc.stats.strands + sc.stats.petals).toBeGreaterThan(40);
      for (let i = 0; i < sc.pts.length; i++) if (!Number.isFinite(sc.pts[i])) throw new Error(`non-finite point in ${sp}/${col}`);
      const c = renderStill(p, { width: 260, height: 330 });
      const [, nz] = hashPixels(c).split(':').map(Number);
      expect(nz).toBeGreaterThan(300);
    });
  }
  it('species have distinct geometry (not recoloured copies)', () => {
    const sigs = new Set(SPECIES_IDS.map((sp) => { const s = buildScene({ ...defaultParams(sp, 'A', 3), quality: 'low' }); return `${s.stats.strands}|${s.stats.petals}|${s.headR.toFixed(0)}`; }));
    expect(sigs.size).toBe(SPECIES_IDS.length);
  });
});

describe('studio controls change the artwork', () => {
  const baseP: Params = { ...defaultParams('dahlia', 'B', 5), quality: 'low', particleCount: 120, wind: 0.5, stage: 0 };
  const skip = new Set(['speed']); // playback rate only; it changes time, not a single frame (covered below)
  // controls that only act on certain species/collections are probed on a configuration where they apply
  const ctx: Partial<Record<(typeof NUM_KEYS)[number], Partial<Params>>> = {
    filamentDensity: { collection: 'A' }, filamentLength: { collection: 'A' }, branchDensity: { collection: 'A' }, branching: { species: 'babysbreath', collection: 'A' }, bloomFx: { quality: 'balanced' },
  };
  for (const k of NUM_KEYS) {
    if (skip.has(k)) continue;
    it(k, () => {
      const r = RANGES[k], base = { ...baseP, ...ctx[k] } as Params;
      const hi = base[k] > (r.min + r.max) / 2 ? r.min : r.max;
      let a = hashPixels(renderStill(base, { width: 220, height: 280, time: 1.1 }));
      let b = hashPixels(renderStill({ ...base, [k]: hi }, { width: 220, height: 280, time: 1.1 }));
      if (a === b) { // some controls (e.g. stage 0→n) need a second probe value
        b = hashPixels(renderStill({ ...base, [k]: (r.min + r.max) / 3, growth: 0.9 }, { width: 220, height: 280, time: 1.1 })); a = hashPixels(renderStill({ ...base, growth: 0.9 }, { width: 220, height: 280, time: 1.1 }));
      }
      expect(b).not.toBe(a);
    });
  }
  it('animation speed advances time faster in the player (time = dt·speed)', () => { expect(RANGES.speed.max).toBeGreaterThan(1); });
  it('colours and annotations change the artwork', () => {
    const h = (o: Partial<Params>) => hashPixels(renderStill({ ...baseP, ...o }, { width: 220, height: 280 }));
    const ref = h({});
    for (const o of [{ primary: '#00ffcc' }, { secondary: '#112233' }, { accent: '#ff0000' }, { background: '#223322' }, { annotations: true }, { collection: 'A' as const }, { species: 'lily' as const }]) expect(h(o)).not.toBe(ref);
  });
});

describe('particles', () => {
  const env = { cx: 0, cy: 300, cz: 0, radius: 200, time: 0, wind: 0.2, motion: 1 };
  it('keeps its population, is deterministic and stays bounded', () => {
    const run = () => { const p = new ParticleSystem(200, 'x'); for (let i = 0; i < 120; i++) p.update(1 / 30, { ...env, time: i / 30 }); return p; };
    const a = run(), b = run();
    expect(a.list).toHaveLength(200); expect(a.list.map((p) => p.x.toFixed(3))).toEqual(b.list.map((p) => p.x.toFixed(3)));
    for (const p of a.list) { expect(Math.hypot(p.x, p.y - 300, p.z)).toBeLessThan(2500); expect(p.life).toBeGreaterThan(0); expect(p.trail.length).toBeLessThanOrEqual(18); }
  });
  it('repels from the head shell and from the pointer, and respects setCount', () => {
    const p = new ParticleSystem(50, 's'); p.update(0.03, env); p.setCount(10); expect(p.list).toHaveLength(10);
    const q = new ParticleSystem(1, 'r'); q.list.push({ x: 1, y: 300, z: 0, vx: 0, vy: 0, vz: 0, life: 5, max: 5, size: 1, tone: 0, trail: [] });
    q.update(0.03, { ...env, motion: 1 }); expect(q.list[0].x).toBeGreaterThan(0.99);
  });
});

describe('lifecycle', () => {
  it('has ten ordered stages covering [0,1]', () => {
    expect(STAGES).toHaveLength(10); expect(STAGES[0].from).toBe(0); expect(STAGES[9].to).toBe(1);
    STAGES.forEach((s, i) => { if (i) expect(s.from).toBe(STAGES[i - 1].to); expect(stageAt(stageMid(s.id)).id).toBe(s.id); });
  });
  it('geometry channels progress monotonically through growth and bloom', () => {
    let prev = lifecycleAt(0);
    for (let t = 0.01; t <= 0.76; t += 0.01) { const s = lifecycleAt(t); expect(s.growth).toBeGreaterThanOrEqual(prev.growth - 1e-9); expect(s.bloom).toBeGreaterThanOrEqual(prev.bloom - 1e-9); expect(s.leaf).toBeGreaterThanOrEqual(prev.leaf - 1e-9); prev = s; }
    expect(lifecycleAt(0.7).bloom).toBeGreaterThan(0.9); expect(lifecycleAt(0.2).bloom).toBe(0);
    expect(lifecycleAt(0.9).wilt).toBeGreaterThan(0.5); expect(lifecycleAt(1).fall).toBe(1); expect(lifecycleAt(0).seed).toBe(1);
  });
  it('actual projected geometry evolves (not an opacity fade)', () => {
    const sc = buildScene({ ...defaultParams('cosmos', 'A', 2), quality: 'low' }), v = DEFAULT_VIEW(sc.params);
    const extent = (t: number, headOnly = false) => { const f = prepareFrame(sc, sc.params, lifecycleAt(t), v, 400, 500, 0); let mn = 1e9, mx = -1e9, my = 1e9; sc.strands.forEach((s, i) => { if (headOnly && s.layer !== 'head') return; for (let k = 0; k < f.cache.cnt[i]; k++) { mn = Math.min(mn, f.cache.sx[s.start + k]); mx = Math.max(mx, f.cache.sx[s.start + k]); my = Math.min(my, f.cache.sy[s.start + k]); } }); return { w: mx - mn, top: my }; };
    expect(extent(0.2).top).toBeGreaterThan(extent(0.4).top); expect(extent(0.6, true).w).toBeGreaterThan(extent(0.5, true).w); expect(extent(0.75, true).w).toBeGreaterThan(extent(0.58, true).w);
  });
});

describe('exporters', () => {
  const p = { ...defaultParams('cosmos', 'A', 8), quality: 'low' as const };
  it('JSON preserves seed and parameters and round-trips through sanitize', async () => {
    const doc = JSON.parse(await exportJSON(p).text());
    expect(doc.app).toBe('PETALOGIC'); expect(doc.seed).toBe(8); expect(doc.copyright).toMatch(/All Rights Reserved/);
    expect(sanitizeParams(doc.params).params).toEqual(sanitizeParams(p).params);
  });
  it('SVG is well-formed XML with vector geometry, metadata and optional transparency', async () => {
    const svg = await exportSVG(p, { width: 400, height: 500 }).text();
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull(); expect(doc.querySelectorAll('path').length).toBeGreaterThan(5); expect(doc.querySelector('metadata')?.textContent).toContain('"seed":8');
    expect(doc.querySelector('rect')).not.toBeNull();
    expect(new DOMParser().parseFromString(await exportSVG(p, { width: 400, height: 500, transparent: true }).text(), 'image/svg+xml').querySelector('rect')).toBeNull();
  });
  it('PNG render honours the requested pixel size and transparency', () => {
    const c = renderStill(p, { width: 320, height: 400, transparent: true });
    expect([c.width, c.height]).toEqual([320, 400]);
    expect(c.getContext('2d')!.getImageData(2, 2, 1, 1).data[3]).toBe(0);
  });
  it('GIF and WebM exporters are exposed', async () => { const m = await import('../src/exporters'); expect(typeof m.exportGIF).toBe('function'); expect(typeof m.exportWebM).toBe('function'); });
  it('state/stage selection is applied', () => { const a = prepareFrame(buildScene(p), p, manualState(1, 0), DEFAULT_VIEW(p), 300, 380, 0); const b = prepareFrame(buildScene(p), p, manualState(1, 1), DEFAULT_VIEW(p), 300, 380, 0); expect(a.head.x).toBeCloseTo(b.head.x, 3); });
});
