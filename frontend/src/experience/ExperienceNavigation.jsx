
import React from 'react';
import { Activity, LayoutGrid } from 'lucide-react';

// Fixed top bar and side progress rail for the homepage.
export default function ExperienceNavigation({ sections, active, onJump, onOpenWorkspace }) {
  return (
    <>
      <header className="bbx-nav">
        <button type="button" className="bbx-brand" onClick={() => onJump('top')} aria-label="Biomedical Buddy, back to top">
          <span className="bbx-brand-mark"><Activity size={19} aria-hidden="true" /></span>
          <span><b>Biomedical Buddy</b><small>BIOSIGNAL INTELLIGENCE</small></span>
        </button>

        <nav className="bbx-nav-links" aria-label="Disciplines">
          {sections.map((s) => (
            <button
              type="button"
              key={s.id}
              className={active === s.id ? 'active' : ''}
              aria-current={active === s.id ? 'true' : undefined}
              onClick={() => onJump(s.id)}
            >
              {s.title}
            </button>
          ))}
        </nav>

        <button type="button" className="bbx-nav-workspace" onClick={onOpenWorkspace}>
          <LayoutGrid size={16} aria-hidden="true" />
          <span>Workspaces</span>
        </button>
      </header>

      <nav className="bbx-rail" aria-label="Section progress">
        {sections.map((s) => (
          <button
            type="button"
            key={s.id}
            className={active === s.id ? 'active' : ''}
            onClick={() => onJump(s.id)}
            aria-label={s.title}
          >
            <span className="bbx-rail-label" aria-hidden="true"></span>
          </button>
        ))}
      </nav>
    </>
  );
}
