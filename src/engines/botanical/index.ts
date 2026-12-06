import { SPECIES } from '../../algorithms';
import { SceneBuilder } from './builder';
import { buildStem } from './stem';
import { sanitizeParams } from './params';
import type { Params, Scene } from './types';

/** Build the complete procedural scene for a configuration. Pure and deterministic: same params + seed ⇒ identical geometry. */
export function buildScene(input: Partial<Params> | Params): Scene {
  const { params } = sanitizeParams(input);
  const b = new SceneBuilder(params);
  buildStem(b);
  SPECIES[params.species].build(b);
  return b.build();
}
export * from './types';
export * from './params';
