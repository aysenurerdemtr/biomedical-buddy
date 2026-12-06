import React, { useMemo } from 'react';
import { PROVENANCE } from '../analysis/modalities';

export function ProvenanceBadge({ id, small = false }) {
  const p = PROVENANCE[id];
  if (!p) return null;
  return <span className={`bbp-prov bbp-prov-${p.tone} ${small ? 'small' : ''}`} title={p.text}>{p.label}</span>;
}

export function Attribution({ compact = false }) {
  return <footer className={`bbp-attribution ${compact ? 'compact' : ''}`}>
    <span>3D engine: <a href="https://github.com/aysenurerdemtr/healthbuddy-3d" target="_blank" rel="noreferrer">Human Atlas</a> viewer, MIT License, © 2026 ashemag (Ashe Magalhaes), adapted for Biomedical Buddy.</span>
    <span>Anatomy data: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">BodyParts3D 4.0</a>, © The Database Center for Life Science, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Adult male reference anatomy.</span>
    <span>Educational and research use. Not a medical device and not for diagnosis.</span>
  </footer>;
}

export function MetricGrid({ metrics }) {
  return <div className="bbp-metrics">{metrics.map((m) => <div className="bbp-metric" key={m.id} title={m.note || undefined}>
    <span className="bbp-metric-label">{m.label}</span>
    <b>{m.value === null || m.value === undefined ? 'n/a' : m.value.toLocaleString(undefined, { maximumFractionDigits: 4 })}<small>{m.unit}</small></b>
    {m.note && <span className="bbp-metric-note">{m.note}</span>}
  </div>)}</div>;
}

// Lightweight SVG line plot (thousands of points without a charting dependency).
// series: [{ data: [{t, v}], color, label, width }]; events: [{t, label}]
export function SignalPlot({ series, events = [], height = 180, xLabel = 's', yLabel = '', xRange, threshold, log = false, ariaLabel }) {
  const W = 1000, H = height, P = { l: 52, r: 10, t: 10, b: 24 };
  const { x0, x1, y0, y1 } = useMemo(() => {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const s of series) for (const p of s.data) { if (p.t < a) a = p.t; if (p.t > b) b = p.t; const v = log ? Math.log10(Math.max(p.v, 1e-12)) : p.v; if (v < c) c = v; if (v > d) d = v; }
    if (xRange) [a, b] = xRange;
    if (!(d > c)) { c -= 1; d += 1; }
    const pad = (d - c) * 0.08;
    return { x0: a, x1: b > a ? b : a + 1, y0: c - pad, y1: d + pad };
  }, [series, xRange, log]);
  const sx = (t) => P.l + ((t - x0) / (x1 - x0)) * (W - P.l - P.r);
  const sy = (v) => P.t + (1 - ((log ? Math.log10(Math.max(v, 1e-12)) : v) - y0) / (y1 - y0)) * (H - P.t - P.b);
  const ticks = (lo, hi, n) => { const step = niceStep((hi - lo) / n); const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toPrecision(6))); return out; };
  const xt = ticks(x0, x1, 8), yt = ticks(y0, y1, 4);
  return <svg className="bbp-plot" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={ariaLabel || yLabel}>
    {yt.map((v) => <g key={`y${v}`}><line x1={P.l} x2={W - P.r} y1={P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b)} y2={P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b)} className="grid" /><text x={P.l - 6} y={P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b) + 3} textAnchor="end">{log ? `1e${v}` : fmt(v)}</text></g>)}
    {xt.map((v) => <text key={`x${v}`} x={sx(v)} y={H - 6} textAnchor="middle">{fmt(v)}{v === xt[xt.length - 1] ? ` ${xLabel}` : ''}</text>)}
    {events.slice(0, 400).map((e, i) => <line key={i} x1={sx(e.t)} x2={sx(e.t)} y1={P.t} y2={H - P.b} className="event" />)}
    {threshold !== undefined && <line x1={P.l} x2={W - P.r} y1={sy(threshold)} y2={sy(threshold)} className="threshold" />}
    {series.map((s, i) => <polyline key={i} fill="none" stroke={s.color} strokeWidth={s.width || 1.4} vectorEffect="non-scaling-stroke" points={s.data.filter((p) => p.t >= x0 && p.t <= x1).map((p) => `${sx(p.t).toFixed(1)},${sy(p.v).toFixed(1)}`).join(' ')} />)}
  </svg>;
}
function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw || 1)); const m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function fmt(v) { const a = Math.abs(v); return a >= 1000 ? v.toFixed(0) : a >= 10 ? v.toFixed(0) : a >= 1 ? v.toFixed(1) : a === 0 ? '0' : v.toPrecision(2); }

export function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function toCsv(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}
