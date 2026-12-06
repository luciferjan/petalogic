import { GOLDEN_ANGLE, TAU, roseRadius } from '../engines/geometry/math';

export function PhyllotaxisDiagram({ n = 380, size = 300 }: { n?: number; size?: number }) {
  const c = size / 2, k = (size * 0.46) / Math.sqrt(n);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Phyllotaxis diagram with ${n} points at the golden angle`}>
      <circle cx={c} cy={c} r={size * 0.47} fill="none" stroke="#C5A76B" strokeOpacity=".25" strokeDasharray="2 5" />
      {Array.from({ length: n }, (_, i) => { const r = k * Math.sqrt(i), a = i * GOLDEN_ANGLE; return <circle key={i} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={0.8 + (i / n) * 2} fill={i % 21 === 0 ? '#C5A76B' : i % 13 === 0 ? '#75B99B' : '#E9E5D9'} opacity={0.35 + (i / n) * 0.65} />; })}
    </svg>
  );
}
export function RoseDiagram({ k = 5, size = 300 }: { k?: number; size?: number }) {
  const c = size / 2, pts: string[] = [];
  for (let i = 0; i <= 720; i++) { const t = (i / 720) * TAU * 2, r = roseRadius(k / 2, t) * size * 0.44; pts.push(`${(c + r * Math.cos(t)).toFixed(1)},${(c + r * Math.sin(t)).toFixed(1)}`); }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Rose curve r = cos(${k}θ/2)`}>
      <g stroke="#E9E5D9" strokeOpacity=".12"><line x1={c} y1="6" x2={c} y2={size - 6} /><line x1="6" y1={c} x2={size - 6} y2={c} /><circle cx={c} cy={c} r={size * 0.44} fill="none" /></g>
      <polyline points={pts.join(' ')} fill="none" stroke="#9C87B9" strokeWidth="1.1" />
    </svg>
  );
}
