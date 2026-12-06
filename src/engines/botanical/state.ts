import { lifecycleAt, manualState, stageMid } from './lifecycle';
import type { AnimState, Params } from './types';

export function resolveState(p: Params, override?: AnimState | null): AnimState {
  if (override) return override;
  if (p.stage > 0) return lifecycleAt(stageMid(p.stage));
  return manualState(p.growth, p.bloom);
}
