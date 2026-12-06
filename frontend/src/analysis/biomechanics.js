// Biomechanics: a labelled synthetic gait trial for demonstration, and the calculations that run on it
// (or on a user's file). The demo curves follow the general shape of published normative walking data
// (knee flexion around 5° at heel strike, about 60° in swing; double-hump vertical ground reaction force
// around 1.1 body weight) but they are generated, not measured, and must always be labelled as synthetic.
import { mean, std, lowpass } from './dsp/filters.js';

const G = 9.81;
const bump = (x, c, w, a) => a * Math.exp(-(((x - c) / w) ** 2));
// Periodic version of bump for gait-cycle phase in [0, 1).
const pbump = (p, c, w, a) => bump(p, c, w, a) + bump(p, c - 1, w, a) + bump(p, c + 1, w, a);

export function syntheticGait({ fs = 100, seconds = 12, mass = 70, stride = 1.1, rightSwingPeak = 57, leftSwingPeak = 62 } = {}) {
  const n = Math.round(fs * seconds), t = new Float64Array(n);
  const cols = { knee_l: new Float64Array(n), knee_r: new Float64Array(n), hip_l: new Float64Array(n), hip_r: new Float64Array(n), ankle_l: new Float64Array(n), ankle_r: new Float64Array(n), grf_l: new Float64Array(n), grf_r: new Float64Array(n), gyro_shank_r: new Float64Array(n) };
  const emg = { 'tibialis-anterior': new Float64Array(n), gastrocnemius: new Float64Array(n), 'rectus-femoris': new Float64Array(n), semitendinosus: new Float64Array(n) };
  const stance = 0.6;
  for (let i = 0; i < n; i++) {
    t[i] = i / fs;
    for (const [side, offset, swing] of [['l', 0, leftSwingPeak], ['r', 0.5, rightSwingPeak]]) {
      const p = ((t[i] / stride + offset) % 1 + 1) % 1;
      cols[`knee_${side}`][i] = 4 + pbump(p, 0.14, 0.07, 14) + pbump(p, 0.72, 0.11, swing - 4);
      cols[`hip_${side}`][i] = 9 + 19 * Math.cos(2 * Math.PI * (p - 0.02)) + pbump(p, 0.85, 0.12, 3);
      cols[`ankle_${side}`][i] = pbump(p, 0.1, 0.05, -6) + pbump(p, 0.45, 0.12, 10) + pbump(p, 0.64, 0.06, -18) + pbump(p, 0.85, 0.1, 2);
      // Vertical GRF in newtons during stance (0 to 60 % of the cycle), zero in swing.
      let f = 0;
      if (p < stance) { const s = p / stance; f = mass * G * (bump(s, 0.25, 0.14, 1.12) + bump(s, 0.75, 0.14, 1.08) + bump(s, 0.5, 0.2, 0.55)) * Math.sin(Math.PI * s) ** 0.35; }
      cols[`grf_${side}`][i] = f;
      if (side === 'r') {
        emg['tibialis-anterior'][i] = pbump(p, 0.03, 0.06, 0.8) + pbump(p, 0.75, 0.12, 0.45);
        emg.gastrocnemius[i] = pbump(p, 0.42, 0.1, 0.9);
        emg['rectus-femoris'][i] = pbump(p, 0.08, 0.06, 0.5) + pbump(p, 0.6, 0.05, 0.35);
        emg.semitendinosus[i] = pbump(p, 0.92, 0.07, 0.8) + pbump(p, 0.03, 0.05, 0.5);
      }
    }
  }
  // Shank angular velocity from the time derivative of a shank angle (knee minus thigh approximation).
  for (let i = 1; i < n; i++) cols.gyro_shank_r[i] = ((cols.hip_r[i] - cols.knee_r[i]) - (cols.hip_r[i - 1] - cols.knee_r[i - 1])) * fs;
  cols.gyro_shank_r[0] = cols.gyro_shank_r[1];
  return { fs, t, cols, emg, mass, stride };
}

