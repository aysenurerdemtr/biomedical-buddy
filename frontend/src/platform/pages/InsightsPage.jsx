import React from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Download, FileJson, Trash2 } from 'lucide-react';
import { MODALITIES, MODALITY_IDS, PROVENANCE } from '../../analysis/modalities';
import { structureByKey } from '../mappings';
import { usePlatform } from '../PlatformContext';
import { ProvenanceBadge, downloadFile, toCsv } from '../ui';

const val = (r, id) => r?.metrics.find((m) => m.id === id)?.value;

// Descriptive, rule-based observations only. No diagnosis, risk score or recommendation.
function observations(results, biomech, structure) {
  const out = [];
  const ecg = results.ECG, ppg = results.PPG;
  if (ecg && ppg && Number.isFinite(val(ecg, 'hr')) && Number.isFinite(val(ppg, 'pr'))) {
    const d = Math.abs(val(ecg, 'hr') - val(ppg, 'pr'));
    const same = ecg.file === ppg.file;
    out.push({ title: 'Heart rate (ECG) and pulse rate (PPG)', text: `ECG gives ${val(ecg, 'hr')} bpm and PPG gives ${val(ppg, 'pr')} bpm, a difference of ${d.toFixed(1)} bpm.${same ? '' : ' They come from different recordings that are not time-aligned, so this is a consistency check of the pipelines, not of one person.'}`, sources: [ecg.provenance, ppg.provenance] });
  }
  const emg = results.EMG;
  if (emg) out.push({ title: 'Muscle activity (EMG)', text: `RMS ${val(emg, 'rms')} mV with a median frequency of ${val(emg, 'mdf')} Hz${emg.structure ? `, linked to ${emg.structure}` : ''}. Median frequency is often tracked across repeated contractions as a fatigue-related trend; one recording on its own does not indicate fatigue.`, sources: [emg.provenance] });
  if (results.RESP) out.push({ title: 'Breathing (respiration belt)', text: `Respiratory rate ${val(results.RESP, 'rr')} breaths/min from ${val(results.RESP, 'breaths')} detected breaths. Oxygen uptake (VO₂) is not estimated.`, sources: [results.RESP.provenance] });
  if (results.EDA) out.push({ title: 'Electrodermal activity', text: `${val(results.EDA, 'scr')} skin conductance responses at a mean level of ${val(results.EDA, 'scl')} µS. EDA tracks sympathetic arousal and is not a stress measurement.`, sources: [results.EDA.provenance] });
  if (results.EEG) out.push({ title: 'EEG (single channel)', text: `Peak alpha frequency ${val(results.EEG, 'paf')} Hz; alpha holds ${val(results.EEG, 'alpha_rel')} % of 1-45 Hz power. Band powers are descriptive and do not measure attention or mental state.`, sources: [results.EEG.provenance] });
  if (biomech?.rows && biomech.provenance === 'demo') {
    const top = [...biomech.rows].sort((a, b) => b.si - a.si)[0];
    out.push({ title: 'Gait symmetry', text: `Largest left/right difference in the trial: ${top.label.toLowerCase()} (${top.left} vs ${top.right} ${top.unit}, symmetry index ${top.si} %). Cadence ${biomech.cadence} steps/min.`, sources: ['demo'] });
  }
  if (structure) {
    const s = structureByKey(structure);
    const linked = s.modalities.filter((m) => results[m]);
    out.push({ title: `Anatomy focus: ${s.label}`, text: linked.length ? `Results available for ${linked.map((m) => MODALITIES[m].label).join(', ')}.` : `No analysis linked to this structure yet. Related signals: ${s.modalities.map((m) => MODALITIES[m].label).join(', ')}.`, sources: [] });
  }
  return out;
}

