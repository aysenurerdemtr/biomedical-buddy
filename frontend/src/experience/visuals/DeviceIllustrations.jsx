import React from 'react';

// Custom line-art device illustrations (viewBox 0 0 320 240). Conceptual forms, not specific products.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const Panel = (p) => <rect fill="url(#devBody)" stroke="rgba(160,220,255,.45)" strokeWidth="1.5" {...p} />;
const Screen = (p) => <rect fill="#04121f" stroke="rgba(94,231,255,.5)" strokeWidth="1.5" {...p} />;

export function DeviceDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="devBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a4560" /><stop offset="1" stopColor="#12243a" /></linearGradient>
        <linearGradient id="devLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9f3f8" /><stop offset="1" stopColor="#9fb6c6" /></linearGradient>
        <radialGradient id="devGlow"><stop offset="0" stopColor="#2ee6d6" stopOpacity=".35" /><stop offset="1" stopColor="#2ee6d6" stopOpacity="0" /></radialGradient>
      </defs>
    </svg>
  );
}

const Floor = () => <ellipse cx="160" cy="214" rx="120" ry="14" fill="url(#devGlow)" />;

const EMG = () => (<g>
  <Floor />
  {[[54, 52, -14], [112, 30, -4], [176, 30, 4], [236, 52, 14]].map(([x, y, r], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><rect x="-24" y="-14" width="48" height="28" rx="7" fill="url(#devLight)" /><circle cx="14" cy="-5" r="3" fill="#2ee6d6" /><text x="-14" y="5" fontSize="9" fill="#34506a" fontWeight="700">EMG</text></g>))}
  {[[54, 66], [112, 44], [176, 44], [236, 66]].map(([x, y], i) => <path key={i} d={`M${x} ${y} Q ${x} 110 ${120 + i * 26} 128`} stroke="#5ee7ff" strokeOpacity=".5" strokeWidth="1.5" fill="none" strokeDasharray="3 4" />)}
  <Panel x="96" y="124" width="128" height="78" rx="14" />
  <Screen x="108" y="136" width="70" height="40" rx="5" />
  <path d="M112 156 l6 0 3 -12 4 22 4 -18 3 10 4 -6 4 8 3 -10 4 12 3 -6 6 0 4 -4 5 2" stroke="#2ee6d6" strokeWidth="1.6" fill="none" />
  <circle cx="196" cy="148" r="5" fill="#2ee6d6" /><circle cx="210" cy="148" r="5" fill="#5ee7ff" opacity=".7" />
  <rect x="108" y="184" width="104" height="8" rx="4" fill="#0a1828" />
</g>);

const EEG = () => (<g>
  <Floor />
  <path d="M96 170 C 70 120, 92 52, 160 46 C 228 52, 250 120, 224 170 Z" fill="url(#devBody)" stroke="rgba(160,220,255,.45)" strokeWidth="1.5" />
  <path d="M100 168 Q160 190 220 168" {...S} color="#5ee7ff" opacity=".6" />
  {[[160, 58], [126, 70], [194, 70], [104, 100], [216, 100], [140, 92], [180, 92], [160, 116], [118, 132], [202, 132], [146, 142], [174, 142]].map(([x, y], i) => (
    <g key={i}><circle cx={x} cy={y} r="7.5" fill="#0b1f33" stroke="#5ee7ff" strokeWidth="1.6" /><circle cx={x} cy={y} r="3.2" fill={i % 3 ? '#2ee6d6' : '#a78bfa'} /></g>))}
  <path d="M160 170 C 160 196, 210 196, 236 198" stroke="#5ee7ff" strokeOpacity=".5" strokeWidth="1.5" fill="none" strokeDasharray="3 4" />
  <Panel x="232" y="176" width="44" height="32" rx="7" />
  <path d="M238 192 q4 -6 8 0 t8 0 t8 0 t8 0" stroke="#a78bfa" strokeWidth="1.4" fill="none" />
</g>);

