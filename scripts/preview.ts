// Renders PNG previews of every species/collection in Node (uses node-canvas). Usage: npx tsx scripts/preview.ts [out-dir]
import { createCanvas } from 'canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildScene } from '../src/engines/botanical';
import { defaultParams } from '../src/engines/botanical/params';
import { DEFAULT_VIEW, renderScene, setCanvasFactory } from '../src/engines/botanical/render';
import { manualState } from '../src/engines/botanical/lifecycle';
import { PALETTES, COLLECTION_STYLE } from '../src/presets';
import { SPECIES_IDS, type Collection, type SpeciesId } from '../src/engines/botanical/types';

setCanvasFactory(((w: number, h: number) => createCanvas(w, h)) as never);
const out = process.argv[2] ?? 'previews';
mkdirSync(out, { recursive: true });
const only = process.argv[3]?.split(',');
const cols: Collection[] = (process.argv[4]?.split(',') as Collection[]) ?? ['A', 'B', 'C'];
for (const sp of SPECIES_IDS as readonly SpeciesId[]) {
  if (only && !only.includes(sp)) continue;
  for (const col of cols) {
    const base = defaultParams(sp, col, 4242);
    const style = COLLECTION_STYLE[col];
    const pal = PALETTES.find((p) => p.id === style.palettes[(sp.length) % style.palettes.length])!;
    const p = { ...base, ...style.params, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, background: pal.background, quality: 'high' as const };
    const t0 = Date.now();
    const scene = buildScene(p);
    const t1 = Date.now();
    const W = 900, H = 1200, c = createCanvas(W, H), ctx = c.getContext('2d');
    renderScene(ctx as never, W, H, scene, scene.params, manualState(1, 1), DEFAULT_VIEW(scene.params), { time: 1.2 });
    const t2 = Date.now();
    writeFileSync(`${out}/${sp}-${col}.png`, c.toBuffer('image/png'));
    console.log(sp, col, `strands=${scene.stats.strands} petals=${scene.stats.petals} pts=${scene.stats.points} build=${t1 - t0}ms render=${t2 - t1}ms`);
  }
}
