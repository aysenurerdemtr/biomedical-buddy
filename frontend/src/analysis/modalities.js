// Modality definitions and in-browser processing for the unified analysis workspace.
//
// Every number shown in the workspace is computed here from the samples that were loaded: the bundled
// synthetic demo files or a file the user picked. Nothing is looked up or invented. Where a measurement
// needs hardware that a single waveform cannot provide (SpO2, VO2) the workspace says so instead of
// estimating it. These are research/education estimates, not clinical measurements.
import { bandpass, lowpass, notch as notchFilter, movingRms, movingAverage, mean, std, detrendMean } from './dsp/filters.js';
import { welch, bandPower, medianFrequency, meanFrequency, peakFrequency } from './dsp/spectrum.js';
import { findPeaks, percentile } from './dsp/peaks.js';

export const MODALITY_IDS = ['EMG', 'ECG', 'EEG', 'PPG', 'EDA', 'RESP'];

export const MODALITIES = {
  EMG: {
    id: 'EMG', label: 'EMG', full: 'Electromyography', color: '#e0a25a', unit: 'mV', defaultFs: 1000,
    demo: 'synthetic_emg.csv', band: [20, 450], notch: true,
    filterText: (fs) => `4th-order Butterworth band-pass ${20}-${Math.min(450, Math.floor(fs * 0.45))} Hz, zero phase`,
    about: 'Electrical activity of skeletal muscle recorded with surface electrodes over the muscle belly.',
  },
  ECG: {
    id: 'ECG', label: 'ECG', full: 'Electrocardiography', color: '#ef7d86', unit: 'mV', defaultFs: 250,
    demo: 'synthetic_ecg.csv', band: [0.5, 40], notch: true,
    filterText: () => '4th-order Butterworth band-pass 0.5-40 Hz, zero phase',
    about: 'Electrical activity of the heart. Beat timing comes from detected R peaks.',
  },
  EEG: {
    id: 'EEG', label: 'EEG', full: 'Electroencephalography', color: '#a493f0', unit: 'µV', defaultFs: 250,
    demo: 'synthetic_eeg.csv', band: [0.5, 45], notch: true,
    filterText: (fs) => `4th-order Butterworth band-pass 0.5-${Math.min(45, Math.floor(fs * 0.45))} Hz, zero phase`,
    about: 'Scalp electrical potentials. This workspace analyses one channel; the full multi-channel pipeline is Neurobuddy.',
  },
  PPG: {
    id: 'PPG', label: 'PPG', full: 'Photoplethysmography', color: '#6fa8e6', unit: 'a.u.', defaultFs: 100,
    demo: 'synthetic_ppg.csv', band: [0.5, 8], notch: false,
    filterText: () => '4th-order Butterworth band-pass 0.5-8 Hz, zero phase',
    about: 'Optical pulse waveform from a wrist, finger or ear sensor. Pulse timing comes from detected pulse peaks.',
  },
  EDA: {
    id: 'EDA', label: 'EDA', full: 'Electrodermal activity', color: '#c993d2', unit: 'µS', defaultFs: 16,
    demo: 'synthetic_eda.csv', band: [0, 1], notch: false,
    filterText: () => '4th-order Butterworth low-pass 1 Hz; tonic level = 0.05 Hz low-pass',
    about: 'Skin conductance. It reflects sweat-gland activity linked to sympathetic arousal; it is not a direct stress measurement.',
  },
  RESP: {
    id: 'RESP', label: 'Respiration', full: 'Respiratory effort', color: '#5fc4ad', unit: 'a.u.', defaultFs: 25,
    demo: 'synthetic_respiration.csv', band: [0.1, 1], notch: false,
    filterText: () => '4th-order Butterworth band-pass 0.1-1 Hz, zero phase',
    about: 'Chest or abdominal movement from a respiration belt. Breaths come from detected inspiration peaks.',
  },
};

