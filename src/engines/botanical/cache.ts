import { buildScene } from './index';
import { sanitizeParams } from './params';
import type { Params, Scene } from './types';

/** Parameters that change geometry. Everything else (wind, bloom, light…) is applied at render time and never triggers a rebuild. */
export const GEOMETRY_KEYS: (keyof Params)[] = ['species', 'collection', 'seed', 'quality', 'petalCount', 'petalLength', 'petalWidth', 'curvature', 'symmetry', 'stemHeight', 'leafCount', 'branching', 'filamentDensity', 'filamentLength', 'branchDensity', 'veinComplexity', 'complexity', 'gradient', 'transparency', 'colorVariation', 'translucency', 'primary', 'secondary', 'accent'];
export const sceneKey = (p: Params) => GEOMETRY_KEYS.map((k) => p[k]).join('|');

const cache = new Map<string, Scene>();
export function getScene(input: Partial<Params>): Scene {
  const { params } = sanitizeParams(input);
  const key = sceneKey(params);
  let sc = cache.get(key);
  if (!sc) {
    sc = buildScene(params);
    cache.set(key, sc);
    if (cache.size > 24) cache.delete(cache.keys().next().value as string);
  }
  // render-time parameters are read from the live params, not the cached scene
  return sc.params === params ? sc : { ...sc, params };
}
