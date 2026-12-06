// Checks the browser signal engine against signals whose answer is known in advance.
// Run: node scripts/verify-dsp.mjs   (exit code 1 if any check fails)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { bandpass, notch, lowpass, movingRms, std, mean } from '../frontend/src/analysis/dsp/filters.js';
import { welch, bandPower, medianFrequency, meanFrequency, peakFrequency } from '../frontend/src/analysis/dsp/spectrum.js';
import { findPeaks } from '../frontend/src/analysis/dsp/peaks.js';
import { parseSignalText, cleanSamples } from '../frontend/src/analysis/dsp/csv.js';
import { processSignal } from '../frontend/src/analysis/modalities.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0, passed = 0;
const check = (name, ok, detail = '') => { if (ok) passed++; else failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const sine = (fs, sec, f, a = 1, ph = 0) => Float64Array.from({ length: Math.round(fs * sec) }, (_, i) => a * Math.sin(2 * Math.PI * f * i / fs + ph));
const add = (...xs) => Float64Array.from(xs[0], (_, i) => xs.reduce((s, x) => s + x[i], 0));
const rmsMid = (x) => { const a = Math.floor(x.length * 0.2), b = Math.floor(x.length * 0.8); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const db = (r) => 20 * Math.log10(r);
let seed = 7; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

// Filters
{
  const fs = 1000, x50 = sine(fs, 4, 50), x10 = sine(fs, 4, 10);
  const r50 = rmsMid(notch(x50, fs, 50)) / rmsMid(x50), r10 = rmsMid(notch(x10, fs, 50)) / rmsMid(x10);
  check('50 Hz notch removes 50 Hz', db(r50) < -30, `${db(r50).toFixed(1)} dB`);
  check('50 Hz notch keeps 10 Hz', Math.abs(r10 - 1) < 0.01, `gain ${r10.toFixed(4)}`);
  const r60 = rmsMid(notch(sine(fs, 4, 60), fs, 60)) / rmsMid(sine(fs, 4, 60));
  check('60 Hz notch removes 60 Hz', db(r60) < -30, `${db(r60).toFixed(1)} dB`);
  const g = (f) => rmsMid(bandpass(sine(fs, 4, f), fs, 20, 450)) / rmsMid(sine(fs, 4, f));
  check('20-450 Hz band-pass passes 100 Hz', Math.abs(g(100) - 1) < 0.02, `gain ${g(100).toFixed(4)}`);
  check('20-450 Hz band-pass attenuates 2 Hz', db(g(2)) < -60, `${db(g(2)).toFixed(1)} dB`);
  // Zero-phase filtfilt of a 4th-order Butterworth gives -6 dB at the cut-off (squared magnitude).
  check('band-pass corner is -6 dB (zero phase)', Math.abs(db(g(20)) + 6.02) < 0.5, `${db(g(20)).toFixed(2)} dB at 20 Hz`);
  const lp = rmsMid(lowpass(sine(fs, 4, 200), fs, 40)) / rmsMid(sine(fs, 4, 200));
  check('40 Hz low-pass attenuates 200 Hz', db(lp) < -50, `${db(lp).toFixed(1)} dB`);
  // Phase: zero-phase filtering must not shift a 10 Hz sine inside the pass band.
  const y = bandpass(x10, fs, 0.5, 40); let lag = 0, best = -Infinity;
  for (let L = -20; L <= 20; L++) { let s = 0; for (let i = 500; i < 3500; i++) s += x10[i] * y[i + L]; if (s > best) { best = s; lag = L; } }
  check('filtfilt has zero phase lag', lag === 0, `lag ${lag} samples`);
  const r = movingRms(sine(fs, 2, 50, 2), 200);
  check('moving RMS of a 2.0 amplitude sine is 1.414', Math.abs(r[1000] - Math.SQRT2) < 0.01, r[1000].toFixed(4));
}

// Spectrum
{
  const fs = 250, x = add(sine(fs, 20, 10, 2), sine(fs, 20, 22, 1));
  const s = welch(x, fs, 512);
  check('Welch peak at 10 Hz', Math.abs(peakFrequency(s, 1, 40) - 10) <= fs / s.segment, `${peakFrequency(s, 1, 40).toFixed(2)} Hz`);
  const total = bandPower(s, 0, fs / 2), variance = std(x) ** 2;
  check('Welch power equals signal variance (Parseval)', Math.abs(total / variance - 1) < 0.03, `ratio ${(total / variance).toFixed(4)}`);
  const alpha = bandPower(s, 8, 13), beta = bandPower(s, 13, 30);
  check('band power ratio of 2:1 amplitudes is 4:1', Math.abs(alpha / beta - 4) < 0.2, `${(alpha / beta).toFixed(3)}`);
  const fs2 = 1000, n = fs2 * 10, w = Float64Array.from({ length: n }, gauss);
  const band = bandpass(w, fs2, 20, 450), s2 = welch(band, fs2, 1024);
  const mdf = medianFrequency(s2, 20, 450), mnf = meanFrequency(s2, 20, 450);
  check('median frequency of band-limited white noise near 235 Hz', Math.abs(mdf - 235) < 15, `${mdf.toFixed(1)} Hz`);
  check('mean frequency of band-limited white noise near 235 Hz', Math.abs(mnf - 235) < 15, `${mnf.toFixed(1)} Hz`);
}

// Peaks
{
  const fs = 250, n = fs * 10, x = new Float64Array(n), truth = [];
  for (let t = 0.4; t < 10; t += 0.8) { const i = Math.round(t * fs); truth.push(i); for (let k = -5; k <= 5; k++) if (i + k >= 0 && i + k < n) x[i + k] += Math.exp(-(k * k) / 4); }
  for (let i = 0; i < n; i++) x[i] += 0.05 * gauss();
  const p = findPeaks(x, { height: 0.5, distance: Math.round(0.3 * fs) });
  check('findPeaks finds every synthetic beat', p.length === truth.length && p.every((v, i) => Math.abs(v - truth[i]) <= 2), `${p.length}/${truth.length}`);
}

// Bundled sample files: sampling rate is inferred from the time column.
{
  const expect = { 'synthetic_ecg.csv': 250, 'synthetic_emg.csv': 1000, 'synthetic_eeg.csv': 250, 'synthetic_ppg.csv': 100, 'synthetic_respiration.csv': 25, 'synthetic_eda.csv': 16 };
  for (const [file, fs] of Object.entries(expect)) {
    const parsed = parseSignalText(readFileSync(join(root, 'sample-data', file), 'utf8'));
    check(`${file} sampling rate ${fs} Hz`, parsed.inferredFs === fs && parsed.columns.length === 1, `${parsed.inferredFs} Hz, ${parsed.rows} rows, column ${parsed.columns[0].name}`);
  }
  check('mean of empty input is 0', mean([]) === 0);
}

// Modality pipelines on signals with a known answer
{
  const fs = 250, n = fs * 30, ecg = new Float64Array(n);
  for (let t = 0.5; t < 30; t += 1.0) { const c = Math.round(t * fs); for (let k = -8; k <= 8; k++) if (c + k >= 0 && c + k < n) ecg[c + k] += 1.2 * Math.exp(-(k * k) / 3); }
  for (let i = 0; i < n; i++) ecg[i] += 0.3 * Math.sin(2 * Math.PI * 50 * i / fs) + 0.15 * Math.sin(2 * Math.PI * 0.2 * i / fs) + 0.02 * gauss();
  const e = processSignal('ECG', { values: ecg }, fs, { notch: 50 }), hr = e.metrics.find((m) => m.id === 'hr').value;
  check('ECG pipeline: 60 bpm synthetic beats with 50 Hz hum and drift', Math.abs(hr - 60) < 0.5 && e.metrics[0].value === 30, `${hr} bpm, ${e.metrics[0].value} beats`);
  const fsR = 25, resp = sine(fsR, 60, 0.25, 1);
  const rr = processSignal('RESP', { values: resp }, fsR).metrics.find((m) => m.id === 'rr').value;
  check('Respiration pipeline: 0.25 Hz breathing is 15 breaths/min', Math.abs(rr - 15) < 0.3, `${rr}`);
  const eeg = add(sine(250, 20, 10, 20), Float64Array.from({ length: 5000 }, () => 2 * gauss()));
  const ee = processSignal('EEG', { values: eeg }, 250);
  check('EEG pipeline: 10 Hz rhythm gives alpha-dominant power and 10 Hz peak', ee.bands[2].relative > 0.8 && Math.abs(ee.metrics.find((m) => m.id === 'paf').value - 10) <= 0.5, `alpha ${(100 * ee.bands[2].relative).toFixed(1)} %`);
  const emg = add(Float64Array.from({ length: 5000 }, gauss), sine(1000, 5, 50, 3));
  const on = processSignal('EMG', { values: emg }, 1000, { notch: 50 }).metrics.find((m) => m.id === 'rms').value;
  const off = processSignal('EMG', { values: emg }, 1000, { notch: 0 }).metrics.find((m) => m.id === 'rms').value;
  check('EMG notch toggle: 50 Hz hum inflates RMS only when the notch is off', off > on * 1.5, `RMS ${on} with notch, ${off} without`);
  const demo = (f, m) => { const p = parseSignalText(readFileSync(join(root, 'sample-data', f), 'utf8')); return processSignal(m, cleanSamples(p.columns[0].values), p.inferredFs, { notch: 50 }); };
  const hrDemo = demo('synthetic_ecg.csv', 'ECG').metrics.find((m) => m.id === 'hr').value, prDemo = demo('synthetic_ppg.csv', 'PPG').metrics.find((m) => m.id === 'pr').value;
  check('Demo ECG and demo PPG rates agree within 2 bpm', Math.abs(hrDemo - prDemo) < 2, `ECG ${hrDemo}, PPG ${prDemo}`);
  for (const [f, m] of [['synthetic_emg.csv', 'EMG'], ['synthetic_eda.csv', 'EDA'], ['synthetic_respiration.csv', 'RESP'], ['synthetic_eeg.csv', 'EEG']]) {
    const res = demo(f, m); check(`Demo ${m} produces finite metrics`, res.metrics.every((x) => x.value === null || Number.isFinite(x.value)) && res.metrics.filter((x) => x.value !== null).length >= 4);
  }
}

export const results = { passed, failed };
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
}
