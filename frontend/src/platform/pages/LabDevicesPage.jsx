import React from 'react';
import { ArrowUpRight, Link2Off, PlayCircle } from 'lucide-react';
import { DeviceArt, DeviceDefs } from '../../experience/visuals/DeviceIllustrations';
import { LAB_DEVICES, deviceById, structureByKey } from '../mappings';
import { MODALITIES } from '../../analysis/modalities';
import { usePlatform } from '../PlatformContext';

export default function LabDevicesPage({ param, onParam, onNavigate }) {
  const device = deviceById(param) || LAB_DEVICES[0];
  const { structure, setStructure } = usePlatform();
  const forStructure = structureByKey(structure);

  const openDemo = () => {
    if (device.demo === 'biomechanics') onNavigate('biomechanics', device.id === 'force' ? 'ankle' : 'knee');
    else if (device.demo) onNavigate('analysis', device.demo);
  };

  return <div className="bbp-page bbp-devices">
    <DeviceDefs />
    <div className="page-title-row">
      <div>
        <div className="eyebrow">BIOMEDICAL DEVICES ENVIRONMENT</div>
        <h1>Instruments and sensors</h1>
        <p className="page-subtitle">What each device measures, where it goes on the body, which analyses it feeds and what limits its data.</p>
      </div>
      <div className="bbp-title-actions"><button className="outline-btn" onClick={() => onNavigate('devices')}>Wearable device profiles <ArrowUpRight size={14} /></button></div>
    </div>

    <div className="bbp-honest"><Link2Off size={16} /><span><b>No physical device is connected.</b> This prototype has no hardware connection. Demo streams replay bundled synthetic recordings and are labelled DEMO · synthetic wherever they appear.</span></div>
    {forStructure && <p className="bbp-small">Highlighted for your anatomy selection: <b>{forStructure.label}</b>. <button className="bbp-textlink" onClick={() => setStructure(null)}>Clear</button></p>}

    <div className="bbp-device-grid">
      <nav className="bbp-device-list" aria-label="Devices">
        {LAB_DEVICES.map((d) => { const rel = forStructure?.devices.includes(d.id); return <button key={d.id} className={`bbp-device-card ${d.id === device.id ? 'active' : ''} ${rel ? 'related' : ''}`} aria-current={d.id === device.id ? 'true' : undefined} onClick={() => onParam(d.id)}>
          <DeviceArt id={d.id} className="bbp-device-thumb" />
          <span><b>{d.name}</b><small>{d.category}</small></span>
          {rel && <em>Linked</em>}
        </button>; })}
      </nav>

      <article className="bbp-panel bbp-device-detail" aria-labelledby="bbp-device-title">
        <div className="bbp-device-hero">
          <div className="bbp-device-art"><DeviceArt id={device.id} className="bbp-device-big" /></div>
          <div>
            <div className="eyebrow">{device.category.toUpperCase()}</div>
            <h2 id="bbp-device-title">{device.name}</h2>
            <p className="bbp-lead">{device.measures}.</p>
            <div className="bbp-specs"><span>{device.signal}</span></div>
            <div className="bbp-status"><span className="off" /> Not connected · no live hardware link in this prototype</div>
            <div className="bbp-device-actions">
              {device.demo ? <button className="primary-btn" onClick={openDemo}><PlayCircle size={16} /> Open demo data <small>synthetic</small></button>
                : <span className="bbp-small muted">No demo data is bundled for this device.</span>}
            </div>
          </div>
        </div>

        <div className="bbp-device-cols">
          <section><h3>Where it goes on the body</h3>
            <div className="bbp-chips">{device.structures.map((k) => { const s = structureByKey(k); return <button key={k} className="bbp-chip-btn" onClick={() => { setStructure(k); onNavigate('anatomy', k); }}>{s.label}<small>{s.region}</small></button>; })}</div>
            <p className="bbp-small">{device.setup}</p>
          </section>
          <section><h3>Signals it feeds</h3>
            {device.modalities.length ? device.modalities.map((m) => <button key={m} className="bbp-link-row" onClick={() => onNavigate('analysis', m)}><span className="bbp-chip" style={{ '--c': MODALITIES[m].color }}>{MODALITIES[m].label}</span><span>{MODALITIES[m].full}</span><ArrowUpRight size={14} /></button>)
              : <p className="bbp-small muted">Kinetic or kinematic data, analysed in the biomechanics environment.</p>}
            {device.biomech.length > 0 && <><h3>Biomechanics uses</h3><ul className="bbp-list">{device.biomech.map((b) => <li key={b}>{b}</li>)}</ul><button className="bbp-textlink" onClick={() => onNavigate('biomechanics')}>Open biomechanics <ArrowUpRight size={13} /></button></>}
          </section>
          <section><h3>Limitations</h3><p className="bbp-small">{device.limits}</p>
            {device.id === 'eeg' && <a className="bbp-neuro" href="https://coach-production-0eb4e039.up.railway.app/#library" target="_blank" rel="noreferrer">Neurobuddy handles full EEG workflows <ArrowUpRight size={14} /></a>}
          </section>
        </div>
      </article>
    </div>
  </div>;
}
