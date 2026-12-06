// FFT and Welch power spectral density (Hann window, 50 % overlap), like scipy.signal.welch defaults.

export function fftInPlace(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k], ai = im[i + k];
        const br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ar + br; im[i + k] = ai + bi; re[i + k + len / 2] = ar - br; im[i + k + len / 2] = ai - bi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

const floorPow2 = (n) => 2 ** Math.floor(Math.log2(Math.max(2, n)));

export function welch(x, fs, nperseg = 256) {
  const seg = Math.min(floorPow2(nperseg), floorPow2(x.length));
  const step = seg / 2, win = new Float64Array(seg);
  let wss = 0;
  for (let i = 0; i < seg; i++) { win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / seg); wss += win[i] * win[i]; }
  const bins = seg / 2 + 1, psd = new Float64Array(bins);
  let count = 0;
  for (let start = 0; start + seg <= x.length; start += step) {
    let m = 0; for (let i = 0; i < seg; i++) m += x[start + i]; m /= seg;
    const re = new Float64Array(seg), im = new Float64Array(seg);
    for (let i = 0; i < seg; i++) re[i] = (x[start + i] - m) * win[i];
    fftInPlace(re, im);
    for (let k = 0; k < bins; k++) psd[k] += re[k] * re[k] + im[k] * im[k];
    count++;
  }
  const scale = 1 / (fs * wss * Math.max(1, count));
  const f = new Float64Array(bins);
  for (let k = 0; k < bins; k++) { psd[k] *= scale * (k === 0 || k === bins - 1 ? 1 : 2); f[k] = (k * fs) / seg; }
  return { f, p: psd, segment: seg, segments: count };
}

export function bandPower({ f, p }, lo, hi) {
  let s = 0;
  for (let k = 1; k < f.length; k++) if (f[k] >= lo && f[k] < hi) s += p[k] * (f[k] - f[k - 1]);
  return s;
}

// Median frequency: splits the power within [lo, hi] into two equal halves.
export function medianFrequency({ f, p }, lo = 0, hi = Infinity) {
  let total = 0; for (let k = 0; k < f.length; k++) if (f[k] >= lo && f[k] <= hi) total += p[k];
  let acc = 0; for (let k = 0; k < f.length; k++) { if (f[k] < lo || f[k] > hi) continue; acc += p[k]; if (acc >= total / 2) return f[k]; }
  return NaN;
}
export function meanFrequency({ f, p }, lo = 0, hi = Infinity) {
  let num = 0, den = 0; for (let k = 0; k < f.length; k++) if (f[k] >= lo && f[k] <= hi) { num += f[k] * p[k]; den += p[k]; }
  return den > 0 ? num / den : NaN;
}
export function peakFrequency({ f, p }, lo, hi) {
  let best = NaN, val = -1; for (let k = 0; k < f.length; k++) if (f[k] >= lo && f[k] <= hi && p[k] > val) { val = p[k]; best = f[k]; }
  return best;
}
