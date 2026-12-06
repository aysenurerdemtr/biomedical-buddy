
import React, { forwardRef } from 'react';
import { ArrowRight } from 'lucide-react';

// One ~100vh discipline section. Text and CTA on one side, the section's visual on the other.
const FullScreenSection = forwardRef(function FullScreenSection({ section, visual, onEnter, flip = false }, ref) {
  const headingId = `bbx-${section.id}-title`;

  return (
    <section
      ref={ref}
      id={`explore-${section.id}`}
      data-section={section.id}
      className={`bbx-section theme-${section.theme} ${flip ? 'flip' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="bbx-section-inner">
        <div className="bbx-copy">
          <div className="bbx-eyebrow">
            <span className="bbx-rule" />
            {section.kicker}
          </div>

          <h2 id={headingId} className="bbx-title">
            <button
              type="button"
              className="bbx-title-link"
              onClick={() => onEnter(section)}
            >
              {section.title}
            </button>
          </h2>

          <p className="bbx-subtitle">{section.subtitle}</p>

          <ul className="bbx-tags" aria-label={`${section.title} topics`}>
            {section.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <button type="button" className="bbx-cta" onClick={() => onEnter(section)}>
            <span>{section.cta}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="bbx-visual">{visual}</div>
      </div>
    </section>
  );
});

export default FullScreenSection;
