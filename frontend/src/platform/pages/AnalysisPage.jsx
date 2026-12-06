import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileUp, FlaskConical, Info, Loader2, Server, XCircle } from 'lucide-react';
import { MODALITIES, MODALITY_IDS, PROVENANCE, decimate, processSignal, resultRows } from '../../analysis/modalities';
import { parseSignalText, cleanSamples } from '../../analysis/dsp/csv';
import { structureByKey, structuresFor } from '../mappings';
import { usePlatform } from '../PlatformContext';
import { MetricGrid, ProvenanceBadge, SignalPlot, downloadFile, toCsv } from '../ui';

// Bundled synthetic recordings (sample-data/*.csv), fetched only when a demo is opened.
const DEMO_FILES = import.meta.glob('../../../../sample-data/*.csv', { query: '?raw', import: 'default' });
const loadDemo = async (name) => { const key = Object.keys(DEMO_FILES).find((k) => k.endsWith(`/${name}`)); if (!key) throw new Error(`Demo file ${name} is missing.`); return DEMO_FILES[key](); };
const NEUROBUDDY_URL = 'https://coach-production-0eb4e039.up.railway.app/#library';
const MAX_WINDOW_S = { EMG: 5, ECG: 10, EEG: 10, PPG: 10, EDA: 60, RESP: 60 };

