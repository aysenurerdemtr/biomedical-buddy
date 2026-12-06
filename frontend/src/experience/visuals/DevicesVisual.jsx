import React, { useEffect, useState } from 'react';
import { DEVICES } from '../sections';
import { DeviceArt, DeviceDefs } from './DeviceIllustrations';
import { prefersReducedMotion } from './useCanvasAnimation';

// Device showcase: one large featured device with a selectable rail of all seven.
export default function DevicesVisual() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || prefersReducedMotion()) return undefined;
    const id = setInterval(() => setActive((a) => (a + 1) % DEVICES.length), 3600);
    return () => clearInterval(id);
  }, [paused]);
  const d = DEVICES[active];
  return (
    <div className="viz viz-devices" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <DeviceDefs />
      <div className="device-stage">
        <div className="device-stage-art" key={d.id}><DeviceArt id={d.id} className="device-hero-art" /></div>
        <div className="device-stage-info glass-panel" aria-live="polite">
          <small>{String(active + 1).padStart(2, '0')} / {String(DEVICES.length).padStart(2, '0')}</small>
          <h3>{d.short}<span>{d.name}</span></h3>
          <p className="device-measures"><i />Measures: {d.measures}</p>
          <p className="device-signal">{d.signal}</p>
        </div>
      </div>
      <div className="device-rail" role="tablist" aria-label="Biomedical devices">
        {DEVICES.map((x, i) => (
          <button key={x.id} role="tab" aria-selected={i === active} className={i === active ? 'active' : ''} onClick={() => setActive(i)}>
            <DeviceArt id={x.id} className="device-thumb" />
            <span>{x.short}</span>
          </button>
        ))}
      </div>
      <p className="viz-note">Conceptual device illustrations · not specific products or connected hardware</p>
    </div>
  );
}
