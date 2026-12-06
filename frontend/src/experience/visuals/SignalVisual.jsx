import React from 'react';
import { gauss, hashNoise, useCanvasAnimation } from './useCanvasAnimation';

// Synthetic ECG-like beat train used to illustrate a processing pipeline.
const BEAT = 0.86;
const clean = (t) => {
  const p = ((t % BEAT) + BEAT) % BEAT / BEAT;
  return 0.12 * gauss(p, 0.18, 0.025) - 0.12 * gauss(p, 0.31, 0.008) + 1.0 * gauss(p, 0.34, 0.009) - 0.22 * gauss(p, 0.37, 0.01) + 0.28 * gauss(p, 0.6, 0.045);
};
const raw = (t, k) => clean(t) + 0.32 * Math.sin(2 * Math.PI * 0.23 * t) + 0.07 * Math.sin(2 * Math.PI * 50 * t) + 0.05 * hashNoise(k);

const LANES = [
  { label: 'RAW SIGNAL', note: 'baseline wander · 50 Hz interference · noise', color: '#7c8da3' },
  { label: 'FILTERED', note: 'band-pass 0.5–40 Hz · notch 50 Hz', color: '#0e9f9a' },
  { label: 'FEATURES', note: 'R-peaks · RR intervals · quality', color: '#3b5bdb' },
];

export default function SignalVisual() {
  const ref = useCanvasAnimation((ctx, w, h, t) => {
    const span = 3.4, fs = 250, n = Math.floor(span * fs);
    const pad = 16, laneH = (h - pad * 4) / 3;
    const scan = (t * 0.32) % 1; // reveal cursor sweeps left to right
    const t0 = 0; // fixed data window: only the processing cursor moves
    LANES.forEach((lane, li) => {
      const y = pad + li * (laneH + pad), mid = y + laneH * 0.58;
      ctx.fillStyle = 'rgba(15,40,70,.035)'; ctx.fillRect(0, y, w, laneH);
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, w, laneH); ctx.clip();
      const amp = laneH * 0.42;
      const val = (i) => { const tt = t0 + i / fs; return li === 0 ? raw(tt, i) : clean(tt); };
      const limit = li === 0 ? n : Math.floor(n * scan);
      ctx.beginPath();
      for (let i = 0; i < limit; i++) { const x = (i / n) * w, yy = mid - val(i) * amp; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
      ctx.strokeStyle = lane.color; ctx.lineWidth = li === 0 ? 1 : 1.6; ctx.stroke();
      if (li === 2) {
        for (let b = 0; b * BEAT < span; b++) {
          const tp = b * BEAT + 0.34 * BEAT, x = (tp / span) * w; if (x > scan * w) break;
          ctx.fillStyle = '#3b5bdb'; ctx.beginPath(); ctx.arc(x, mid - clean(tp) * amp, 4, 0, Math.PI * 2); ctx.fill();
          const xn = ((tp + BEAT) / span) * w;
          if (xn < scan * w) { ctx.strokeStyle = 'rgba(59,91,219,.45)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y + laneH - 10); ctx.lineTo(xn, y + laneH - 10); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#3b5bdb'; ctx.font = '600 10px DM Sans, sans-serif'; ctx.fillText(`${Math.round(BEAT * 1000)} ms`, (x + xn) / 2 - 18, y + laneH - 14); }
        }
      }
      ctx.restore();
      // lane labels on a solid backing so they stay legible over the trace
      ctx.font = '500 10px DM Sans, sans-serif'; const lw = Math.max(ctx.measureText(lane.note).width, 80) + 16;
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(4, y + 4, lw, 32);
      ctx.fillStyle = '#41566e'; ctx.font = '700 10px Manrope, sans-serif'; ctx.fillText(lane.label, 10, y + 16);
      ctx.fillStyle = '#8a9aab'; ctx.font = '500 10px DM Sans, sans-serif'; ctx.fillText(lane.note, 10, y + 30);
      if (li > 0) { ctx.strokeStyle = 'rgba(14,159,154,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(scan * w, y + 4); ctx.lineTo(scan * w, y + laneH - 4); ctx.stroke(); }
    });
  }, { stillTime: 2.6 });
  return (
    <div className="viz viz-signal">
      <canvas ref={ref} className="signal-canvas" aria-hidden="true" />
      <ol className="pipeline-steps" aria-label="Signal processing pipeline">
        {['Acquire', 'Filter', 'Extract features', 'Assess quality', 'Report'].map((s, i) => <li key={s}><b>{String(i + 1).padStart(2, '0')}</b>{s}</li>)}
      </ol>
      <p className="viz-note">Synthetic ECG-like signal for illustration · not patient data</p>
    </div>
  );
}
