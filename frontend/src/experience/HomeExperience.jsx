import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import ExperienceNavigation from './ExperienceNavigation';
import FullScreenSection from './FullScreenSection';
import { NEUROBUDDY_URL, SECTIONS, WORKSPACE_LINKS } from './sections';
import HeroVisual from './visuals/HeroVisual';
import EmgVisual from './visuals/EmgVisual';
import DevicesVisual from './visuals/DevicesVisual';
import BiomechanicsVisual from './visuals/BiomechanicsVisual';
import SignalVisual from './visuals/SignalVisual';
import AnatomyVisual from './visuals/AnatomyVisual';
import { prefersReducedMotion } from './visuals/useCanvasAnimation';

const VISUALS = { anatomy: AnatomyVisual, emg: EmgVisual, devices: DevicesVisual, biomechanics: BiomechanicsVisual, signals: SignalVisual };

const HomeExperience = forwardRef(function HomeExperience({ onEnterSection, onOpenWorkspace, onSectionChange }, apiRef) {
  const scroller = useRef(null);
  const refs = useRef({});
  const [active, setActive] = useState(null);

  const jump = (id, smooth = !prefersReducedMotion()) => {
    const el = id === 'top' ? scroller.current?.querySelector('.bbx-hero') : refs.current[id];
    // Sections are laid out directly inside the fixed scroller, so offsetTop is their scroll position.
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop, behavior: smooth ? 'smooth' : 'auto' });
  };

  // Browsers re-snap a scroll-snap container to its previous snap target after layout changes,
  // which would undo a programmatic restore. Suspend snapping for a couple of frames around it.
  const withoutSnap = (fn) => {
    const el = scroller.current;
    if (!el) return;
    el.style.scrollSnapType = 'none';
    fn();
    const y = el.scrollTop;
    // Re-apply the position once snapping is back on, so the snap target becomes this section.
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.scrollSnapType = ''; el.scrollTop = y; }));
  };

  // Imperative hooks for the transition shell: exact scroll save/restore and the on-screen
  // rectangle a workspace should expand from (or collapse back into).
  useImperativeHandle(apiRef, () => ({
    getScroll: () => scroller.current?.scrollTop ?? 0,
    setScroll: (y) => withoutSnap(() => { scroller.current.scrollTop = y; }),
    jumpTo: (id) => withoutSnap(() => jump(id, false)),
    sectionEl: (id) => refs.current[id] || null,
    rectFor: (id) => {
      const el = refs.current[id];
      const target = el?.querySelector('.bbx-visual') || el;
      return target ? target.getBoundingClientRect() : null;
    },
  }));

  // Track the section in view: highlights navigation, reveals content, remembers context.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('in-view');
        if (e.isIntersecting && e.intersectionRatio >= 0.5) {
          const id = e.target.dataset.section || null;
          setActive(id);
          onSectionChange?.(id);
        }
      });
    }, { root, threshold: [0.2, 0.5] });
    root.querySelectorAll('[data-section], .bbx-hero').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="bbx-home" ref={scroller}>
      <a className="bbx-skip" href={`#explore-${SECTIONS[0].id}`} onClick={(e) => { e.preventDefault(); jump(SECTIONS[0].id); }}>Skip to disciplines</a>
      <ExperienceNavigation sections={SECTIONS} active={active} onJump={jump} onOpenWorkspace={() => onOpenWorkspace('overview')} />

      <section className="bbx-hero" aria-labelledby="bbx-hero-title">
        <HeroVisual />
        <div className="bbx-hero-inner">
          <div className="bbx-eyebrow"><span className="bbx-rule" />Digital biomedical laboratory</div>
          <h1 id="bbx-hero-title" className="bbx-hero-title">Biomedical<br /><em>Buddy</em></h1>
          <p className="bbx-hero-sub">Explore biomedical engineering through its disciplines: anatomy, electrophysiology, instrumentation, biomechanics and signal analysis. Choose an environment to enter its workspace.</p>
          <ol className="bbx-hero-index">
            {SECTIONS.map((s) => (
              <li key={s.id}><button type="button" onClick={() => jump(s.id)}><span>{s.index}</span>{s.title}</button></li>
            ))}
          </ol>
        </div>
        <button type="button" className="bbx-scroll-cue" onClick={() => jump(SECTIONS[0].id)}><ArrowDown size={16} aria-hidden="true" />Scroll to explore</button>
      </section>

      {SECTIONS.map((s, i) => {
        const Visual = VISUALS[s.id];
        return <FullScreenSection key={s.id} ref={(el) => { refs.current[s.id] = el; }} section={s} flip={i % 2 === 1} onEnter={onEnterSection} visual={<Visual />} />;
      })}

      <footer className="bbx-index-footer" aria-labelledby="bbx-all-title">
        <div className="bbx-footer-inner">
          <div>
            <div className="bbx-eyebrow"><span className="bbx-rule" />Current workspaces</div>
            <h2 id="bbx-all-title">Every Biomedical Buddy workspace</h2>
            <p>The platform environments and the original research workspace, all in one place.</p>
          </div>
          <ul className="bbx-workspace-list">
            {WORKSPACE_LINKS.map((l) => (
              <li key={l.page}><button type="button" onClick={() => onOpenWorkspace(l.page, l.param)}><b>{l.label}</b><span>{l.note}</span><ArrowUpRight size={18} aria-hidden="true" /></button></li>
            ))}
            <li><a href={NEUROBUDDY_URL} target="_blank" rel="noopener noreferrer"><b>Neurobuddy (EEG)</b><span>Opens the separate Neurobuddy platform</span><ArrowUpRight size={18} aria-hidden="true" /></a></li>
          </ul>
        </div>
        <p className="bbx-legal">Research and engineering prototype · not a medical device · visuals on this page use simulated or illustrative data</p>
      </footer>
    </div>
  );
});

export default HomeExperience;
