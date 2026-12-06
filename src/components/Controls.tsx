import type { ReactNode } from 'react';
import { RANGES } from '../engines/botanical/params';
import type { NumKey, Params } from '../engines/botanical/types';
import { SPECIES } from '../algorithms';

export function Slider({ k, p, set, label, disabled }: { k: NumKey; p: Params; set: (patch: Partial<Params>) => void; label?: string; disabled?: boolean }) {
  const r = RANGES[k], v = p[k], pct = ((v - r.min) / (r.max - r.min)) * 100;
  const shown = r.step >= 1 ? String(Math.round(v)) : v.toFixed(2);
  const id = `ctl-${k}`;
  return (
    <div className="ctl" title={r.hint}>
      <label htmlFor={id}><span>{label ?? r.label}</span><span className="v">{shown}{k === 'viewTilt' || k === 'lightAngle' ? '°' : ''}</span></label>
      <input id={id} type="range" min={r.min} max={r.max} step={r.step} value={v} disabled={disabled} style={{ ['--p' as string]: `${pct}%` }} onChange={(e) => set({ [k]: Number(e.target.value) } as Partial<Params>)} />
    </div>
  );
}
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (<label className="colorf"><input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} /><span>{label}<br /><span className="mono">{value.toUpperCase()}</span></span></label>);
}
export function Group({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (<details className="group" open={open}><summary>{title}</summary><div className="body">{children}</div></details>);
}
export const countLabelOf = (p: Params) => SPECIES[p.species].countLabel;
