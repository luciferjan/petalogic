import { GOLDEN_ANGLE, TAU, roseRadius } from '../../engines/geometry/math';

export type Format = 'portrait' | 'square' | 'landscape';
export const FORMATS: Record<Format, [number, number]> = { portrait: [1200, 1800], square: [1400, 1400], landscape: [1800, 1200] };
export type FontKey = 'display' | 'ui' | 'mono';
export const FONT_CSS: Record<FontKey, string> = { display: '"Cormorant Garamond", Georgia, serif', ui: 'Manrope, system-ui, sans-serif', mono: '"IBM Plex Mono", ui-monospace, monospace' };

export interface PosterCfg {
  format: Format; bg: string; bgStyle: 'solid' | 'gradient' | 'grid'; ink: string; accent: string;
  fx: number; fy: number; fscale: number; title: string; subtitle: string; caption: string; font: FontKey; titleSize: number; align: 'left' | 'center';
  textPos: 'top' | 'bottom'; labels: boolean; measure: boolean; diagram: 'none' | 'phyllotaxis' | 'rose' | 'palette'; grid: 'none' | 'columns' | 'crosshair' | 'baseline'; frame: boolean;
}
export const POSTER_PRESETS: { name: string; cfg: Partial<PosterCfg>; flowerBg: string }[] = [
  { name: 'Botanical Research Plate', flowerBg: '#0b120e', cfg: { format: 'portrait', bg: '#0b120e', bgStyle: 'grid', ink: '#e9e5d9', accent: '#c5a76b', title: 'Plate I', subtitle: 'Computational specimen', caption: 'Generated procedurally · phyllotaxis · seeded noise', font: 'display', titleSize: 150, align: 'left', textPos: 'top', labels: true, measure: true, diagram: 'phyllotaxis', grid: 'none', frame: true, fx: 0.52, fy: 0.58, fscale: 1 } },
  { name: 'X-Ray Study', flowerBg: '#e9e5d9', cfg: { format: 'portrait', bg: '#e9e5d9', bgStyle: 'solid', ink: '#101b15', accent: '#6b5aa3', title: 'X-RAY', subtitle: 'Internal structure, revealed', caption: 'Study 04 / translucent line / violet shift', font: 'mono', titleSize: 130, align: 'left', textPos: 'bottom', labels: true, measure: true, diagram: 'rose', grid: 'crosshair', frame: false, fx: 0.5, fy: 0.42, fscale: 1.05 } },
  { name: 'Editorial Cover', flowerBg: '#101b15', cfg: { format: 'portrait', bg: '#101b15', bgStyle: 'gradient', ink: '#e9e5d9', accent: '#9c87b9', title: 'Where Mathematics Meets Nature', subtitle: 'Issue 01 — Digital botany', caption: 'PETALOGIC', font: 'display', titleSize: 118, align: 'center', textPos: 'top', labels: false, measure: false, diagram: 'none', grid: 'none', frame: true, fx: 0.5, fy: 0.64, fscale: 1.25 } },
  { name: 'Specimen Label', flowerBg: '#16251d', cfg: { format: 'square', bg: '#16251d', bgStyle: 'solid', ink: '#e9e5d9', accent: '#75b99b', title: 'Specimen', subtitle: 'Genus unknown, grown from a seed', caption: 'Accession no. — see seed', font: 'ui', titleSize: 96, align: 'left', textPos: 'bottom', labels: true, measure: false, diagram: 'palette', grid: 'columns', frame: true, fx: 0.5, fy: 0.42, fscale: 0.95 } },
  { name: 'Minimal Landscape', flowerBg: '#050706', cfg: { format: 'landscape', bg: '#050706', bgStyle: 'solid', ink: '#e9e5d9', accent: '#c5a76b', title: 'Bloom', subtitle: 'A study in filaments', caption: 'Seed in the corner. Nothing else.', font: 'display', titleSize: 190, align: 'left', textPos: 'bottom', labels: false, measure: false, diagram: 'none', grid: 'baseline', frame: false, fx: 0.7, fy: 0.5, fscale: 1.1 } },
];
export const DEFAULT_POSTER: PosterCfg = { ...(POSTER_PRESETS[0].cfg as PosterCfg) };

export interface FlowerBitmap { canvas: HTMLCanvasElement | null; head: { x: number; y: number; r: number }; w: number; h: number }
export interface PosterMeta { latin: string; petals: number; seed: number; stemH: number; palette: string[]; species: string }