export default function AnalysisPage({ param, onParam, onNavigate }) {
  const modId = MODALITY_IDS.includes(param) ? param : 'EMG';
  const mod = MODALITIES[modId];
  const { structure, setStructure, recordResult, notch, setNotch } = usePlatform();
  const [source, setSource] = useState({ kind: 'demo' }); // demo | file
  const [parsed, setParsed] = useState(null);
  const [column, setColumn] = useState(0);
  const [fs, setFs] = useState(mod.defaultFs);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [backend, setBackend] = useState({ state: 'idle' });
  const [windowStart, setWindowStart] = useState(0);
  const fileRef = useRef(null);
  const fileObj = useRef(null);

  const linked = structureByKey(structure);
  const linkedOptions = structuresFor(modId);
  const linkedHere = linked && linked.modalities.includes(modId) ? linked : null;

  // Switching modality starts from that modality's demo recording.
  useEffect(() => { setSource({ kind: 'demo' }); setBackend({ state: 'idle' }); setWindowStart(0); }, [modId]);

  useEffect(() => {
    if (source.kind !== 'demo') return;
    let alive = true;
    setBusy(true); setError('');
    loadDemo(mod.demo).then((text) => { if (!alive) return; const p = parseSignalText(text); setParsed({ ...p, name: mod.demo }); setColumn(0); setFs(p.inferredFs || mod.defaultFs); })
      .catch((e) => alive && setError(e.message)).finally(() => alive && setBusy(false));
    return () => { alive = false; };
  }, [source, mod]);

  const onFile = async (file) => {
    if (!file) return;
    setError(''); setBackend({ state: 'idle' }); setWindowStart(0);
    if (file.size > 50 * 1024 * 1024) { setError('Files over 50 MB are not processed in the browser.'); return; }
    try {
      const p = parseSignalText(await file.text());
      fileObj.current = file;
      setParsed({ ...p, name: file.name });
      setColumn(0); setFs(p.inferredFs || mod.defaultFs); setSource({ kind: 'file', name: file.name });
    } catch (e) { setError(`${file.name}: ${e.message} Only numeric CSV or TXT files are read in the browser. EDF/BDF EEG files go to Neurobuddy.`); }
  };

  const result = useMemo(() => {
    if (!parsed || !parsed.columns[column]) return null;
    try { return processSignal(modId, cleanSamples(parsed.columns[column].values), Number(fs), { notch }); }
    catch (e) { return { error: e.message }; }
  }, [parsed, column, fs, notch, modId]);

  const provenance = source.kind === 'demo' ? 'demo' : 'file';
  useEffect(() => {
    if (!result || result.error) return;
    recordResult(modId, { modality: modId, provenance, file: parsed?.name, structure: linkedHere?.label || '', metrics: result.metrics, quality: result.quality, notes: result.notes, steps: result.steps, fs: result.fs, duration: result.duration, notchHz: result.notchHz, rows: resultRows(result, provenance, { file: parsed?.name, structure: linkedHere?.label }) });
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const winLen = Math.min(MAX_WINDOW_S[modId], result?.duration || 0);
  const maxStart = Math.max(0, (result?.duration || 0) - winLen);
  const start = Math.min(windowStart, maxStart);
  const xRange = result && !result.error ? [start, start + winLen] : undefined;
  const slice = (arr) => { if (!arr) return []; const a = Math.floor(start * result.fs), b = Math.min(arr.length, Math.ceil((start + winLen) * result.fs) + 1); return decimate(arr.subarray ? arr.subarray(a, b) : arr.slice(a, b), result.fs, 1600, a / result.fs); };

  const sendToBackend = async () => {
    if (!fileObj.current) return;
    setBackend({ state: 'busy' });
    try {
      const form = new FormData();
      form.append('signal_type', modId); form.append('sampling_rate_hz', String(fs)); form.append('file', fileObj.current);
      if (parsed?.columns[column]?.name && !/^column_\d+$/.test(parsed.columns[column].name)) form.append('channel', parsed.columns[column].name);
      const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const res = await fetch(`${base}/api/v1/analyze`, { method: 'POST', body: form });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.detail || `The backend answered HTTP ${res.status}.`);
      setBackend({ state: 'done', data: payload.analysis });
    } catch (e) {
      setBackend({ state: 'error', message: e.message === 'Failed to fetch' ? 'The FastAPI prototype is not reachable. It runs locally on port 8000 (see the README) and is not part of the hosted site.' : e.message });
    }
  };

  const exportResult = (kind) => {
    if (!result || result.error) return;
    const rows = resultRows(result, provenance, { file: parsed?.name, structure: linkedHere?.label });
    const base = `biomedical-buddy_${modId.toLowerCase()}_${provenance}`;
    if (kind === 'csv') downloadFile(`${base}.csv`, toCsv(rows), 'text/csv');
    else downloadFile(`${base}.json`, JSON.stringify({ generated: new Date().toISOString(), source: PROVENANCE[provenance].label, file: parsed?.name, structure: linkedHere?.label || null, sampling_rate_hz: result.fs, duration_s: result.duration, processing: result.steps, metrics: result.metrics, quality: result.quality, notes: result.notes, disclaimer: 'Research and education estimate. Not a medical interpretation.' }, null, 2), 'application/json');
  };

  return <div className="bbp-page bbp-analysis">
    <div className="page-title-row">
      <div>
        <div className="eyebrow">UNIFIED ANALYSIS WORKSPACE</div>
        <h1>Signal analysis</h1>
        <p className="page-subtitle">Six modalities, one workflow: load a recording, check its quality, filter it and extract features. Everything runs in this browser.</p>
      </div>
      <div className="bbp-title-actions">
        <button className="outline-btn" onClick={() => onNavigate('insights')}>Insights & reports <ArrowUpRight size={14} /></button>
      </div>
    </div>

    <div className="bbp-tabs" role="tablist" aria-label="Modality">
      {MODALITY_IDS.map((id) => <button key={id} role="tab" aria-selected={id === modId} className={id === modId ? 'active' : ''} style={{ '--c': MODALITIES[id].color }} onClick={() => onParam(id)}>
        <span className="bbp-tab-dot" /> <b>{MODALITIES[id].label}</b><small>{MODALITIES[id].full}</small>
      </button>)}
    </div>

    <div className="bbp-analysis-grid">
      <aside className="bbp-panel bbp-controls" aria-label="Recording and processing settings">
        <h3>Recording</h3>
        <div className="bbp-seg" role="radiogroup" aria-label="Data source">
          <button role="radio" aria-checked={source.kind === 'demo'} className={source.kind === 'demo' ? 'active' : ''} onClick={() => { setSource({ kind: 'demo' }); setBackend({ state: 'idle' }); }}><FlaskConical size={14} /> Demo</button>
          <button role="radio" aria-checked={source.kind === 'file'} className={source.kind === 'file' ? 'active' : ''} onClick={() => fileRef.current?.click()}><FileUp size={14} /> Your file</button>
        </div>
        <input ref={fileRef} type="file" accept=".csv,.txt" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <p className="bbp-small">{source.kind === 'demo' ? <>Bundled synthetic {mod.label} recording (<code>{mod.demo}</code>).</> : <>File: <b>{source.name}</b>. Read locally, not uploaded.</>}</p>
        <p className="bbp-small muted">CSV or TXT with one numeric column per channel. A <code>time</code>, <code>time_s</code> or <code>time_ms</code> column sets the sampling rate automatically.</p>

        {parsed && parsed.columns.length > 1 && <label className="bbp-field">Channel<select value={column} onChange={(e) => setColumn(Number(e.target.value))}>{parsed.columns.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}</select></label>}
        <label className="bbp-field">Sampling rate (Hz)<input type="number" min="1" step="any" value={fs} onChange={(e) => setFs(e.target.value)} /></label>
        {parsed?.inferredFs && <p className="bbp-small muted">Detected {parsed.inferredFs} Hz from the {parsed.timeColumn} column.</p>}

        <h3>Processing</h3>
        {mod.notch ? <label className="bbp-field">Mains notch filter<select value={notch} onChange={(e) => setNotch(Number(e.target.value))}><option value={50}>50 Hz (Europe, Türkiye, most of the world)</option><option value={60}>60 Hz (Americas, parts of Asia)</option><option value={0}>Off</option></select></label>
          : <p className="bbp-small muted">No mains notch: this modality is low-pass filtered well below 50 Hz.</p>}
        {result && !result.error && <ol className="bbp-steps">{result.steps.map((s) => <li key={s}>{s}</li>)}</ol>}

        <h3>Body site</h3>
        <label className="bbp-field"><span className="sr-only">Linked structure</span><select value={linkedHere?.key || ''} onChange={(e) => setStructure(e.target.value || null)}>
          <option value="">Not linked to a structure</option>
          {linkedOptions.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select></label>
        {linkedHere && <button className="bbp-textlink" onClick={() => onNavigate('anatomy', linkedHere.key)}>Show {linkedHere.label.toLowerCase()} in 3D <ArrowUpRight size={13} /></button>}
        {linkedHere && <p className="bbp-small muted">{linkedHere.placement}</p>}
        {source.kind === 'demo' && linkedHere && <p className="bbp-small muted">The demo signal is synthetic and was not recorded from this site. The link records where you intend to measure.</p>}

        {modId === 'EEG' && <a className="bbp-neuro" href={NEUROBUDDY_URL} target="_blank" rel="noreferrer">Open the full EEG pipeline in Neurobuddy <ArrowUpRight size={14} /></a>}
      </aside>

      <section className="bbp-results" aria-label={`${mod.label} results`}>
        {busy && <div className="bbp-panel bbp-center"><Loader2 className="spin" size={18} /> Loading the recording…</div>}
        {error && <div className="bbp-panel bbp-alert bad"><XCircle size={16} /> {error}</div>}
        {result?.error && <div className="bbp-panel bbp-alert bad"><XCircle size={16} /> {result.error}</div>}
        {result && !result.error && <>
          <div className="bbp-panel bbp-result-head">
            <div><ProvenanceBadge id={provenance} /><h2>{mod.full}</h2><p>{mod.about}</p></div>
            <div className="bbp-facts"><span><b>{result.fs}</b> Hz</span><span><b>{result.duration.toFixed(1)}</b> s</span><span><b>{result.samples.toLocaleString()}</b> samples</span></div>
          </div>

          <div className="bbp-panel">
            <div className="bbp-plot-head"><h3>Raw signal</h3><span>{parsed.columns[column].name}</span></div>
            <SignalPlot series={[{ data: slice(result.raw), color: '#8aa0b8' }]} xRange={xRange} height={130} ariaLabel={`Raw ${mod.label} signal`} />
            <div className="bbp-plot-head"><h3>Filtered{result.extraTraces.envelope ? ' with RMS envelope' : result.extraTraces.tonic ? ' with tonic level' : ''}{result.events.length ? ` and ${result.events[0].label} markers` : ''}</h3><span>{mod.unit}</span></div>
            <SignalPlot series={[{ data: slice(result.filtered), color: mod.color }, ...(result.extraTraces.envelope ? [{ data: slice(result.extraTraces.envelope), color: '#0f2b46', width: 2 }] : []), ...(result.extraTraces.tonic ? [{ data: slice(result.extraTraces.tonic), color: '#0f2b46', width: 2 }] : [])]}
              events={result.events.filter((e) => xRange && e.t >= xRange[0] && e.t <= xRange[1])} threshold={result.threshold} xRange={xRange} height={170} ariaLabel={`Filtered ${mod.label} signal`} />
            {maxStart > 0 && <label className="bbp-window">Window start {start.toFixed(1)} s of {result.duration.toFixed(1)} s<input type="range" min="0" max={maxStart} step={winLen / 20} value={start} onChange={(e) => setWindowStart(Number(e.target.value))} /></label>}
          </div>

          <div className="bbp-panel"><div className="bbp-plot-head"><h3>Features</h3><div className="bbp-export"><button className="outline-btn" onClick={() => exportResult('csv')}>CSV</button><button className="outline-btn" onClick={() => exportResult('json')}>JSON</button></div></div><MetricGrid metrics={result.metrics} /></div>

          <div className="bbp-two">
            {result.spectrum && <div className="bbp-panel"><div className="bbp-plot-head"><h3>Power spectrum (Welch)</h3><span>{result.spectrum.segment}-sample Hann segments</span></div>
              <SignalPlot series={[{ data: Array.from(result.spectrum.f, (f, i) => ({ t: f, v: result.spectrum.p[i] })).filter((p) => p.t > 0 && p.t <= result.spectrumRange[1]), color: mod.color }]} xLabel="Hz" log height={160} ariaLabel="Power spectral density" />
            </div>}
            {result.bands && <div className="bbp-panel"><div className="bbp-plot-head"><h3>Relative band power</h3></div><div className="bbp-bands">{result.bands.map((b) => <div key={b.id}><span>{b.label}<small>{b.lo}-{b.hi} Hz</small></span><i style={{ width: `${Math.max(1, 100 * b.relative)}%`, background: mod.color }} /><b>{(100 * b.relative).toFixed(1)} %</b></div>)}</div></div>}
            {result.series && result.series.length > 1 && <div className="bbp-panel"><div className="bbp-plot-head"><h3>{result.seriesLabel}</h3></div><SignalPlot series={[{ data: result.series, color: mod.color, width: 2 }]} height={160} ariaLabel={result.seriesLabel} /></div>}
            <div className="bbp-panel"><div className="bbp-plot-head"><h3>Signal quality</h3></div>
              <ul className="bbp-quality">{result.quality.map((q, i) => <li key={i} className={q.level}>{q.level === 'ok' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}{q.text}</li>)}</ul>
              {result.notes.length > 0 && <ul className="bbp-notes">{result.notes.map((n, i) => <li key={i}><Info size={14} />{n}</li>)}</ul>}
            </div>
          </div>

          {source.kind === 'file' && <div className="bbp-panel bbp-backend">
            <div className="bbp-plot-head"><h3><Server size={15} /> Backend prototype comparison</h3>{backend.state === 'done' && <ProvenanceBadge id="backend" />}</div>
            <p className="bbp-small muted">Optionally send this file to the existing FastAPI prototype (<code>/api/v1/analyze</code>) to compare its basic features with the browser estimate. It only works while the backend runs locally.</p>
            {backend.state !== 'done' && <button className="outline-btn" disabled={backend.state === 'busy'} onClick={sendToBackend}>{backend.state === 'busy' ? <><Loader2 className="spin" size={14} /> Sending…</> : 'Send to backend prototype'}</button>}
            {backend.state === 'error' && <p className="bbp-alert bad"><XCircle size={15} /> {backend.message}</p>}
            {backend.state === 'done' && <BackendTable data={backend.data} />}
          </div>}
        </>}
      </section>
    </div>
  </div>;
}

function BackendTable({ data }) {
  const flat = [];
  const walk = (obj, prefix = '') => Object.entries(obj || {}).forEach(([k, v]) => { if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, `${prefix}${k}.`); else if (!Array.isArray(v)) flat.push([`${prefix}${k}`, v]); });
  walk(data.features); flat.unshift(['duration_seconds', data.duration_seconds], ['sampling_rate_hz', data.sampling_rate_hz]);
  return <><table className="bbp-table"><tbody>{flat.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v === null ? 'n/a' : String(v)}</td></tr>)}</tbody></table><p className="bbp-small muted">{data.notice}</p></>;
}
