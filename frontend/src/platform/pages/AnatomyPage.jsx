import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Box, Download, Eye, Focus, Layers, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { SYSTEMS, DEFAULT_VISIBLE, explanation } from '../../anatomy/engine/anatomy';
import { conceptIndex, loadAtlas, modelDownloadBytes, partsForConcepts, shouldAskBeforeDownload, webglAvailable, MODEL_CHUNK_COUNT } from '../../anatomy/modelAssets';
import { STRUCTURES, STRUCTURE_GROUPS, structureByKey, deviceById, JOINTS } from '../mappings';
import { MODALITIES } from '../../analysis/modalities';
import { usePlatform } from '../PlatformContext';
import { Attribution, ProvenanceBadge } from '../ui';

const AnatomyViewer = lazy(() => import('../../anatomy/AnatomyViewer'));
const MB = (b) => `${(b / 1048576).toFixed(1)} MB`;
const VIEWS = [['three-quarter', '3/4'], ['front', 'Front'], ['side', 'Side'], ['back', 'Back']];

export default function AnatomyPage({ param, onParam, onNavigate }) {
  const { setStructure, results } = usePlatform();
  const [atlas, setAtlas] = useState(null);
  const [atlasError, setAtlasError] = useState('');
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [sceneError, setSceneError] = useState('');
  const [consent, setConsent] = useState(() => !shouldAskBeforeDownload());
  const [webgl] = useState(() => webglAvailable());
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState(null); // a structure picked in the model or search that has no curated mapping
  const [scene, setScene] = useState({ explode: 0, visible: DEFAULT_VISIBLE, selected: [], isolate: false, view: 'three-quarter', rotate: false, reset: 0, focus: true, inspectorOpen: false });

  const selectedKey = structureByKey(param) ? param : null;
  const structure = selectedKey ? structureByKey(selectedKey) : null;

  useEffect(() => { if (consent) loadAtlas().then(setAtlas, (e) => setAtlasError(e.message)); }, [consent]);
  useEffect(() => { setStructure(selectedKey); }, [selectedKey, setStructure]);

  const index = useMemo(() => (atlas ? conceptIndex(atlas) : null), [atlas]);
  const partsByKey = useMemo(() => {
    if (!atlas) return {};
    return Object.fromEntries(STRUCTURES.map((s) => [s.key, partsForConcepts(atlas, s.concepts, index)]));
  }, [atlas, index]);
  const partToKey = useMemo(() => {
    const m = new Map();
    // Muscles and organs first, so a click on the femur inside a muscle selection still maps sensibly.
    for (const s of STRUCTURES) for (const id of partsByKey[s.key] || []) if (!m.has(id)) m.set(id, s.key);
    return m;
  }, [partsByKey]);
  const partById = useMemo(() => (atlas ? new Map(atlas.parts.map((p) => [p.id, p])) : new Map()), [atlas]);

  // Route param -> highlighted parts in the model.
  useEffect(() => {
    if (!atlas) return;
    if (structure) { setCustom(null); setScene((s) => ({ ...s, selected: partsByKey[structure.key] || [], isolate: false, rotate: false })); }
    else if (!custom) setScene((s) => ({ ...s, selected: [], isolate: false }));
  }, [atlas, structure, partsByKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const choosePart = useCallback((id) => {
    const key = partToKey.get(id);
    if (key) { onParam(key); return; }
    const p = partById.get(id);
    if (!p) return;
    setCustom({ id: p.conceptId, name: p.name, system: p.system, parts: [id] });
    onParam(null);
    setScene((s) => ({ ...s, selected: [id], isolate: false, rotate: false }));
  }, [partToKey, partById, onParam]);

  const chooseConcept = (c) => {
    const key = STRUCTURES.find((s) => s.concepts.some((n) => n.toLowerCase() === c.name.toLowerCase()))?.key;
    setQuery('');
    if (key) { onParam(key); return; }
    const ids = partsForConcepts(atlas, [c.name], index);
    const sys = partById.get(ids[0])?.system;
    setCustom({ id: c.id, name: c.name, system: sys, parts: ids });
    onParam(null);
    setScene((s) => ({ ...s, selected: ids, isolate: false, rotate: false }));
  };
  const clear = () => { setCustom(null); onParam(null); setScene((s) => ({ ...s, selected: [], isolate: false })); };

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!atlas || q.length < 2) return [];
    return atlas.concepts.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 24);
  }, [atlas, query]);

  const toggleSystem = (id) => setScene((s) => ({ ...s, visible: s.visible.includes(id) ? s.visible.filter((x) => x !== id) : [...s.visible, id] }));
  const onProgressCb = useCallback((n) => setProgress(n), []);
  const onErrorCb = useCallback((m) => setSceneError(m), []);
  const onReadyCb = useCallback(() => setReady(true), []);

  const selectionName = structure?.label || custom?.name || null;
  const selectionSystem = SYSTEMS.find((s) => s.id === (custom?.system || partById.get(scene.selected[0])?.system));
  const loadedChunks = Math.round((progress / 100) * MODEL_CHUNK_COUNT);
  const totalBytes = atlas ? modelDownloadBytes(atlas) : 33.2 * 1048576;
  const showViewer = consent && webgl && atlas && !sceneError;

  return <div className="bbp-page bbp-anatomy">
    <div className="page-title-row">
      <div>
        <div className="eyebrow">ANATOMY EXPLORER · HUMAN ATLAS ENGINE</div>
        <h1>Anatomy explorer</h1>
        <p className="page-subtitle">Select a structure to see which signals, devices and movement measures relate to it. Selections carry into the analysis, device and biomechanics environments.</p>
      </div>
      <div className="bbp-title-actions">
        <button className="outline-btn" onClick={() => onNavigate('lab-devices')}><Box size={15} /> Devices</button>
        <button className="primary-btn" onClick={() => onNavigate('analysis', structure?.modalities[0] || 'EMG')}><Activity size={15} /> Analyse a signal</button>
      </div>
    </div>

    <div className="bbp-anatomy-grid">
      <aside className="bbp-panel bbp-structure-list" aria-label="Signal-linked structures">
        <div className="bbp-search"><Search size={15} aria-hidden="true" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={atlas ? `Search ${atlas.concepts.length.toLocaleString()} structures` : 'Search (after the model loads)'} disabled={!atlas} aria-label="Search anatomical structures" /></div>
        {matches.length > 0 && <div className="bbp-search-results" role="listbox" aria-label="Search results">{matches.map((c) => <button role="option" aria-selected="false" key={c.id} onClick={() => chooseConcept(c)}>{c.name}</button>)}</div>}
        {STRUCTURE_GROUPS.map((g) => <div className="bbp-group" key={g.id}>
          <div className="bbp-group-head"><b>{g.label}</b><span>{g.hint}</span></div>
          {STRUCTURES.filter((s) => s.group === g.id).map((s) => <button key={s.key} className={`bbp-structure ${selectedKey === s.key ? 'active' : ''}`} aria-pressed={selectedKey === s.key} onClick={() => onParam(selectedKey === s.key ? null : s.key)}>
            <span>{s.label}</span><small>{s.modalities.filter((m) => s.group !== 'joints').map((m) => MODALITIES[m].label).join(' · ') || 'Biomechanics'}</small>
          </button>)}
        </div>)}
      </aside>

      <section className="bbp-viewer" aria-label="3D anatomy viewer">
        {showViewer && <Suspense fallback={null}><AnatomyViewer atlas={atlas} state={scene} onSelect={choosePart} onProgress={onProgressCb} onError={onErrorCb} onReady={onReadyCb} /></Suspense>}
        {!ready && <div className="bbp-loading" role="status" aria-live="polite">
          {!webgl ? <><b>3D view unavailable</b><p>This browser has WebGL turned off or unsupported. The structure list, links to signals and devices still work.</p></>
            : sceneError || atlasError ? <><b>The anatomy model could not be loaded</b><p>{sceneError || atlasError}</p><button className="outline-btn" onClick={() => window.location.reload()}><RotateCcw size={14} /> Reload</button></>
              : !consent ? <><b>3D anatomy model · {MB(totalBytes)}</b><p>Your connection is set to save data or looks slow. The model is downloaded once and then cached by the browser.</p><button className="primary-btn" onClick={() => setConsent(true)}><Download size={15} /> Load the 3D model</button></>
                : <><div className="bbp-spinner" aria-hidden="true" /><b>{atlas ? 'Loading anatomy model' : 'Preparing anatomy'}</b>
                  <div className="bbp-progress" aria-hidden="true"><i style={{ width: `${atlas ? Math.max(3, progress) : 2}%` }} /></div>
                  <p>{atlas ? `${loadedChunks} of ${MODEL_CHUNK_COUNT} parts · ${MB(totalBytes)} in total, cached after the first visit` : 'Reading the anatomy manifest'}</p></>}
        </div>}
        {ready && <div className="bbp-viewer-tools" role="toolbar" aria-label="View controls">
          {VIEWS.map(([id, label]) => <button key={id} className={scene.view === id ? 'active' : ''} aria-pressed={scene.view === id} onClick={() => setScene((s) => ({ ...s, view: id, reset: s.reset + 1 }))}>{label}</button>)}
          <button aria-pressed={scene.rotate} className={scene.rotate ? 'active' : ''} onClick={() => setScene((s) => ({ ...s, rotate: !s.rotate }))}><RotateCcw size={13} /> Rotate</button>
          <label className="bbp-explode"><Layers size={13} /> Explode<input type="range" min="0" max="1" step="0.05" value={scene.explode} onChange={(e) => setScene((s) => ({ ...s, explode: Number(e.target.value) }))} aria-label="Exploded view amount" /></label>
        </div>}
        {ready && <details className="bbp-systems"><summary><Eye size={13} /> Body systems</summary><div>
          {SYSTEMS.map((s) => <label key={s.id}><input type="checkbox" checked={scene.visible.includes(s.id)} onChange={() => toggleSystem(s.id)} /><span style={{ background: s.color }} />{s.name}</label>)}
        </div></details>}
      </section>

      <aside className="bbp-panel bbp-inspector" aria-live="polite">
        {!selectionName ? <div className="bbp-empty"><Sparkles size={20} /><b>Select a structure</b><p>Pick one from the list or tap the model. Muscles link to EMG, the heart to ECG and PPG, the lungs and diaphragm to respiration, the brain to EEG and the skin to EDA.</p></div>
          : <>
            <div className="bbp-inspector-head">
              <span className="bbp-dot" style={{ background: selectionSystem?.color || '#2ee6d6' }} />
              <div><div className="eyebrow">{(selectionSystem?.name || 'Anatomy').toUpperCase()}{structure ? ` · ${structure.region.toUpperCase()}` : ''}</div><h2>{selectionName}</h2></div>
              <button className="bbp-icon" onClick={clear} aria-label="Clear selection"><X size={16} /></button>
            </div>
            {structure ? <>
              <p className="bbp-lead">{structure.actions}.</p>
              {structure.modalities.length > 0 && structure.group !== 'joints' && <div className="bbp-block"><h3>Signals</h3>
                {structure.modalities.map((m) => { const r = results[m]; return <button key={m} className="bbp-link-row" onClick={() => onNavigate('analysis', m)}>
                  <span className="bbp-chip" style={{ '--c': MODALITIES[m].color }}>{MODALITIES[m].label}</span>
                  <span>{r ? `${r.metrics[0]?.label}: ${r.metrics[0]?.value ?? 'n/a'} ${r.metrics[0]?.unit || ''}` : `Analyse ${MODALITIES[m].full.toLowerCase()}`}</span>
                  {r && <ProvenanceBadge id={r.provenance} small />}<ArrowUpRight size={14} /></button>; })}
              </div>}
              {structure.joints.length > 0 && <div className="bbp-block"><h3>Biomechanics</h3>
                <button className="bbp-link-row" onClick={() => onNavigate('biomechanics', structure.joints[0])}><span className="bbp-chip" style={{ '--c': '#2ee6d6' }}>Movement</span><span>{structure.joints.map((j) => JOINTS[j]).join(', ')} angle, range of motion and symmetry</span><ArrowUpRight size={14} /></button>
              </div>}
              <div className="bbp-block"><h3>Devices</h3>
                {structure.devices.map((d) => <button key={d} className="bbp-link-row" onClick={() => onNavigate('lab-devices', d)}><span>{deviceById(d).name}</span><ArrowUpRight size={14} /></button>)}
              </div>
              <div className="bbp-block"><h3>Sensor placement</h3><p>{structure.placement}</p></div>
              {scene.selected.length === 0 && atlas && <p className="bbp-note">This structure is not present in the model under its expected name, so it is not highlighted.</p>}
            </> : <>
              <p className="bbp-lead">{explanation(custom.name, custom.system)}</p>
              <p className="bbp-note">No signal or device mapping is defined for this structure yet. Anatomy identified from BodyParts3D ({custom.id}).</p>
            </>}
            {scene.selected.length > 0 && <div className="bbp-inspector-actions">
              <button className={`outline-btn ${scene.isolate ? 'active' : ''}`} aria-pressed={scene.isolate} onClick={() => setScene((s) => ({ ...s, isolate: !s.isolate, explode: 0 }))}><Focus size={14} /> {scene.isolate ? 'Show surrounding anatomy' : 'Isolate'}</button>
              <span>{scene.selected.length} modelled piece{scene.selected.length === 1 ? '' : 's'}</span>
            </div>}
          </>}
      </aside>
    </div>
    <Attribution />
  </div>;
}
