import type { Collection, Params, SpeciesId } from '../engines/botanical/types';

export interface PaletteDef { id: string; name: string; primary: string; secondary: string; accent: string; background: string }
export const PALETTES: PaletteDef[] = [
  { id: 'rose-quartz', name: 'Rose Quartz', primary: '#ff5f9e', secondary: '#ffe3ee', accent: '#ffc27a', background: '#050706' },
  { id: 'lavender-static', name: 'Lavender Static', primary: '#8d7bff', secondary: '#e7dbff', accent: '#e8e27a', background: '#050608' },
  { id: 'ember', name: 'Ember', primary: '#ff7a1a', secondary: '#ffd08a', accent: '#ff4d4d', background: '#060505' },
  { id: 'crimson-heart', name: 'Crimson Heart', primary: '#ff2d6f', secondary: '#ffffff', accent: '#ffb347', background: '#050405' },
  { id: 'bio-gold', name: 'Bioluminescent Gold', primary: '#e8b04a', secondary: '#f58e2e', accent: '#58ffb4', background: '#060c09' },
  { id: 'deep-cyan', name: 'Deep Cyan', primary: '#3bc9db', secondary: '#b8f3ff', accent: '#c5a76b', background: '#04090b' },
  { id: 'xray-ivory', name: 'X-Ray Ivory', primary: '#edebe4', secondary: '#a79bc4', accent: '#c5a76b', background: '#050605' },
  { id: 'violet-xray', name: 'Violet X-Ray', primary: '#cfc3f2', secondary: '#8e6fd8', accent: '#75b99b', background: '#06050a' },
  { id: 'peach-cloud', name: 'Peach Cloud', primary: '#ffb8a0', secondary: '#fff1e6', accent: '#ffaa55', background: '#070505' },
  { id: 'mint-orchid', name: 'Mint Orchid', primary: '#75b99b', secondary: '#e9e5d9', accent: '#9c87b9', background: '#050806' },
];

export const COLLECTIONS: Record<Collection, { id: Collection; name: string; subtitle: string; blurb: string }> = {
  A: { id: 'A', name: 'Organic Botanical', subtitle: 'Collection A', blurb: 'Thousands of hair-fine filaments and glowing terminal particles, drawn as soft pink and lavender botanical studies on deep black.' },
  B: { id: 'B', name: 'Bioluminescent Botany', subtitle: 'Collection B', blurb: 'Translucent golden petals threaded with emerald veins — an advanced botanical research visualisation lit from within.' },
  C: { id: 'C', name: 'X-Ray & Experimental', subtitle: 'Collection C', blurb: 'Monochrome line studies with visible internal structure, violet highlights and chromatic aberration.' },
};

/** Per-collection rendering defaults and suggested palettes. */
export const COLLECTION_STYLE: Record<Collection, { params: Partial<Params>; palettes: string[] }> = {
  A: { params: { glow: 0.5, bloomFx: 0.55, transparency: 0.1, filamentDensity: 0.65 }, palettes: ['rose-quartz', 'lavender-static', 'ember', 'crimson-heart', 'peach-cloud'] },
  B: { params: { glow: 0.55, bloomFx: 0.6, translucency: 0.55, veinComplexity: 0.65, annotations: true }, palettes: ['bio-gold', 'deep-cyan', 'mint-orchid', 'ember'] },
  C: { params: { glow: 0.25, bloomFx: 0.35, translucency: 0.8, veinComplexity: 0.7, contrast: 1.1 }, palettes: ['xray-ivory', 'violet-xray', 'mint-orchid'] },
};

export function applyPalette(p: Params, id: string): Params {
  const pal = PALETTES.find((x) => x.id === id);
  return pal ? { ...p, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, background: pal.background } : p;
}
export const paletteOf = (p: Pick<Params, 'primary' | 'secondary' | 'accent' | 'background'>) =>
  PALETTES.find((x) => x.primary === p.primary && x.secondary === p.secondary && x.accent === p.accent)?.id ?? 'custom';
export type { SpeciesId };
