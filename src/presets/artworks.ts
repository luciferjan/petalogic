import { defaultParams } from '../engines/botanical/params';
import { COLLECTION_STYLE, applyPalette } from './index';
import type { Collection, Params, Quality, SpeciesId } from '../engines/botanical/types';

export interface Artwork {
  id: string; name: string; species: SpeciesId; collection: Collection; palette: string; seed: number; motion: 'static' | 'animated';
  complexity: 'low' | 'medium' | 'high'; desc: string; over?: Partial<Params>;
}
const C = { low: 0.3, medium: 0.58, high: 0.85 };

export const ARTWORKS: Artwork[] = [
  { id: 'a01', name: 'Aurora Cosmos', species: 'cosmos', collection: 'A', palette: 'lavender-static', seed: 1187, motion: 'animated', complexity: 'high', desc: 'Violet filaments fan from a golden-angle disc, each strand ending in a point of light.' },
  { id: 'a02', name: 'Blush Meridian', species: 'dahlia', collection: 'A', palette: 'rose-quartz', seed: 3094, motion: 'animated', complexity: 'high', desc: 'Twelve rings of quilled petals rendered as soft pink filament bundles.' },
  { id: 'a03', name: 'Static Bloom', species: 'abstract', collection: 'A', palette: 'crimson-heart', seed: 77, motion: 'animated', complexity: 'high', desc: 'A rose-curve silhouette woven from golden-angle wires and wireframe cubes.', over: { petalCount: 4 } },
  { id: 'a04', name: 'Veil of Gypsophila', species: 'babysbreath', collection: 'A', palette: 'peach-cloud', seed: 2210, motion: 'static', complexity: 'medium', desc: 'A recursive cloud of hair-fine branches ending in glowing nodes.' },
  { id: 'a05', name: 'Ember Cherry', species: 'cherry', collection: 'A', palette: 'ember', seed: 508, motion: 'animated', complexity: 'medium', desc: 'Notched blossoms on curved pedicels, burning orange to blush.' },
  { id: 'a06', name: 'Orchard Ghost', species: 'rose', collection: 'A', palette: 'peach-cloud', seed: 9001, motion: 'static', complexity: 'medium', desc: 'A spiral of cupped petals dissolved into pale filaments.' },
  { id: 'b01', name: 'Aurelian Lily', species: 'lily', collection: 'B', palette: 'bio-gold', seed: 612, motion: 'animated', complexity: 'medium', desc: 'Recurved golden tepals lit from within, with emerald veins and a speckled throat.' },
  { id: 'b02', name: 'Lumen Rose', species: 'rose', collection: 'B', palette: 'bio-gold', seed: 4321, motion: 'animated', complexity: 'high', desc: 'Translucent petals overlapping in a tight phyllotactic spiral.' },
  { id: 'b03', name: 'Cyan Hydrangea', species: 'hydrangea', collection: 'B', palette: 'deep-cyan', seed: 880, motion: 'static', complexity: 'high', desc: 'Hundreds of cyan florets distributed on a spherical cap by the golden angle.' },
  { id: 'b04', name: 'Marsh Orchid', species: 'orchid', collection: 'B', palette: 'mint-orchid', seed: 144, motion: 'animated', complexity: 'medium', desc: 'An arching raceme of asymmetric blooms with three-lobed lips.' },
  { id: 'b05', name: 'Solar Poppy', species: 'poppy', collection: 'B', palette: 'ember', seed: 2718, motion: 'animated', complexity: 'medium', desc: 'Tissue-thin crinkled petals around a velvet-dark heart.' },
  { id: 'b06', name: 'Emerald Cosmos', species: 'cosmos', collection: 'B', palette: 'bio-gold', seed: 31415, motion: 'static', complexity: 'low', desc: 'A minimal translucent cosmos annotated like a research plate.' },
  { id: 'c01', name: 'Study in Ivory I', species: 'lily', collection: 'C', palette: 'xray-ivory', seed: 1618, motion: 'static', complexity: 'medium', desc: 'A monochrome X-ray of a lily, internal veins fully visible.' },
  { id: 'c02', name: 'Violet Radiograph', species: 'dahlia', collection: 'C', palette: 'violet-xray', seed: 5050, motion: 'animated', complexity: 'high', desc: 'Concentric quills in violet line, split by chromatic aberration.' },
  { id: 'c03', name: 'Hydra Negative', species: 'hydrangea', collection: 'C', palette: 'xray-ivory', seed: 612, motion: 'static', complexity: 'high', desc: 'A dome of translucent florets, drawn only in light.' },
  { id: 'c04', name: 'Orchid Spectrum', species: 'orchid', collection: 'C', palette: 'violet-xray', seed: 99, motion: 'animated', complexity: 'medium', desc: 'Experimental editorial plate of an arching orchid.' },
  { id: 'c05', name: 'Rose Anatomy', species: 'rose', collection: 'C', palette: 'xray-ivory', seed: 2024, motion: 'static', complexity: 'medium', desc: 'Every layer of the spiral revealed as translucent contour.' },
  { id: 'c06', name: 'Poppy Skeleton', species: 'poppy', collection: 'C', palette: 'violet-xray', seed: 404, motion: 'static', complexity: 'low', desc: 'Four crinkled petals reduced to line and light.' },
  { id: 'a07', name: 'Rose Quartz Cherry', species: 'cherry', collection: 'A', palette: 'rose-quartz', seed: 3141, motion: 'animated', complexity: 'high', desc: 'A cluster of blossoms, each stamen tipped with a pearl of light.' },
  { id: 'a08', name: 'Lavender Hydrangea', species: 'hydrangea', collection: 'A', palette: 'lavender-static', seed: 1414, motion: 'static', complexity: 'high', desc: 'Florets rendered as tiny filament tufts on a perfect dome.' },
  { id: 'b07', name: 'Nocturne Dahlia', species: 'dahlia', collection: 'B', palette: 'bio-gold', seed: 8080, motion: 'animated', complexity: 'high', desc: 'Layered quills glowing amber against deep forest.' },
  { id: 'b08', name: 'Mint Gypsophila', species: 'babysbreath', collection: 'B', palette: 'mint-orchid', seed: 1999, motion: 'static', complexity: 'medium', desc: 'Branching skeleton with miniature translucent florets.' },
  { id: 'c07', name: 'Fibonacci Wire', species: 'abstract', collection: 'C', palette: 'xray-ivory', seed: 233, motion: 'animated', complexity: 'high', desc: 'A purely mathematical flower: rose curve, phyllotaxis, Lissajous rings.', over: { petalCount: 7 } },
  { id: 'a09', name: 'Lily of Static', species: 'lily', collection: 'A', palette: 'rose-quartz', seed: 6174, motion: 'animated', complexity: 'medium', desc: 'Six recurved tepals made of drifting pink filaments.' },
];

export function artworkParams(a: Artwork, quality: Quality = 'balanced'): Params {
  let p = defaultParams(a.species, a.collection, a.seed);
  p = { ...p, ...COLLECTION_STYLE[a.collection].params, ...a.over, quality };
  p = applyPalette(p, a.palette);
  const c = C[a.complexity];
  p.complexity = c; p.filamentDensity = 0.35 + 0.5 * c;
  if (a.motion === 'static') { p.wind = 0; p.particleCount = 0; } else { p.wind = 0.35; p.particleCount = 220; }
  return p;
}
