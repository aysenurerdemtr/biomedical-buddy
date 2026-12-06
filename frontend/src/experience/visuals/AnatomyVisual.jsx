import React from 'react';

// Homepage visual for the anatomy section: a line-art figure with the body sites each signal comes from.
// It is an illustration only. The real 3D model (Human Atlas engine, BodyParts3D data) is downloaded
// when the anatomy explorer opens, never on the homepage.
const SITES = [
  { id: 'brain', x: 160, y: 44, label: 'EEG', sub: 'brain', side: 'r', c: '#a493f0' },
  { id: 'heart', x: 170, y: 132, label: 'ECG', sub: 'heart', side: 'r', c: '#ef7d86' },
  { id: 'lungs', x: 140, y: 122, label: 'Respiration', sub: 'lungs', side: 'l', c: '#5fc4ad' },
  { id: 'wrist', x: 92, y: 236, label: 'PPG · EDA', sub: 'wrist, skin', side: 'l', c: '#6fa8e6' },
  { id: 'thigh', x: 178, y: 300, label: 'EMG', sub: 'quadriceps', side: 'r', c: '#e0a25a' },
  { id: 'knee', x: 142, y: 360, label: 'Biomechanics', sub: 'knee angle, IMU', side: 'l', c: '#2ee6d6' },
];

export default function AnatomyVisual() {
  return (
    <figure className="bbx-anatomy-visual">
      <svg viewBox="0 0 320 480" role="img" aria-label="Illustration of a human figure with signal measurement sites: brain for EEG, heart for ECG, lungs for respiration, wrist for PPG and EDA, thigh muscles for EMG and the knee for biomechanics.">
        <defs>
          <linearGradient id="bbxBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(94,231,255,.22)" /><stop offset="1" stopColor="rgba(46,230,214,.05)" /></linearGradient>
        </defs>
        <g className="bbx-figure" fill="url(#bbxBody)" stroke="rgba(160,230,255,.55)" strokeWidth="1.4" strokeLinejoin="round">
          <ellipse cx="160" cy="46" rx="25" ry="30" />
          <path d="M150 74 L170 74 L172 90 L148 90 Z" />
          <path d="M112 96 C130 88 190 88 208 96 L214 150 C210 180 204 196 200 214 L120 214 C116 196 110 180 106 150 Z" />
          <path d="M112 98 C98 104 92 120 90 140 L84 196 L80 236 L92 240 L100 198 L110 150" />
          <path d="M208 98 C222 104 228 120 230 140 L236 196 L240 236 L228 240 L220 198 L210 150" />
          <path d="M120 214 L200 214 L204 238 C198 252 184 258 172 258 L148 258 C136 258 122 252 116 238 Z" />
          <path d="M122 240 L156 254 L152 330 L148 372 L146 440 L130 442 L128 372 L124 330 Z" />
          <path d="M198 240 L164 254 L168 330 L172 372 L174 440 L190 442 L192 372 L196 330 Z" />
        </g>
        <g fill="none" stroke="rgba(160,230,255,.25)" strokeWidth="1">
          <path d="M160 96 L160 210" /><path d="M134 300 C140 320 140 340 138 356" /><path d="M186 300 C180 320 180 340 182 356" />
          <ellipse cx="140" cy="124" rx="16" ry="24" /><ellipse cx="180" cy="124" rx="16" ry="24" />
        </g>
        {SITES.map((s, i) => {
          const lx = s.side === 'r' ? 246 : 16, ax = s.side === 'r' ? 240 : 78;
          return (
            <g key={s.id} className="bbx-site" style={{ '--d': `${i * 0.35}s`, '--c': s.c }}>
              <line x1={s.x} y1={s.y} x2={ax} y2={s.y} stroke={s.c} strokeOpacity=".5" strokeWidth="1" strokeDasharray="2 3" />
              <circle className="bbx-site-ring" cx={s.x} cy={s.y} r="10" fill="none" stroke={s.c} />
              <circle cx={s.x} cy={s.y} r="4" fill={s.c} />
              <text x={lx} y={s.y - 2} fill={s.c} className="bbx-site-label">{s.label}</text>
              <text x={lx} y={s.y + 11} className="bbx-site-sub">{s.sub}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>Illustration. The interactive 3D model (2,234 structures) loads inside the explorer.</figcaption>
    </figure>
  );
}