export const PROVENANCE = {
  demo: { id: 'demo', label: 'DEMO · synthetic', tone: 'demo', text: 'Bundled synthetic recording generated for demonstration. Not from a person.' },
  file: { id: 'file', label: 'YOUR FILE · browser estimate', tone: 'file', text: 'Computed in this browser from the file you loaded. Nothing was uploaded.' },
  backend: { id: 'backend', label: 'YOUR FILE · backend prototype', tone: 'backend', text: 'Returned by the Biomedical Buddy FastAPI prototype (/api/v1/analyze).' },
};

const r = (v, d = 2) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const metric = (id, label, value, unit = '', note = '', digits = 2) => ({ id, label, value: r(value, digits), unit, note });

// Down-sample for plotting: keeps min/max per bucket so spikes stay visible.
export function decimate(x, fs, maxPoints = 1600, t0 = 0) {
  const n = x.length;
  if (n <= maxPoints) return Array.from(x, (v, i) => ({ t: t0 + i / fs, v }));
  const bucket = Math.ceil(n / (maxPoints / 2)), out = [];
  for (let s = 0; s < n; s += bucket) {
    let lo = s, hi = s;
    for (let i = s; i < Math.min(n, s + bucket); i++) { if (x[i] < x[lo]) lo = i; if (x[i] > x[hi]) hi = i; }
    const [a, b] = lo < hi ? [lo, hi] : [hi, lo];
    out.push({ t: t0 + a / fs, v: x[a] });
    if (b !== a) out.push({ t: t0 + b / fs, v: x[b] });
  }
  return out;
}

function qualityChecks(x, fs, mod, dropped) {
  const q = [];
  const dur = x.length / fs;
  if (dropped) q.push({ level: 'warn', text: `${dropped} non-numeric or missing samples were removed.` });
  const minDur = { EMG: 1, ECG: 10, EEG: 4, PPG: 10, EDA: 20, RESP: 20 }[mod.id];
  if (dur < minDur) q.push({ level: 'warn', text: `Recording is ${dur.toFixed(1)} s. At least ${minDur} s is recommended for ${mod.label} features.` });
  const sd = std(x);
  if (!(sd > 0)) q.push({ level: 'bad', text: 'The signal is flat (no variation). Check the sensor contact or the selected column.' });
  if (sd > 0) {
    const max = Math.max(...x), min = Math.min(...x);
    let atEdge = 0; for (const v of x) if (v >= max - 1e-12 || v <= min + 1e-12) atEdge++;
    if (atEdge / x.length > 0.01) q.push({ level: 'warn', text: `${(100 * atEdge / x.length).toFixed(1)} % of samples sit at the minimum or maximum value, which can indicate clipping.` });
  }
  const minFs = { EMG: 1000, ECG: 250, EEG: 128, PPG: 25, EDA: 4, RESP: 10 }[mod.id];
  if (fs < minFs) q.push({ level: 'warn', text: `Sampling rate ${fs} Hz is below the ${minFs} Hz usually recommended for ${mod.label}.` });
  if (!q.length) q.push({ level: 'ok', text: 'No problems found by the automatic checks (duration, flat line, clipping, sampling rate).' });
  return q;
}

const intervalStats = (idx, fs) => {
  const iv = []; for (let i = 1; i < idx.length; i++) iv.push((idx[i] - idx[i - 1]) / fs);
  const m = iv.length ? mean(iv) : NaN, sd = iv.length > 1 ? std(iv) : NaN;
  let ss = 0; for (let i = 1; i < iv.length; i++) ss += (iv[i] - iv[i - 1]) ** 2;
  const rmssd = iv.length > 2 ? Math.sqrt(ss / (iv.length - 1)) : NaN;
  return { iv, mean: m, sd, rmssd };
};

