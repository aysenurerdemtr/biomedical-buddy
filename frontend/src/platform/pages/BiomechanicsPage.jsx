import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, FileUp, FlaskConical, Info } from 'lucide-react';
import { analyseColumns, analyseGait, syntheticGait } from '../../analysis/biomechanics';
import { decimate } from '../../analysis/modalities';
import { parseSignalText } from '../../analysis/dsp/csv';
import { JOINTS, STRUCTURES, structureByKey } from '../mappings';
import { usePlatform } from '../PlatformContext';
import { ProvenanceBadge, SignalPlot, downloadFile, toCsv } from '../ui';

const JOINT_IDS = ['knee', 'hip', 'ankle'];
const MUSCLES = ['tibialis-anterior', 'gastrocnemius', 'rectus-femoris', 'semitendinosus'];
const SI_NOTE = 'Symmetry index = |L - R| / mean(L, R) × 100. Values near 0 % mean similar sides; there is no universal cut-off, so compare with your own baseline.';

export default function BiomechanicsPage({ param, onParam, onNavigate }) {
  const joint = JOINT_IDS.includes(param) ? param : 'knee';
  const { results, setBiomech, setStructure } = usePlatform();
  const [file, setFile] = useState(null); // { name, parsed, fs }
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const trial = useMemo(() => syntheticGait(), []);
  const gait = useMemo(() => analyseGait(trial), [trial]);
  const custom = useMemo(() => (file ? analyseColumns(file.parsed, file.fs) : null), [file]);

  useEffect(() => {
    if (file && custom) setBiomech({ provenance: 'file', file: file.name, rows: custom.cols.map((c) => ({ label: c.name, range: Number(c.range.toFixed(3)), min: Number(c.min.toFixed(3)), max: Number(c.max.toFixed(3)) })), pairs: custom.pairs });
    else setBiomech({ provenance: 'demo', file: 'synthetic gait trial', cadence: gait.cadence, rows: gait.rows });
  }, [file, custom, gait, setBiomech]);

  const onFile = async (f) => {
    if (!f) return;
    setError('');
    try { const parsed = parseSignalText(await f.text()); setFile({ name: f.name, parsed, fs: parsed.inferredFs || 100 }); }
    catch (e) { setError(`${f.name}: ${e.message}`); }
  };

  const window8 = [2, 6.4]; // four strides of the demo trial
  const plot = (arr) => decimate(arr.subarray(Math.round(window8[0] * trial.fs), Math.round(window8[1] * trial.fs)), trial.fs, 900, window8[0]);
  const heel = (side) => gait.strides[side].map((s) => ({ t: s.start / trial.fs })).filter((e) => e.t >= window8[0] && e.t <= window8[1]);
  const emgResult = results.EMG;

  const exportDemo = (kind) => {
    const rows = gait.rows.map((r) => ({ measure: r.label, unit: r.unit, left: r.left, right: r.right, symmetry_index_pct: r.si, source: 'DEMO · synthetic' }));
    if (kind === 'csv') downloadFile('biomedical-buddy_gait_demo.csv', toCsv(rows), 'text/csv');
    else downloadFile('biomedical-buddy_gait_demo.json', JSON.stringify({ source: 'DEMO · synthetic', cadence_steps_per_min: gait.cadence, measures: rows, note: SI_NOTE }, null, 2), 'application/json');
  };

  return <div className="bbp-page bbp-biomech">
    <div className="page-title-row">
      <div>
        <div className="eyebrow">BIOMECHANICS ENVIRONMENT</div>
        <h1>Movement and gait</h1>
        <p className="page-subtitle">Gait events, joint kinematics, range of motion, muscle activation timing, left/right symmetry, ground reaction force and IMU data in one view.</p>
      </div>
      <div className="bbp-title-actions">
        <button className="outline-btn" onClick={() => fileRef.current?.click()}><FileUp size={15} /> Load kinematics CSV</button>
        <input ref={fileRef} type="file" accept=".csv,.txt" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </div>
    {error && <div className="bbp-panel bbp-alert bad">{error}</div>}

    {file && custom && <div className="bbp-panel">
      <div className="bbp-plot-head"><h3>{file.name}</h3><ProvenanceBadge id="file" /></div>
      <p className="bbp-small muted">Columns were read as numeric channels{file.parsed.inferredFs ? ` at ${file.parsed.inferredFs} Hz` : ' (no time column; 100 Hz assumed)'}; smoothed with a 6 Hz low-pass before ranges were taken. Name columns with <code>_l</code>/<code>_r</code> or <code>left</code>/<code>right</code> to get symmetry.</p>
      <table className="bbp-table wide"><thead><tr><th>Column</th><th>Min</th><th>Max</th><th>Range</th><th>Mean</th></tr></thead><tbody>{custom.cols.map((c) => <tr key={c.name}><th>{c.name}</th><td>{c.min.toFixed(2)}</td><td>{c.max.toFixed(2)}</td><td><b>{c.range.toFixed(2)}</b></td><td>{c.mean.toFixed(2)}</td></tr>)}</tbody></table>
      {custom.pairs.length > 0 && <><h3 className="bbp-sub">Left/right symmetry of range</h3><table className="bbp-table wide"><thead><tr><th>Measure</th><th>Left</th><th>Right</th><th>Symmetry index</th></tr></thead><tbody>{custom.pairs.map((p) => <tr key={p.name}><th>{p.name}</th><td>{p.left.toFixed(2)}</td><td>{p.right.toFixed(2)}</td><td>{p.si.toFixed(1)} %</td></tr>)}</tbody></table></>}
      <button className="bbp-textlink" onClick={() => setFile(null)}>Back to the demo trial</button>
    </div>}

    <div className="bbp-panel bbp-result-head">
      <div><ProvenanceBadge id="demo" /><h2>Walking trial, 12 s</h2><p>Generated to show the workflow. Curve shapes follow typical adult walking; the 5° right/left knee difference is built into the demo so the symmetry calculation has something to find.</p></div>
      <div className="bbp-facts"><span><b>{gait.cadence}</b> steps/min</span><span><b>{gait.strides.left.length + gait.strides.right.length}</b> strides</span><span><b>{trial.fs}</b> Hz</span></div>
    </div>

    <div className="bbp-tabs small" role="tablist" aria-label="Joint">
      {JOINT_IDS.map((j) => <button key={j} role="tab" aria-selected={j === joint} className={j === joint ? 'active' : ''} onClick={() => onParam(j)}><b>{JOINTS[j]}</b></button>)}
      <button className="bbp-textlink" onClick={() => { setStructure(joint); onNavigate('anatomy', joint); }}>Show the {JOINTS[joint].toLowerCase()} in 3D <ArrowUpRight size={13} /></button>
    </div>

    <div className="bbp-two">
      <div className="bbp-panel"><div className="bbp-plot-head"><h3>{JOINTS[joint]} angle</h3><span>degrees · left <i className="sw" style={{ background: '#2ee6d6' }} /> right <i className="sw" style={{ background: '#f0a35e' }} /></span></div>
        <SignalPlot series={[{ data: plot(trial.cols[`${joint}_l`]), color: '#1fb7ab', width: 2 }, { data: plot(trial.cols[`${joint}_r`]), color: '#f0a35e', width: 2 }]} events={heel('left')} height={190} ariaLabel={`${JOINTS[joint]} angle, left and right`} />
        <p className="bbp-small muted">Vertical lines: left initial contact, detected from the force plate.</p>
      </div>
      <div className="bbp-panel"><div className="bbp-plot-head"><h3>Vertical ground reaction force</h3><span>N · body mass {trial.mass} kg</span></div>
        <SignalPlot series={[{ data: plot(trial.cols.grf_l), color: '#1fb7ab', width: 2 }, { data: plot(trial.cols.grf_r), color: '#f0a35e', width: 2 }]} threshold={20} height={190} ariaLabel="Vertical ground reaction force" />
        <p className="bbp-small muted">Contact threshold 20 N. Stance and stride timing come from these crossings.</p>
      </div>
      <div className="bbp-panel"><div className="bbp-plot-head"><h3>Muscle activation over the gait cycle (right leg)</h3><span>normalised envelope</span></div>
        <SignalPlot series={MUSCLES.map((m, i) => ({ data: plot(trial.emg[m]), color: ['#6fa8e6', '#e0a25a', '#ef7d86', '#a493f0'][i], width: 2 }))} height={190} ariaLabel="Muscle activation envelopes" />
        <div className="bbp-legend">{MUSCLES.map((m, i) => <button key={m} onClick={() => onNavigate('anatomy', m)}><i style={{ background: ['#6fa8e6', '#e0a25a', '#ef7d86', '#a493f0'][i] }} />{structureByKey(m).label}</button>)}</div>
        <p className="bbp-small muted">{emgResult ? <>Latest EMG analysis: {emgResult.metrics.find((m) => m.id === 'rms')?.value} mV RMS, {emgResult.metrics.find((m) => m.id === 'mdf')?.value} Hz median frequency <ProvenanceBadge id={emgResult.provenance} small />.</> : <>Run an EMG analysis to add its features here. <button className="bbp-textlink" onClick={() => onNavigate('analysis', 'EMG')}>Open EMG analysis</button></>}</p>
      </div>
      <div className="bbp-panel"><div className="bbp-plot-head"><h3>IMU · right shank angular velocity</h3><span>°/s, sagittal plane</span></div>
        <SignalPlot series={[{ data: plot(trial.cols.gyro_shank_r), color: '#5fc4ad', width: 2 }]} height={190} ariaLabel="Shank angular velocity" />
        <p className="bbp-small muted">Swing-phase peaks in shank angular velocity are a common IMU cue for gait events when no force plate is available.</p>
      </div>
    </div>

    <div className="bbp-panel">
      <div className="bbp-plot-head"><h3>Spatiotemporal, range of motion and symmetry</h3><div className="bbp-export"><button className="outline-btn" onClick={() => exportDemo('csv')}>CSV</button><button className="outline-btn" onClick={() => exportDemo('json')}>JSON</button></div></div>
      <table className="bbp-table wide"><thead><tr><th>Measure</th><th>Left</th><th>Right</th><th>Symmetry index</th></tr></thead>
        <tbody>{gait.rows.map((r) => <tr key={r.id}><th>{r.label} <small>{r.unit}</small></th><td>{r.left}</td><td>{r.right}</td><td><span className={`bbp-si ${r.si >= 5 ? 'hi' : ''}`}>{r.si.toFixed(1)} %</span></td></tr>)}</tbody></table>
      <p className="bbp-small muted"><Info size={13} /> {SI_NOTE} Values are computed from the synthetic trial above, not from a person.</p>
    </div>

    <div className="bbp-panel">
      <div className="bbp-plot-head"><h3>Structures involved</h3></div>
      <div className="bbp-chips">{STRUCTURES.filter((s) => s.joints.includes(joint)).map((s) => <button key={s.key} className="bbp-chip-btn" onClick={() => onNavigate('anatomy', s.key)}>{s.label}<small>{s.actions}</small></button>)}</div>
    </div>
  </div>;
}