const ECG = () => (<g>
  <Floor />
  <path d="M60 150 L100 112 L262 112 L276 150 Z" fill="url(#devLight)" opacity=".92" />
  <rect x="60" y="150" width="216" height="44" rx="8" fill="url(#devLight)" />
  {Array.from({ length: 12 }, (_, i) => <rect key={i} x={96 + (i % 6) * 22} y={160 + Math.floor(i / 6) * 14} width="16" height="8" rx="2" fill="#2a4560" />)}
  <rect x="78" y="70" width="70" height="60" rx="3" fill="#f4e7e3" stroke="#d9b6ad" />
  <path d="M82 104 h10 l4 -4 4 4 h6 l3 -22 4 34 3 -12 h8 l5 -6 5 6 h10" stroke="#b23a48" strokeWidth="1.4" fill="none" />
  <g transform="translate(166 42) rotate(4)"><Panel x="0" y="0" width="98" height="78" rx="8" /><Screen x="8" y="8" width="82" height="62" rx="4" />
    {[24, 42, 60].map((y) => <path key={y} d={`M12 ${y} h14 l3 -3 3 3 h5 l2 -12 3 18 2 -6 h8 l3 -4 3 4 h28`} stroke="#2ee6d6" strokeWidth="1.3" fill="none" />)}</g>
  {['#f8fafc', '#ef4444', '#22c55e', '#facc15', '#a78bfa'].map((c, i) => <g key={c}><path d={`M276 ${170 + i * 3} q ${18 + i * 4} 0 ${26 + i * 6} ${18 - i * 2}`} stroke="#8fb3c9" strokeWidth="1.2" fill="none" /><circle cx={302 + i * 6} cy={188 + i * 1} r="4" fill={c} /></g>)}
</g>);

const Force = () => (<g>
  <Floor />
  <path d="M40 160 L160 120 L290 150 L170 196 Z" fill="url(#devLight)" />
  <path d="M40 160 L40 172 L170 208 L170 196 Z" fill="#7d93a5" />
  <path d="M170 196 L170 208 L290 162 L290 150 Z" fill="#5f7587" />
  <text x="132" y="166" fontSize="10" fill="#55708a" fontWeight="700" transform="rotate(-8 150 160)" letterSpacing="2">FORCE PLATE</text>
  <path d="M168 158 L168 46" stroke="#2ee6d6" strokeWidth="3" /><path d="M160 58 L168 42 L176 58" fill="#2ee6d6" />
  <text x="180" y="62" fontSize="11" fill="#5ee7ff" fontWeight="700">Fz</text>
  <path d="M168 158 L220 140" stroke="#a78bfa" strokeWidth="2" /><path d="M168 158 L126 144" stroke="#5ee7ff" strokeWidth="2" opacity=".8" />
  <circle cx="168" cy="158" r="5" fill="#fff" />
  <Panel x="232" y="54" width="62" height="42" rx="7" /><path d="M240 84 C 250 60, 256 60, 262 76 S 276 60, 286 84" stroke="#2ee6d6" strokeWidth="1.5" fill="none" />
</g>);