/** Draws the full poster at logical resolution `[W,H]*k`. All layout is expressed in logical units so previews and exports match. */
export function drawPoster(ctx: CanvasRenderingContext2D, k: number, cfg: PosterCfg, fl: FlowerBitmap, meta: PosterMeta) {
  const [W, H] = FORMATS[cfg.format];
  ctx.save(); ctx.scale(k, k);
  ctx.fillStyle = cfg.bg; ctx.fillRect(0, 0, W, H);
  if (cfg.bgStyle === 'gradient') { const g = ctx.createRadialGradient(W * cfg.fx, H * cfg.fy, 0, W * cfg.fx, H * cfg.fy, Math.max(W, H) * 0.8); g.addColorStop(0, 'rgba(255,255,255,0.09)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (cfg.bgStyle === 'grid') { ctx.strokeStyle = cfg.ink + '14'; ctx.lineWidth = 1; for (let x = 0; x <= W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y <= H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } }
  const M = 70;
  // grid systems
  ctx.strokeStyle = cfg.accent + '55'; ctx.lineWidth = 1; ctx.fillStyle = cfg.accent;
  if (cfg.grid === 'columns') { for (let i = 0; i <= 12; i++) { const x = M + ((W - 2 * M) / 12) * i; ctx.beginPath(); ctx.moveTo(x, M); ctx.lineTo(x, H - M); ctx.stroke(); } }
  if (cfg.grid === 'baseline') { for (let y = M; y < H - M; y += 30) { ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1; } }
  if (cfg.grid === 'crosshair') { for (const [x, y] of [[M, M], [W - M, M], [M, H - M], [W - M, H - M], [W / 2, H / 2]]) { ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x + 16, y); ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 16); ctx.stroke(); } }
  // flower
  let fx = W * cfg.fx, fy = H * cfg.fy, fw = 0, fh = 0, headX = fx, headY = fy, headR = 0;
  if (fl.canvas) {
    fw = Math.min(W, H * 0.8) * 1.1 * cfg.fscale; fh = fw * (fl.h / fl.w);
    const x0 = fx - fw / 2, y0 = fy - fh / 2;
    ctx.drawImage(fl.canvas, x0, y0, fw, fh);
    headX = x0 + (fl.head.x / fl.w) * fw; headY = y0 + (fl.head.y / fl.h) * fh; headR = (fl.head.r / fl.w) * fw;
  }
  ctx.font = `500 15px ${FONT_CSS.mono}`; ctx.textBaseline = 'alphabetic';
  // technical annotation
  if (cfg.measure && fl.canvas) {
    ctx.strokeStyle = cfg.accent; ctx.fillStyle = cfg.accent; ctx.lineWidth = 1.2; ctx.setLineDash([]);
    const x = headX + headR * 1.25, top = headY - headR, bot = headY + headR;
    const tick = (px: number, py: number, vert: boolean) => { ctx.beginPath(); if (vert) { ctx.moveTo(px - 8, py); ctx.lineTo(px + 8, py); } else { ctx.moveTo(px, py - 8); ctx.lineTo(px, py + 8); } ctx.stroke(); };
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke(); tick(x, top, true); tick(x, bot, true);
    ctx.save(); ctx.translate(x + 22, headY); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(`Ø ${(meta.stemH * 0.9).toFixed(0)} u`, 0, 0); ctx.restore();
    const y = headY + headR * 1.3; ctx.beginPath(); ctx.moveTo(headX - headR, y); ctx.lineTo(headX + headR, y); ctx.stroke(); tick(headX - headR, y, false); tick(headX + headR, y, false);
    ctx.textAlign = 'center'; ctx.fillText(`${(headR * 2).toFixed(0)} px`, headX, y + 26);
  }
  if (cfg.labels && fl.canvas) {
    ctx.strokeStyle = cfg.ink + 'aa'; ctx.fillStyle = cfg.ink; ctx.lineWidth = 1; ctx.textAlign = 'left';
    const items: [number, number, string, string][] = [[-0.7, -0.75, 'Fig. 1', meta.latin], [0.8, -0.35, 'n', `${meta.petals} petals/units`], [-0.85, 0.45, 'seed', `0x${meta.seed.toString(16).toUpperCase()}`], [0.7, 0.8, 'φ', '137.508° golden angle']];
    items.forEach(([dx, dy, a, b], i) => {
      const px = headX + dx * headR, py = headY + dy * headR, ex = dx < 0 ? M + 6 : W - M - 6, ey = py;
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (dx < 0 ? -1 : 1) * 36, ey - 16); ctx.lineTo(ex, ey - 16); ctx.stroke();
      ctx.textAlign = dx < 0 ? 'left' : 'right'; ctx.fillStyle = cfg.accent; ctx.fillText(a.toUpperCase(), ex, ey - 24); ctx.fillStyle = cfg.ink; ctx.fillText(b, ex, ey + 2 + (i % 2) * 0);
    });
  }
  // diagram
  const ds = 190, dx0 = W - M - ds, dy0 = cfg.textPos === 'top' ? H - M - ds - 20 : M + 10;
  if (cfg.diagram !== 'none') {
    ctx.save(); ctx.translate(dx0, dy0); ctx.strokeStyle = cfg.ink + '33'; ctx.strokeRect(0, 0, ds, ds); ctx.fillStyle = cfg.ink; ctx.strokeStyle = cfg.ink;
    if (cfg.diagram === 'phyllotaxis') { for (let i = 0; i < 260; i++) { const r = 5.4 * Math.sqrt(i), a = i * GOLDEN_ANGLE; ctx.globalAlpha = 0.3 + i / 380; ctx.beginPath(); ctx.arc(ds / 2 + r * Math.cos(a), ds / 2 + r * Math.sin(a), 1.2 + i / 130, 0, TAU); ctx.fill(); } }
    if (cfg.diagram === 'rose') { ctx.lineWidth = 1.3; ctx.strokeStyle = cfg.accent; ctx.beginPath(); for (let i = 0; i <= 720; i++) { const t = (i / 720) * TAU * 2, r = roseRadius(5 / 2, t) * ds * 0.42; ctx.lineTo(ds / 2 + r * Math.cos(t), ds / 2 + r * Math.sin(t)); } ctx.stroke(); }
    if (cfg.diagram === 'palette') { meta.palette.slice(0, 4).forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(10, 10 + i * 42, 40, 32); ctx.globalAlpha = 1; ctx.fillStyle = cfg.ink; ctx.font = `500 13px ${FONT_CSS.mono}`; ctx.textAlign = 'left'; ctx.fillText(c.toUpperCase(), 62, 32 + i * 42); }); }
    ctx.globalAlpha = 1; ctx.restore();
  }
  // type
  ctx.globalAlpha = 1; ctx.fillStyle = cfg.ink; ctx.textAlign = cfg.align;
  const tx = cfg.align === 'left' ? M : W / 2, maxW = W - 2 * M - (cfg.diagram !== 'none' && cfg.textPos === 'top' ? 0 : 0);
  const fontT = `${cfg.font === 'display' ? 500 : 600} ${cfg.titleSize}px ${FONT_CSS[cfg.font]}`;
  ctx.font = fontT;
  const lines = wrap(ctx, cfg.title, maxW), lh = cfg.titleSize * 0.98, blockH = lines.length * lh + 90;
  let ty = cfg.textPos === 'top' ? M + cfg.titleSize * 0.82 : H - M - blockH + cfg.titleSize * 0.82;
  ctx.fillStyle = cfg.accent; ctx.font = `500 16px ${FONT_CSS.mono}`; ctx.fillText(cfg.caption.toUpperCase(), tx, ty - cfg.titleSize * 0.82 - 14 + (cfg.textPos === 'top' ? 0 : 0) - 0);
  ctx.fillStyle = cfg.ink; ctx.font = fontT;
  for (const l of lines) { ctx.fillText(l, tx, ty); ty += lh; }
  ctx.font = `italic 400 34px ${FONT_CSS.display}`; ctx.fillStyle = cfg.ink + 'cc'; ctx.fillText(cfg.subtitle, tx, ty + 4);
  if (cfg.frame) { ctx.strokeStyle = cfg.ink + '55'; ctx.lineWidth = 1.5; ctx.strokeRect(30, 30, W - 60, H - 60); }
  ctx.font = `400 12px ${FONT_CSS.mono}`; ctx.fillStyle = cfg.ink + '88'; ctx.textAlign = 'right';
  ctx.fillText(`PETALOGIC · seed ${meta.seed}`, W - 44, H - 40);
  ctx.restore();
}
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
