import React from 'react';
import { gauss, useCanvasAnimation } from './useCanvasAnimation';

const CYCLE = 1.15; // seconds per gait cycle (demonstration only)
const rad = (d) => (d * Math.PI) / 180;

// Approximate sagittal-plane joint angles over one gait cycle (phase 0 = heel strike).
// Shapes follow textbook gait curves; values are model-generated demonstration data.
export const hipAngle = (p) => 22 * Math.cos(2 * Math.PI * p) - 4;               // + flexion
export const kneeAngle = (p) => 4 + 16 * gauss(p, 0.15, 0.06) + 58 * gauss(p, 0.72, 0.1); // + flexion
export const ankleAngle = (p) => 6 * Math.sin(2 * Math.PI * (p - 0.1)) - 14 * gauss(p, 0.62, 0.05); // + dorsiflexion
const grf = (p) => (p < 0.6 ? 1.1 * gauss(p, 0.13, 0.06) + 0.75 * gauss(p, 0.3, 0.09) + 1.08 * gauss(p, 0.47, 0.06) : 0);

function leg(ctx, hip, p, scale, color, alpha) {
  const th = rad(hipAngle(p)), kn = rad(kneeAngle(p)), an = rad(ankleAngle(p));
  const thigh = 0.245 * scale, shank = 0.246 * scale, foot = 0.1 * scale;
  const knee = [hip[0] + Math.sin(th) * thigh, hip[1] + Math.cos(th) * thigh];
  const sa = th - kn;
  const ankle = [knee[0] + Math.sin(sa) * shank, knee[1] + Math.cos(sa) * shank];
  const fa = sa + Math.PI / 2 + an;
  const toe = [ankle[0] + Math.sin(fa) * foot, ankle[1] + Math.cos(fa) * foot];
  const heel = [ankle[0] - Math.sin(fa) * foot * 0.28, ankle[1] - Math.cos(fa) * foot * 0.28];
  ctx.globalAlpha = alpha;
  bone(ctx, hip, knee, 13, color); bone(ctx, knee, ankle, 10, color); bone(ctx, heel, toe, 6, color);
  [hip, knee, ankle].forEach((j) => joint(ctx, j));
  ctx.globalAlpha = 1;
  return { knee, ankle, toe };
}
function bone(ctx, a, b, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
function joint(ctx, j) {
  ctx.fillStyle = '#04121f'; ctx.strokeStyle = '#5ee7ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(j[0], j[1], 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
function trace(ctx, x, y, w, h, fn, lo, hi, p, color, label, unit) {
  ctx.strokeStyle = 'rgba(120,190,220,.14)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = 'rgba(159,216,232,.75)'; ctx.font = '600 10px Manrope, sans-serif'; ctx.fillText(label, x + 8, y + 15);
  ctx.textAlign = 'right'; ctx.fillText(unit, x + w - 8, y + 15); ctx.textAlign = 'left';
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const q = i / 120, v = (fn(q) - lo) / (hi - lo); const px = x + q * w, py = y + h - 8 - v * (h - 28); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  const v = (fn(p) - lo) / (hi - lo), cx = x + p * w, cy = y + h - 8 - v * (h - 28);
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(cx, y + 22); ctx.lineTo(cx, y + h - 4); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
}

export default function BiomechanicsVisual() {
  const ref = useCanvasAnimation((ctx, w, h, t) => {
    const p = (t / CYCLE) % 1;
    const wide = w > 640;
    const figW = wide ? w * 0.52 : w;
    const scale = Math.min(figW * 1.1, (wide ? h : h * 0.62) * 0.9);
    const ground = (wide ? h : h * 0.62) * 0.9;
    const hipY = ground - 0.5 * scale - 4 * Math.cos(4 * Math.PI * p);
    const hip = [figW * 0.5, hipY];

    // treadmill ground with moving ticks
    ctx.strokeStyle = 'rgba(94,231,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(figW * 0.08, ground + 6); ctx.lineTo(figW * 0.92, ground + 6); ctx.stroke();
    for (let i = 0; i < 14; i++) { const x = figW * 0.08 + ((i / 14 + (1 - p) * 0.5) % 1) * figW * 0.84; ctx.strokeStyle = 'rgba(94,231,255,.18)'; ctx.beginPath(); ctx.moveTo(x, ground + 6); ctx.lineTo(x - 8, ground + 16); ctx.stroke(); }

    // far-side limbs first (dimmed), then trunk, then near-side limbs
    leg(ctx, hip, (p + 0.5) % 1, scale, 'rgba(167,139,250,.55)', 0.7);
    const shoulder = [hip[0] + 0.02 * scale, hip[1] - 0.29 * scale], head = [shoulder[0] + 0.02 * scale, shoulder[1] - 0.12 * scale];
    const arm = (q, color, a) => { const s = rad(-18 * Math.cos(2 * Math.PI * q)); const e = [shoulder[0] + Math.sin(s) * 0.17 * scale, shoulder[1] + Math.cos(s) * 0.17 * scale]; const wr = [e[0] + Math.sin(s + 0.35) * 0.15 * scale, e[1] + Math.cos(s + 0.35) * 0.15 * scale]; ctx.globalAlpha = a; bone(ctx, shoulder, e, 6, color); bone(ctx, e, wr, 5, color); joint(ctx, e); ctx.globalAlpha = 1; };
    arm(p, 'rgba(167,139,250,.55)', 0.7);
    // pelvis, spine and rib cage
    ctx.fillStyle = 'rgba(226,240,248,.14)'; ctx.strokeStyle = 'rgba(226,240,248,.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(hip[0], hip[1] - 0.02 * scale, 0.07 * scale, 0.045 * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(shoulder[0] - 0.005 * scale, shoulder[1] + 0.09 * scale, 0.075 * scale, 0.11 * scale, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let r = 1; r < 5; r++) { ctx.strokeStyle = 'rgba(226,240,248,.22)'; ctx.beginPath(); ctx.ellipse(shoulder[0] - 0.005 * scale, shoulder[1] + 0.09 * scale + (r - 2.5) * 0.035 * scale, 0.07 * scale, 0.012 * scale, -0.08, 0, Math.PI * 2); ctx.stroke(); }
    bone(ctx, hip, shoulder, 5, 'rgba(226,240,248,.85)');
    ctx.strokeStyle = 'rgba(226,240,248,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(head[0], head[1], 0.055 * scale, 0, Math.PI * 2); ctx.stroke();
    const near = leg(ctx, hip, p, scale, 'rgba(226,240,248,.92)', 1);
    arm((p + 0.5) % 1, 'rgba(226,240,248,.92)', 1);
    joint(ctx, shoulder);

    // muscle activation cue on the near thigh during loading response
    const act = gauss(p, 0.08, 0.07) + gauss(p, 0.95, 0.05);
    if (act > 0.05) { ctx.strokeStyle = `rgba(46,230,214,${(0.65 * act).toFixed(3)})`; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hip[0] + (near.knee[0] - hip[0]) * 0.2, hip[1] + (near.knee[1] - hip[1]) * 0.2); ctx.lineTo(hip[0] + (near.knee[0] - hip[0]) * 0.8, hip[1] + (near.knee[1] - hip[1]) * 0.8); ctx.stroke(); }

    // knee angle arc
    ctx.strokeStyle = '#2ee6d6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(near.knee[0], near.knee[1], 20, Math.PI / 2 - rad(hipAngle(p)), Math.PI / 2 - rad(hipAngle(p)) + rad(kneeAngle(p))); ctx.stroke();
    ctx.fillStyle = '#5ee7ff'; ctx.font = '700 11px Manrope, sans-serif'; ctx.fillText(`${kneeAngle(p).toFixed(0)}°`, near.knee[0] + 24, near.knee[1] + 4);

    // charts
    const cx = wide ? figW + 10 : 10, cw = wide ? w - figW - 20 : w - 20;
    const top = wide ? h * 0.12 : h * 0.66, ch = wide ? (h * 0.76 - 20) / 3 : (h * 0.34 - 24) / 3;
    trace(ctx, cx, top, cw, ch, hipAngle, -30, 30, p, '#a78bfa', 'HIP FLEXION', 'deg');
    trace(ctx, cx, top + ch + 10, cw, ch, kneeAngle, 0, 70, p, '#2ee6d6', 'KNEE FLEXION', 'deg');
    trace(ctx, cx, top + 2 * (ch + 10), cw, ch, grf, 0, 1.2, p, '#5ee7ff', 'VERTICAL GRF', '× BW');
  });
  return (
    <div className="viz viz-biomech" aria-hidden="true">
      <canvas ref={ref} className="biomech-canvas" />
      <p className="viz-note">Demonstration data · model-generated gait cycle, not a measurement</p>
    </div>
  );
}