export default function InsightsPage({ onNavigate }) {
  const { results, biomech, structure, clearResults } = usePlatform();
  const done = MODALITY_IDS.filter((m) => results[m]);
  const obs = observations(results, biomech, structure);
  const sources = new Set([...done.map((m) => results[m].provenance), ...(biomech ? [biomech.provenance] : [])]);

  const allRows = () => [
    ...done.flatMap((m) => results[m].rows),
    ...(biomech?.rows || []).map((r) => (r.si !== undefined
      ? { modality: 'Biomechanics', metric: `${r.label} (left)`, value: r.left, unit: r.unit, note: `right ${r.right}, symmetry index ${r.si} %`, source: PROVENANCE[biomech.provenance].label, file: biomech.file, structure: '', sampling_rate_hz: '', duration_s: '', notch_hz: '' }
      : { modality: 'Biomechanics', metric: `${r.label} range`, value: r.range, unit: '', note: `min ${r.min}, max ${r.max}`, source: PROVENANCE[biomech.provenance].label, file: biomech.file, structure: '', sampling_rate_hz: '', duration_s: '', notch_hz: '' })),
  ];
  const exportCsv = () => downloadFile('biomedical-buddy_session_report.csv', toCsv(allRows()), 'text/csv');
  const exportJson = () => downloadFile('biomedical-buddy_session_report.json', JSON.stringify({
    generated: new Date().toISOString(), application: 'Biomedical Buddy (prototype)', anatomy_selection: structureByKey(structure)?.label || null,
    analyses: Object.fromEntries(done.map((m) => [m, { source: PROVENANCE[results[m].provenance].label, file: results[m].file, structure: results[m].structure || null, sampling_rate_hz: results[m].fs, duration_s: results[m].duration, processing: results[m].steps, metrics: results[m].metrics, quality: results[m].quality, notes: results[m].notes }])),
    biomechanics: biomech ? { ...biomech, source: PROVENANCE[biomech.provenance].label } : null,
    observations: obs.map((o) => ({ title: o.title, text: o.text })),
    disclaimer: 'Research and education estimates computed in the browser. Not a medical interpretation or diagnosis.',
  }, null, 2), 'application/json');

  return <div className="bbp-page bbp-insights">
    <div className="page-title-row">
      <div>
        <div className="eyebrow">INTEGRATED INSIGHTS & REPORTS</div>
        <h1>Session report</h1>
        <p className="page-subtitle">Everything analysed in this browser session, side by side, with where each number came from.</p>
      </div>
      <div className="bbp-title-actions">
        <button className="outline-btn" disabled={!done.length && !biomech} onClick={exportCsv}><Download size={15} /> CSV</button>
        <button className="primary-btn" disabled={!done.length && !biomech} onClick={exportJson}><FileJson size={15} /> JSON report</button>
      </div>
    </div>

    {sources.has('demo') && <div className="bbp-honest demo"><AlertTriangle size={16} /><span>This session includes <b>DEMO · synthetic</b> data. Those values describe generated signals, not a person.</span></div>}

    <div className="bbp-summary-grid">
      {MODALITY_IDS.map((m) => { const r = results[m]; const warn = r?.quality.some((q) => q.level !== 'ok'); return <div key={m} className={`bbp-panel bbp-summary ${r ? '' : 'empty'}`} style={{ '--c': MODALITIES[m].color }}>
        <div className="bbp-plot-head"><h3><span className="bbp-tab-dot" /> {MODALITIES[m].label}</h3>{r && <ProvenanceBadge id={r.provenance} small />}</div>
        {r ? <>
          <dl>{r.metrics.slice(0, 3).map((x) => <div key={x.id}><dt>{x.label}</dt><dd>{x.value ?? 'n/a'} <small>{x.unit}</small></dd></div>)}</dl>
          <p className={`bbp-q ${warn ? 'warn' : 'ok'}`}>{warn ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}{warn ? 'Quality notes, see analysis' : 'Quality checks passed'}</p>
          <button className="bbp-textlink" onClick={() => onNavigate('analysis', m)}>Open <ArrowUpRight size={13} /></button>
        </> : <><p className="bbp-small muted">Not analysed in this session.</p><button className="bbp-textlink" onClick={() => onNavigate('analysis', m)}>Analyse {MODALITIES[m].label} <ArrowUpRight size={13} /></button></>}
      </div>; })}
      <div className={`bbp-panel bbp-summary ${biomech ? '' : 'empty'}`} style={{ '--c': '#2ee6d6' }}>
        <div className="bbp-plot-head"><h3><span className="bbp-tab-dot" /> Biomechanics</h3>{biomech && <ProvenanceBadge id={biomech.provenance} small />}</div>
        {biomech?.cadence ? <dl><div><dt>Cadence</dt><dd>{biomech.cadence} <small>steps/min</small></dd></div>{biomech.rows.slice(2, 4).map((r) => <div key={r.id}><dt>{r.label} L/R</dt><dd>{r.left} / {r.right} <small>{r.unit}</small></dd></div>)}</dl>
          : biomech ? <p className="bbp-small">{biomech.rows.length} channels from {biomech.file}.</p> : <p className="bbp-small muted">Not opened in this session.</p>}
        <button className="bbp-textlink" onClick={() => onNavigate('biomechanics')}>Open <ArrowUpRight size={13} /></button>
      </div>
    </div>

    <div className="bbp-panel">
      <div className="bbp-plot-head"><h3>Observations across signals</h3><span>descriptive, rule-based</span></div>
      {obs.length ? <ul className="bbp-obs">{obs.map((o) => <li key={o.title}><b>{o.title}</b><p>{o.text}</p><div>{[...new Set(o.sources)].map((s) => <ProvenanceBadge key={s} id={s} small />)}</div></li>)}</ul>
        : <p className="bbp-small muted">Analyse at least one signal to see observations here.</p>}
      <p className="bbp-small muted">These are plain-language summaries of computed values. They are not diagnoses, risk scores or training recommendations.</p>
    </div>

    <div className="bbp-row-end">
      <button className="outline-btn" onClick={() => onNavigate('reports')}>Saved reports page <ArrowUpRight size={14} /></button>
      {(done.length > 0 || biomech) && <button className="outline-btn" onClick={clearResults}><Trash2 size={14} /> Clear session results</button>}
    </div>
  </div>;
}
