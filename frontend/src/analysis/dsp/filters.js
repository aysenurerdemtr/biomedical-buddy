// Digital filters for the browser signal engine (no dependencies).
// Biquad coefficients follow the RBJ "Audio EQ Cookbook"; cascading two 2nd-order sections with
// Butterworth Q values gives a 4th-order Butterworth response. filtfilt runs the cascade forwards
// and backwards for zero phase (the same idea as scipy.signal.sosfiltfilt).

const BUTTER4_Q = [0.5411961, 1.3065630]; // Q of the two sections of a 4th-order Butterworth

function biquad(type, f0, fs, Q) {
  const w0 = (2 * Math.PI * f0) / fs, cos = Math.cos(w0), sin = Math.sin(w0), alpha = sin / (2 * Q);
  let b0, b1, b2; const a0 = 1 + alpha, a1 = -2 * cos, a2 = 1 - alpha;
  if (type === 'lowpass') { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; }
  else if (type === 'highpass') { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; }
  else if (type === 'notch') { b0 = 1; b1 = -2 * cos; b2 = 1; }
  else throw new Error(`Unknown filter type ${type}`);
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

function runSection(x, [b0, b1, b2, a1, a2]) {
  const y = new Float64Array(x.length);
  // initialise the state at the first sample's steady state to limit start-up transients
  let x1 = x[0], x2 = x[0];
  const dc = (b0 + b1 + b2) / (1 + a1 + a2 || 1e-12);
  let y1 = x[0] * dc, y2 = x[0] * dc;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

function cascade(x, sections) { return sections.reduce((acc, s) => runSection(acc, s), x); }

// Zero-phase filtering with odd reflection padding at both ends.
export function filtfilt(x, sections) {
  const n = x.length;
  if (n < 8 || sections.length === 0) return Float64Array.from(x);
  const pad = Math.min(n - 1, 3 * 6 * sections.length);
  const ext = new Float64Array(n + 2 * pad);
  for (let i = 0; i < pad; i++) ext[i] = 2 * x[0] - x[pad - i];
  ext.set(x, pad);
  for (let i = 0; i < pad; i++) ext[pad + n + i] = 2 * x[n - 1] - x[n - 2 - i];
  let y = cascade(ext, sections);
  y.reverse(); y = cascade(y, sections); y.reverse();
  return y.slice(pad, pad + n);
}

export function designBandpass(fs, low, high) {
  const sections = [];
  const nyq = fs / 2;
  if (low > 0 && low < nyq * 0.98) BUTTER4_Q.forEach((q) => sections.push(biquad('highpass', low, fs, q)));
  if (high > 0 && high < nyq * 0.98) BUTTER4_Q.forEach((q) => sections.push(biquad('lowpass', high, fs, q)));
  return sections;
}
export const designLowpass = (fs, fc) => (fc < fs / 2 * 0.98 ? BUTTER4_Q.map((q) => biquad('lowpass', fc, fs, q)) : []);
export const designNotch = (fs, f0, Q = 30) => (f0 < fs / 2 * 0.98 ? [biquad('notch', f0, fs, Q)] : []);

export function bandpass(x, fs, low, high) { return filtfilt(x, designBandpass(fs, low, high)); }
export function lowpass(x, fs, fc) { return filtfilt(x, designLowpass(fs, fc)); }
export function notch(x, fs, f0) { return filtfilt(x, designNotch(fs, f0)); }

// Moving RMS with a centred window (samples).
export function movingRms(x, win) {
  const n = x.length, out = new Float64Array(n), half = Math.max(1, Math.floor(win / 2));
  const sq = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sq[i + 1] = sq[i] + x[i] * x[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - half), b = Math.min(n, i + half + 1); out[i] = Math.sqrt((sq[b] - sq[a]) / (b - a)); }
  return out;
}
export function movingAverage(x, win) {
  const n = x.length, out = new Float64Array(n), half = Math.max(1, Math.floor(win / 2));
  const cs = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + x[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - half), b = Math.min(n, i + half + 1); out[i] = (cs[b] - cs[a]) / (b - a); }
  return out;
}
export const mean = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return x.length ? s / x.length : 0; };
export const std = (x) => { const m = mean(x); let s = 0; for (let i = 0; i < x.length; i++) s += (x[i] - m) ** 2; return x.length > 1 ? Math.sqrt(s / (x.length - 1)) : 0; };
export const detrendMean = (x) => { const m = mean(x); return Float64Array.from(x, (v) => v - m); };
