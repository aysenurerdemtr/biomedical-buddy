import React, { useMemo, useRef } from 'react';
import { gauss, hashNoise, useCanvasAnimation } from './useCanvasAnimation';

const PERIOD = 2.6; // seconds per simulated contraction
const FS = 400;     // display samples per second

// Activation envelope of the simulated contraction (0..1).
const envelope = (t) => {
  const phase = ((t % PERIOD) + PERIOD) % PERIOD / PERIOD;
  return 0.06 + 0.94 * gauss(phase, 0.48, 0.12);
};
const sample = (k) => {
  const t = k / FS;
  // Sum of two noise taps gives a band-limited, EMG-like interference pattern.
  return envelope(t) * (0.75 * hashNoise(k) + 0.45 * hashNoise(k * 0.5 + 0.3));
};

// Builds the fibre lines of a fusiform (spindle-shaped) muscle such as biceps brachii.
function useMuscleGeometry() {
  return useMemo(() => {
    const len = 520, belly = 92, tendon = 9, n = 26;
    const half = (s) => tendon + belly * Math.pow(Math.sin(Math.PI * s), 1.25);
    const outline = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60; outline.push([half(s), s * len]); }
    const left = outline.map(([x, y]) => `${(-x).toFixed(1)},${y.toFixed(1)}`);
    const right = outline.slice().reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`);
    const body = `M${left.join(' L')} L${right.join(' L')} Z`;
    const fibres = Array.from({ length: n }, (_, j) => {
      const f = -0.92 + (1.84 * j) / (n - 1);
      const pts = [];
      for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push(`${(f * half(s) * (1 + 0.04 * Math.sin(s * 9 + j))).toFixed(1)},${(s * len).toFixed(1)}`); }
      return `M${pts.join(' L')}`;
    });
    return { body, fibres, len };
  }, []);
}

export default function EmgVisual() {
  const { body, fibres, len } = useMuscleGeometry();
  const glowRef = useRef(null);
  const rmsRef = useRef(null);

  const canvasRef = useCanvasAnimation((ctx, w, h, t) => {
    const span = 2.4; // seconds shown
    const n = Math.floor(span * FS);
    const k0 = Math.floor(t * FS);
    const pad = 14, laneH = (h - pad * 3) * 0.62, envTop = pad * 2 + laneH, envH = h - envTop - pad;
    const mid = pad + laneH / 2;

    // grid
    ctx.strokeStyle = 'rgba(120,190,220,.08)'; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 12) { ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, h - pad); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();

    // raw sEMG trace
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * w; const y = mid - sample(k0 - n + i) * laneH * 0.46; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = '#5ee7ff'; ctx.lineWidth = 1.1; ctx.shadowColor = 'rgba(94,231,255,.55)'; ctx.shadowBlur = 6; ctx.stroke(); ctx.shadowBlur = 0;

    // RMS envelope (moving window of 100 ms)
    const win = Math.floor(FS * 0.1); const rms = [];
    for (let i = 0; i < n; i += 4) { let s = 0; for (let j = 0; j < win; j++) { const v = sample(k0 - n + i - j); s += v * v; } rms.push([i, Math.sqrt(s / win)]); }
    const grad = ctx.createLinearGradient(0, envTop, 0, envTop + envH);
    grad.addColorStop(0, 'rgba(46,230,214,.35)'); grad.addColorStop(1, 'rgba(46,230,214,0)');
    ctx.beginPath(); ctx.moveTo(0, envTop + envH);
    rms.forEach(([i, r]) => ctx.lineTo((i / (n - 1)) * w, envTop + envH - Math.min(1, r * 1.9) * envH));
    ctx.lineTo(w, envTop + envH); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); rms.forEach(([i, r], idx) => { const x = (i / (n - 1)) * w, y = envTop + envH - Math.min(1, r * 1.9) * envH; idx ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = '#2ee6d6'; ctx.lineWidth = 2; ctx.stroke();

    // sync the muscle glow and the demo RMS readout with the newest sample
    const a = envelope(t);
    if (glowRef.current) glowRef.current.style.opacity = (0.12 + 0.88 * a).toFixed(3);
    if (rmsRef.current) rmsRef.current.textContent = (rms[rms.length - 1][1] * 0.82).toFixed(2);
  });

  return (
    <div className="viz viz-emg" aria-hidden="true">
      <svg className="emg-muscle" viewBox="-180 -40 380 620" role="presentation">
        <defs>
          <linearGradient id="emgMuscleFill" x1="0" x2="1">
            <stop offset="0" stopColor="#5a1219" /><stop offset=".45" stopColor="#a3262c" /><stop offset=".7" stopColor="#c2413e" /><stop offset="1" stopColor="#6b151c" />
          </linearGradient>
          <radialGradient id="emgActive" cx=".5" cy=".5" r=".55"><stop offset="0" stopColor="#ffd0b8" stopOpacity=".55" /><stop offset="1" stopColor="#ff6b5a" stopOpacity="0" /></radialGradient>
          <linearGradient id="emgTendon" x1="0" x2="1"><stop offset="0" stopColor="#bfb6a6" /><stop offset=".5" stopColor="#f1ebdf" /><stop offset="1" stopColor="#a89f90" /></linearGradient>
          <filter id="emgSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18" /></filter>
        </defs>
        <g transform="rotate(-14) translate(0 -10)">
          <ellipse cx="0" cy={len / 2} rx="150" ry="300" fill="#2ee6d6" opacity=".06" filter="url(#emgSoft)" />
          <rect x="-7" y="-36" width="14" height="70" rx="7" fill="url(#emgTendon)" />
          <rect x="-7" y={len - 34} width="14" height="70" rx="7" fill="url(#emgTendon)" />
          <path d={body} fill="url(#emgMuscleFill)" />
          <g stroke="#ffb3a1" strokeOpacity=".22" strokeWidth="1.3" fill="none">{fibres.map((d, i) => <path key={i} d={d} />)}</g>
          <path d={body} fill="none" stroke="#ff9d8a" strokeOpacity=".35" strokeWidth="1.5" />
          <g ref={glowRef} style={{ opacity: 0.2 }}><ellipse cx="0" cy={len * 0.5} rx="95" ry="190" fill="url(#emgActive)" /></g>
          {[[-30, len * 0.42], [30, len * 0.56]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`} className="emg-electrode">
              <circle r="22" fill="#0b1f33" stroke="#5ee7ff" strokeWidth="2.5" />
              <circle r="9" fill="#2ee6d6" />
              <circle r="30" fill="none" stroke="#2ee6d6" strokeOpacity=".35" className="emg-pulse" />
            </g>
          ))}
          <path d={`M-30 ${len * 0.42} C 60 ${len * 0.36}, 120 ${len * 0.3}, 200 ${len * 0.3}`} stroke="#5ee7ff" strokeOpacity=".55" strokeWidth="2" fill="none" strokeDasharray="4 6" />
          <path d={`M30 ${len * 0.56} C 110 ${len * 0.5}, 150 ${len * 0.42}, 210 ${len * 0.4}`} stroke="#5ee7ff" strokeOpacity=".55" strokeWidth="2" fill="none" strokeDasharray="4 6" />
        </g>
        <text x="-150" y="560" className="svg-label">Biceps brachii · schematic</text>
      </svg>
      <div className="emg-scope glass-panel">
        <div className="scope-head"><span>RAW sEMG</span><span>RMS ENVELOPE · 100 ms WINDOW</span></div>
        <canvas ref={canvasRef} className="scope-canvas" />
        <div className="scope-foot">
          <div><small>RMS (demo)</small><b><span ref={rmsRef}>0.00</span> mV</b></div>
          <div><small>Sampling</small><b>1000 Hz</b></div>
          <div className="demo-flag">SIMULATED SIGNAL</div>
        </div>
      </div>
    </div>
  );
}
