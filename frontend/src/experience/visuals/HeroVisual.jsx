import React from 'react';
import { gauss, hashNoise, useCanvasAnimation } from './useCanvasAnimation';

// Background for the opening section: three biosignal traces drifting across a particle field.
const TRACES = [
  { y: 0.34, color: '94,231,255', fn: (t) => { const p = ((t % 0.9) + 0.9) % 0.9 / 0.9; return 0.9 * gauss(p, 0.4, 0.012) - 0.25 * gauss(p, 0.43, 0.012) + 0.2 * gauss(p, 0.65, 0.05); } },
  { y: 0.52, color: '46,230,214', fn: (t, k) => (0.12 + 0.6 * gauss(((t % 2.2) + 2.2) % 2.2, 1.1, 0.25)) * hashNoise(k) },
  { y: 0.7, color: '167,139,250', fn: (t) => 0.22 * Math.sin(t * 2 * Math.PI * 1.6) + 0.1 * Math.sin(t * 2 * Math.PI * 4.3 + 1) },
];

export default function HeroVisual() {
  const ref = useCanvasAnimation((ctx, w, h, t) => {
    for (let i = 0; i < 70; i++) {
      const x = ((hashNoise(i) + 1) / 2 * w + t * (6 + (i % 5) * 3)) % w;
      const y = (hashNoise(i + 300) + 1) / 2 * h;
      ctx.fillStyle = `rgba(150,220,255,${0.08 + 0.12 * ((hashNoise(i + 900) + 1) / 2)})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    TRACES.forEach((tr, ti) => {
      const n = 360, span = 4, y0 = tr.y * h, amp = Math.min(90, h * 0.09);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(${tr.color},0)`); grad.addColorStop(0.5, `rgba(${tr.color},.32)`); grad.addColorStop(1, `rgba(${tr.color},0)`);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const tt = t * 0.6 + (i / n) * span; const y = y0 - tr.fn(tt, Math.floor(tt * 220) + ti * 9999) * amp; i ? ctx.lineTo((i / n) * w, y) : ctx.moveTo(0, y); }
      ctx.strokeStyle = grad; ctx.lineWidth = 1.4; ctx.stroke();
    });
  });
  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