const IMU = () => (<g>
  <Floor />
  <path d="M70 150 C 110 120, 210 120, 250 150" stroke="#2a4560" strokeWidth="22" fill="none" strokeLinecap="round" />
  <g transform="translate(160 118)">
    <path d="M-40 -18 L0 -38 L40 -18 L0 2 Z" fill="#e9f3f8" />
    <path d="M-40 -18 L-40 22 L0 42 L0 2 Z" fill="#7d93a5" />
    <path d="M40 -18 L40 22 L0 42 L0 2 Z" fill="#5f7587" />
    <circle cx="0" cy="-18" r="4" fill="#2ee6d6" />
  </g>
  <path d="M160 100 L160 30" stroke="#2ee6d6" strokeWidth="2.5" /><path d="M154 40 L160 26 L166 40" fill="#2ee6d6" /><text x="168" y="36" fontSize="11" fill="#2ee6d6" fontWeight="700">z</text>
  <path d="M200 140 L262 170" stroke="#5ee7ff" strokeWidth="2.5" /><path d="M252 170 L266 172 L257 161" fill="#5ee7ff" /><text x="266" y="186" fontSize="11" fill="#5ee7ff" fontWeight="700">x</text>
  <path d="M120 140 L58 170" stroke="#a78bfa" strokeWidth="2.5" /><path d="M68 170 L54 172 L63 161" fill="#a78bfa" /><text x="44" y="186" fontSize="11" fill="#a78bfa" fontWeight="700">y</text>
  <path d="M206 64 a 26 10 0 1 1 -8 -12" stroke="#a78bfa" strokeWidth="1.6" fill="none" strokeDasharray="3 3" /><text x="214" y="56" fontSize="10" fill="#a78bfa">ω</text>
</g>);

const Spiro = () => (<g>
  <Floor />
  <path d="M96 88 L60 74 Q48 70 50 82 L56 100 Q58 108 70 106 L104 100 Z" fill="url(#devLight)" />
  <ellipse cx="52" cy="88" rx="6" ry="14" fill="#9fb6c6" />
  <rect x="100" y="60" width="74" height="146" rx="26" fill="url(#devLight)" />
  <Screen x="112" y="80" width="50" height="58" rx="6" />
  <path d="M118 130 C 118 96, 124 86, 130 86 C 140 90, 150 112, 156 130" stroke="#2ee6d6" strokeWidth="1.6" fill="none" />
  <path d="M118 130 C 126 138, 146 138, 156 130" stroke="#a78bfa" strokeWidth="1.4" fill="none" />
  <circle cx="137" cy="160" r="9" fill="#2a4560" /><rect x="122" y="180" width="30" height="6" rx="3" fill="#7d93a5" />
  <g transform="translate(196 70)"><Panel x="0" y="0" width="96" height="70" rx="8" />
    <text x="10" y="18" fontSize="9" fill="#9fd8e8" fontWeight="700">FLOW–VOLUME</text>
    <path d="M12 58 C 14 30, 20 24, 26 24 C 44 30, 68 46, 84 58" stroke="#2ee6d6" strokeWidth="1.5" fill="none" /></g>
</g>);

const Wear = () => (<g>
  <Floor />
  <ellipse cx="120" cy="134" rx="62" ry="70" fill="none" stroke="#2a4560" strokeWidth="20" />
  <rect x="86" y="96" width="68" height="76" rx="18" fill="url(#devBody)" stroke="rgba(160,220,255,.5)" strokeWidth="1.5" />
  <Screen x="96" y="106" width="48" height="56" rx="12" />
  <path d="M100 136 h8 l4 -10 5 20 4 -14 3 4 h16" stroke="#2ee6d6" strokeWidth="1.6" fill="none" />
  <g transform="translate(226 104)">
    <rect x="-40" y="-26" width="80" height="52" rx="26" fill="url(#devLight)" />
    <circle cx="-14" cy="0" r="10" fill="#2a4560" /><circle cx="-14" cy="0" r="4" fill="#ef4444" className="pulse-dot" />
    <circle cx="16" cy="0" r="8" fill="#2a4560" /><circle cx="16" cy="0" r="3" fill="#2ee6d6" />
  </g>
  <text x="196" y="160" fontSize="9" fill="#9fd8e8" fontWeight="700">PPG · EDA · TEMP</text>
</g>);

export const DEVICE_ART = { emg: EMG, eeg: EEG, ecg: ECG, force: Force, imu: IMU, spiro: Spiro, wear: Wear };

export function DeviceArt({ id, className }) {
  const Art = DEVICE_ART[id];
  return <svg className={className} viewBox="0 0 320 240" role="presentation" aria-hidden="true"><Art /></svg>;
}
