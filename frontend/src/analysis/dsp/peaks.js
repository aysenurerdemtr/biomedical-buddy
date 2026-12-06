// Peak detection: local maxima above a height threshold, at least `distance` samples apart.
// When two candidates are closer than `distance`, the larger one wins (like scipy.signal.find_peaks).
export function findPeaks(x, { height = -Infinity, distance = 1 } = {}) {
  const cand = [];
  for (let i = 1; i < x.length - 1; i++) if (x[i] > height && x[i] >= x[i - 1] && x[i] > x[i + 1]) cand.push(i);
  cand.sort((a, b) => x[b] - x[a]);
  const taken = new Uint8Array(x.length), out = [];
  for (const i of cand) {
    let ok = true;
    for (let j = Math.max(0, i - distance + 1); j < Math.min(x.length, i + distance); j++) if (taken[j]) { ok = false; break; }
    if (ok) { taken[i] = 1; out.push(i); }
  }
  return out.sort((a, b) => a - b);
}

export function percentile(x, q) {
  const s = Float64Array.from(x).sort();
  if (!s.length) return NaN;
  const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