// Contact events from vertical GRF: initial contact = rising crossing of threshold, toe-off = falling crossing.
export function contacts(grf, fs, threshold = 20) {
  const on = [], off = [];
  for (let i = 1; i < grf.length; i++) { if (grf[i] >= threshold && grf[i - 1] < threshold) on.push(i); if (grf[i] < threshold && grf[i - 1] >= threshold) off.push(i); }
  const strides = [];
  for (let k = 0; k + 1 < on.length; k++) { const toe = off.find((o) => o > on[k] && o < on[k + 1]); if (toe) strides.push({ start: on[k], end: on[k + 1], toe }); }
  return strides.map((s) => ({ ...s, strideTime: (s.end - s.start) / fs, stanceTime: (s.toe - s.start) / fs }));
}

export const symmetryIndex = (l, r) => (Number.isFinite(l) && Number.isFinite(r) && l + r !== 0 ? (100 * Math.abs(l - r)) / (0.5 * (l + r)) : NaN);

function perStride(x, strides, fn) { const v = strides.map((s) => fn(x.subarray(s.start, s.end))); return v.length ? mean(v) : NaN; }
const rom = (seg) => Math.max(...seg) - Math.min(...seg);
const peak = (seg) => Math.max(...seg);

export function analyseGait(trial) {
  const { fs, cols, mass } = trial;
  const L = contacts(cols.grf_l, fs), R = contacts(cols.grf_r, fs);
  const side = (strides, s) => ({
    strides: strides.length,
    strideTime: mean(strides.map((x) => x.strideTime)),
    stancePct: 100 * mean(strides.map((x) => x.stanceTime / x.strideTime)),
    kneeRom: perStride(cols[`knee_${s}`], strides, rom),
    kneePeak: perStride(cols[`knee_${s}`], strides, peak),
    hipRom: perStride(cols[`hip_${s}`], strides, rom),
    ankleRom: perStride(cols[`ankle_${s}`], strides, rom),
    grfPeakBw: perStride(cols[`grf_${s}`], strides, peak) / (mass * 9.81),
  });
  const l = side(L, 'l'), r = side(R, 'r');
  const cadence = 120 / mean([l.strideTime, r.strideTime]);
  const rows = [
    ['strideTime', 'Stride time', 's', 3], ['stancePct', 'Stance phase', '% of stride', 1], ['kneeRom', 'Knee range of motion', '°', 1], ['kneePeak', 'Peak knee flexion (swing)', '°', 1],
    ['hipRom', 'Hip range of motion', '°', 1], ['ankleRom', 'Ankle range of motion', '°', 1], ['grfPeakBw', 'Peak vertical GRF', '× body weight', 2],
  ].map(([id, label, unit, d]) => ({ id, label, unit, left: Number(l[id].toFixed(d)), right: Number(r[id].toFixed(d)), si: Number(symmetryIndex(l[id], r[id]).toFixed(1)) }));
  return { cadence: Number(cadence.toFixed(1)), strides: { left: L, right: R }, rows, left: l, right: r };
}

// For a user's CSV: per-column range and summary, plus symmetry for left/right column pairs.
export function analyseColumns(parsed, fs) {
  const smooth = (v) => (fs > 12 ? lowpass(v, fs, 6) : v);
  const cols = parsed.columns.map((c) => { const v = smooth(c.values.filter(Number.isFinite)); return { name: c.name, min: Math.min(...v), max: Math.max(...v), range: Math.max(...v) - Math.min(...v), mean: mean(v), sd: std(v), values: v }; });
  const pairKey = (n) => n.toLowerCase().replace(/(^|[_\s-])(l|left|r|right)($|[_\s-])/g, '$1$3').replace(/[_\s-]+/g, '_');
  const sideOf = (n) => (/(^|[_\s-])(l|left)($|[_\s-])/i.test(n) ? 'l' : /(^|[_\s-])(r|right)($|[_\s-])/i.test(n) ? 'r' : null);
  const groups = {};
  cols.forEach((c) => { const s = sideOf(c.name); if (s) (groups[pairKey(c.name)] ||= {})[s] = c; });
  const pairs = Object.entries(groups).filter(([, g]) => g.l && g.r).map(([k, g]) => ({ name: k.replace(/^_|_$/g, ''), left: g.l.range, right: g.r.range, si: symmetryIndex(g.l.range, g.r.range) }));
  return { cols, pairs };
}