// options: { notch: 0 | 50 | 60 }
export function processSignal(modId, input, fs, options = {}) {
  const mod = MODALITIES[modId];
  const { values: raw, dropped = 0 } = input;
  if (!mod) throw new Error(`Unknown modality ${modId}`);
  if (!raw || raw.length < 16) throw new Error('The signal has too few samples to analyse.');
  if (!(fs > 0)) throw new Error('Enter a valid sampling rate.');
  const notchHz = mod.notch ? (options.notch ?? 50) : 0;
  const notchApplied = notchHz > 0 && notchHz < fs / 2 * 0.98;
  let x = detrendMean(raw);
  if (notchApplied) x = notchFilter(x, fs, notchHz);
  const steps = [];
  steps.push('Mean removed');
  if (mod.notch) steps.push(notchApplied ? `${notchHz} Hz notch (mains interference)` : notchHz ? `${notchHz} Hz notch skipped: above the Nyquist frequency` : 'Notch filter off');
  steps.push(mod.filterText(fs));

  const out = { modality: modId, fs, samples: raw.length, duration: raw.length / fs, steps, notchHz: notchApplied ? notchHz : 0, metrics: [], events: [], extraTraces: {}, spectrum: null, bands: null, notes: [] };
  const quality = qualityChecks(raw, fs, mod, dropped);

  if (modId === 'EMG') {
    const hi = Math.min(450, fs * 0.45);
    const y = bandpass(x, fs, 20, hi);
    const env = movingRms(y, Math.max(3, Math.round(0.1 * fs)));
    const abs = y.map(Math.abs);
    let wl = 0, zc = 0; for (let i = 1; i < y.length; i++) { wl += Math.abs(y[i] - y[i - 1]); if (y[i] * y[i - 1] < 0) zc++; }
    const s = welch(y, fs, Math.min(1024, 2 ** Math.floor(Math.log2(y.length))));
    const floor = percentile(env, 0.1), peak = Math.max(...env);
    const threshold = floor + 0.2 * (peak - floor);
    let active = 0; for (const v of env) if (v > threshold) active++;
    const onsets = []; for (let i = 1; i < env.length; i++) if (env[i] > threshold && env[i - 1] <= threshold) onsets.push(i);
    out.metrics = [
      metric('rms', 'RMS amplitude', Math.sqrt(mean(y.map((v) => v * v))), mod.unit, 'Root mean square of the filtered signal', 4),
      metric('mav', 'Mean absolute value', mean(abs), mod.unit, '', 4),
      metric('iemg', 'Integrated EMG', mean(abs) * y.length / fs, `${mod.unit}·s`, 'Sum of |x| × sample period', 4),
      metric('wl', 'Waveform length', wl, mod.unit, 'Cumulative absolute change', 2),
      metric('zc', 'Zero crossings', zc, '', '', 0),
      metric('mdf', 'Median frequency', medianFrequency(s, 20, hi), 'Hz', 'Welch PSD; splits power in half', 1),
      metric('mnf', 'Mean frequency', meanFrequency(s, 20, hi), 'Hz', 'Power-weighted mean frequency', 1),
      metric('peakenv', 'Peak RMS envelope', peak, mod.unit, '100 ms moving RMS', 4),
      metric('active', 'Time above activation threshold', 100 * active / env.length, '%', 'Threshold = floor + 20 % of envelope range (estimate)', 1),
      metric('bursts', 'Activation bursts', onsets.length, '', 'Envelope threshold crossings (estimate)', 0),
    ];
    out.filtered = y; out.extraTraces.envelope = env; out.spectrum = s; out.spectrumRange = [0, Math.min(fs / 2, 500)];
    out.events = onsets.map((i) => ({ t: i / fs, label: 'onset' }));
    out.threshold = threshold;
  }

  if (modId === 'ECG') {
    const y = bandpass(x, fs, 0.5, Math.min(40, fs * 0.45));
    // Pan-Tompkins style: derivative, squaring, 150 ms moving integration, then peak search on the filtered trace.
    const d = new Float64Array(y.length); for (let i = 1; i < y.length; i++) d[i] = (y[i] - y[i - 1]) * fs;
    const integ = movingAverage(d.map((v) => v * v), Math.max(3, Math.round(0.15 * fs)));
    const cand = findPeaks(integ, { height: 0.3 * percentile(integ, 0.99), distance: Math.round(0.3 * fs) });
    const win = Math.round(0.08 * fs), sign = Math.abs(percentile(y, 0.995)) >= Math.abs(percentile(y, 0.005)) ? 1 : -1;
    const rpk = cand.map((c) => { let best = c; for (let i = Math.max(0, c - win); i < Math.min(y.length, c + win); i++) if (sign * y[i] > sign * y[best]) best = i; return best; })
      .filter((v, i, a) => i === 0 || v - a[i - 1] > 0.25 * fs);
    const st = intervalStats(rpk, fs);
    out.metrics = [
      metric('beats', 'Detected beats', rpk.length, '', 'R peaks', 0),
      metric('hr', 'Mean heart rate', 60 / st.mean, 'bpm', 'From mean RR interval', 1),
      metric('rr', 'Mean RR interval', st.mean * 1000, 'ms', '', 0),
      metric('sdnn', 'SDNN', st.sd * 1000, 'ms', 'Short-recording estimate', 1),
      metric('rmssd', 'RMSSD', st.rmssd * 1000, 'ms', 'Short-recording estimate', 1),
      metric('hrmin', 'Min / max instantaneous HR', st.iv.length ? 60 / Math.max(...st.iv) : NaN, 'bpm', st.iv.length ? `max ${(60 / Math.min(...st.iv)).toFixed(1)} bpm` : '', 1),
    ];
    if (out.duration < 120) out.notes.push('HRV values from recordings shorter than 2 to 5 minutes are indicative only and are not comparable to standard short-term HRV norms.');
    out.notes.push('Rhythm or waveform interpretation (arrhythmia, ST changes, intervals) is not performed.');
    out.filtered = y; out.events = rpk.map((i) => ({ t: i / fs, label: 'R' }));
    out.series = st.iv.map((v, i) => ({ t: rpk[i + 1] / fs, v: 60 / v })); out.seriesLabel = 'Instantaneous heart rate (bpm)';
  }

  if (modId === 'EEG') {
    const hi = Math.min(45, fs * 0.45);
    const y = bandpass(x, fs, 0.5, hi);
    const s = welch(y, fs, Math.min(2 ** Math.round(Math.log2(fs * 2)), 2 ** Math.floor(Math.log2(y.length))));
    const B = [['delta', 'Delta', 1, 4], ['theta', 'Theta', 4, 8], ['alpha', 'Alpha', 8, 13], ['beta', 'Beta', 13, 30], ['gamma', 'Low gamma', 30, Math.min(45, hi)]];
    const pw = B.map(([id, label, lo, h]) => ({ id, label, lo, hi: h, power: bandPower(s, lo, h) }));
    const total = pw.reduce((a, b) => a + b.power, 0);
    pw.forEach((b) => { b.relative = total > 0 ? b.power / total : 0; });
    out.metrics = [
      ...pw.map((b) => metric(`${b.id}_rel`, `${b.label} relative power`, 100 * b.relative, '%', `${b.lo}-${b.hi} Hz`, 1)),
      metric('paf', 'Peak alpha frequency', peakFrequency(s, 8, 13), 'Hz', 'Largest PSD value in 8-13 Hz', 2),
      metric('ab', 'Alpha / beta ratio', pw[2].power / pw[3].power, '', 'Ratio of band powers', 2),
      metric('total', 'Total power 1-45 Hz', total, `${mod.unit}²`, '', 2),
    ];
    out.bands = pw; out.filtered = y; out.spectrum = s; out.spectrumRange = [0, Math.min(50, fs / 2)];
    out.notes.push('Single-channel estimate. Montage, reference, artifact rejection and event-related analysis are handled in Neurobuddy.');
    out.notes.push('Band ratios are descriptive. They are not measures of attention, concentration or any mental state.');
  }

  if (modId === 'PPG') {
    const y = bandpass(x, fs, 0.5, Math.min(8, fs * 0.45));
    const pk = findPeaks(y, { height: percentile(y, 0.6), distance: Math.round(0.33 * fs) });
    const st = intervalStats(pk, fs);
    const amps = pk.map((i) => y[i]);
    out.metrics = [
      metric('pulses', 'Detected pulses', pk.length, '', 'Systolic peaks', 0),
      metric('pr', 'Mean pulse rate', 60 / st.mean, 'bpm', 'From mean inter-beat interval', 1),
      metric('ibi', 'Mean inter-beat interval', st.mean * 1000, 'ms', '', 0),
      metric('ibisd', 'IBI standard deviation', st.sd * 1000, 'ms', 'Pulse-rate variability, short-recording estimate', 1),
      metric('amp', 'Mean pulse amplitude', mean(amps), mod.unit, 'Filtered waveform, relative units', 3),
    ];
    out.notes.push('SpO₂ is not calculated. It needs a calibrated pulse oximeter with red and infrared channels, which a single PPG waveform does not provide.');
    out.notes.push('PPG pulse rate can differ from ECG heart rate during motion, poor contact or low perfusion.');
    out.filtered = y; out.events = pk.map((i) => ({ t: i / fs, label: 'pulse' }));
    out.series = st.iv.map((v, i) => ({ t: pk[i + 1] / fs, v: 60 / v })); out.seriesLabel = 'Instantaneous pulse rate (bpm)';
  }

  if (modId === 'EDA') {
    const y = lowpass(Float64Array.from(raw), fs, Math.min(1, fs * 0.45));
    const tonic = lowpass(y, fs, 0.05);
    const phasic = y.map((v, i) => v - tonic[i]);
    const scr = findPeaks(phasic, { height: 0.01, distance: Math.round(1 * fs) });
    const minutes = out.duration / 60;
    out.metrics = [
      metric('scl', 'Mean skin conductance level', mean(tonic), mod.unit, 'Tonic component (0.05 Hz low-pass)', 3),
      metric('scr', 'Skin conductance responses', scr.length, '', 'Phasic peaks above 0.01 µS', 0),
      metric('scrrate', 'Response rate', scr.length / minutes, 'per min', '', 2),
      metric('scramp', 'Mean response amplitude', scr.length ? mean(scr.map((i) => phasic[i])) : NaN, mod.unit, '', 3),
      metric('range', 'Conductance range', Math.max(...y) - Math.min(...y), mod.unit, '', 3),
    ];
    out.notes.push('EDA reflects sweat-gland activity linked to sympathetic arousal. It is not a direct measurement of stress or emotion; temperature, movement and hydration also change it.');
    out.filtered = y; out.extraTraces.tonic = tonic; out.events = scr.map((i) => ({ t: i / fs, label: 'SCR' }));
  }

  if (modId === 'RESP') {
    const y = bandpass(x, fs, 0.1, Math.min(1, fs * 0.45));
    const pk = findPeaks(y, { height: percentile(y, 0.55), distance: Math.round(1.5 * fs) });
    const st = intervalStats(pk, fs);
    out.metrics = [
      metric('breaths', 'Detected breaths', pk.length, '', 'Inspiration peaks', 0),
      metric('rr', 'Respiratory rate', 60 / st.mean, 'breaths/min', 'From mean breath interval', 1),
      metric('bi', 'Mean breath interval', st.mean, 's', '', 2),
      metric('bisd', 'Breath interval variability (SD)', st.sd, 's', '', 2),
      metric('amp', 'Mean breath amplitude', pk.length ? mean(pk.map((i) => y[i])) : NaN, mod.unit, 'Relative units', 3),
    ];
    out.notes.push('VO₂ and oxygen uptake are not estimated. They need gas-exchange (metabolic cart) measurements, not a respiration belt.');
    out.filtered = y; out.events = pk.map((i) => ({ t: i / fs, label: 'breath' }));
  }

  out.quality = quality;
  out.raw = raw;
  return out;
}

// Flatten a result into rows for CSV/JSON export.
export function resultRows(result, provenance, context = {}) {
  return result.metrics.map((m) => ({
    modality: result.modality, metric: m.label, value: m.value, unit: m.unit, note: m.note,
    source: PROVENANCE[provenance]?.label || provenance, file: context.file || '', structure: context.structure || '',
    sampling_rate_hz: result.fs, duration_s: Number(result.duration.toFixed(2)), notch_hz: result.notchHz || 0,
  }));
}
