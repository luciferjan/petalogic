import { createCanvas } from 'canvas';
import { setCanvasFactory } from '../src/engines/botanical/render';
setCanvasFactory(((w: number, h: number) => createCanvas(w, h)) as never);
export function hashPixels(c: HTMLCanvasElement): string {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261, nonzero = 0;
  for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]; if (v > 40) nonzero++; h = Math.imul(h ^ v, 16777619); }
  return `${h >>> 0}:${nonzero}`;
}
