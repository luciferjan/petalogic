import { GOLDEN_ANGLE } from '../engines/geometry/math';

/** PETALOGIC mark: a "P" stem whose bowl is a phyllotaxis spiral of points joined by fine filaments. */
export function LogoMark({ size = 34 }: { size?: number }) {
  const pts = Array.from({ length: 21 }, (_, i) => { const r = 3.3 * Math.sqrt(i + 1), a = i * GOLDEN_ANGLE; return [22 + r * Math.cos(a), 20 + r * Math.sin(a)] as const; });
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" role="img" aria-label="PETALOGIC mark">
      <path d="M9 41V8" stroke="#C5A76B" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M9 9c10-4 22-1 25 8s-6 15-16 14" stroke="#E9E5D9" strokeWidth="1" fill="none" opacity=".55" strokeLinecap="round" />
      {pts.map(([x, y], i) => (i + 8 < pts.length ? <line key={`l${i}`} x1={x} y1={y} x2={pts[i + 8][0]} y2={pts[i + 8][1]} stroke="#75B99B" strokeWidth=".45" opacity=".55" /> : null))}
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.6 + (i / pts.length) * 1.05} fill={i % 5 === 0 ? '#C5A76B' : '#E9E5D9'} opacity={0.5 + (i / pts.length) * 0.5} />)}
    </svg>
  );
}
export function Wordmark() {
  return (<span className="brand"><LogoMark /><span className="word">PETALOGIC</span></span>);
}
