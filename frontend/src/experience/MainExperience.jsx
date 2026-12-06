import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import App from '../App.jsx';
import { PlatformProvider } from '../platform/PlatformContext';
import HomeExperience from './HomeExperience';
import { formatRoute, parseHash } from './router';
import { runPortalTransition } from './TransitionLayer';
import { prefersReducedMotion } from './visuals/useCanvasAnimation';
import './experience.css';

const PRESS_MS = 160; // the clicked section acknowledges the click before the transition starts
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Top-level shell: the full-screen homepage plus the existing workspace (App.jsx).
// Both stay mounted once visited, so each keeps its own context (scroll position, uploads, filters).
export default function MainExperience() {
  const [route, setRoute] = useState(() => parseHash());
  const routeRef = useRef(route);
  const [workspaceMounted, setWorkspaceMounted] = useState(route.mode === 'workspace');
  const home = useRef(null);
  const homeLayer = useRef(null);
  const workspaceLayer = useRef(null);
  const lastSection = useRef(route.mode === 'home' ? route.section : null);
  const savedScroll = useRef(null);     // exact homepage scrollTop when the user left it
  const savedSection = useRef(null);    // section in view when the user left
  const pendingOrigin = useRef(null);   // element the next workspace should expand from
  const busy = useRef(false);

  // Put the homepage back exactly where the user left it (or on the section a URL asks for).
  const restoreHome = useCallback((next) => {
    const api = home.current;
    if (!api) return;
    if (next.section && next.section !== savedSection.current) api.jumpTo(next.section);
    else if (savedScroll.current != null) api.setScroll(savedScroll.current);
    else if (next.section) api.jumpTo(next.section);
  }, []);

  const apply = useCallback((next) => {
    const prev = routeRef.current;
    routeRef.current = next;
    if (prev.mode === next.mode) { setRoute(next); return; }

    const entering = next.mode === 'workspace';
    if (entering) {
      savedScroll.current = home.current?.getScroll() ?? null;
      savedSection.current = lastSection.current;
    }
    const origin = pendingOrigin.current
      || (lastSection.current && home.current?.sectionEl(lastSection.current)?.querySelector('.bbx-visual'))
      || null;
    pendingOrigin.current = null;

    busy.current = true;
    runPortalTransition({
      direction: entering ? 'enter' : 'exit',
      origin,
      // Commit the new route synchronously, then restore scroll on the now-visible layer.
      update: () => {
        // Mount the workspace in the same commit, so its first frame already shows the target page.
        flushSync(() => { if (entering) setWorkspaceMounted(true); setRoute(next); });
        if (entering) window.scrollTo(0, 0);
        else restoreHome(next);
      },
      // On return, the workspace collapses into the section the user came back to.
      target: () => (entering ? null : home.current?.rectFor(next.section || lastSection.current) || null),
      layers: () => ({ home: homeLayer.current, workspace: workspaceLayer.current }),
    }).finally(() => {
      busy.current = false;
      document.querySelectorAll('.bbx-section.is-launching').forEach((el) => el.classList.remove('is-launching'));
    });
  }, [restoreHome]);

  useEffect(() => {
    const onHash = () => apply(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [apply]);

  useEffect(() => {
    document.title = route.mode === 'workspace' ? 'Biomedical Buddy | Workspace' : 'Biomedical Buddy | Biosignal Intelligence';
  }, [route.mode]);

  const go = (next) => { const hash = formatRoute(next); if (window.location.hash !== hash) window.location.hash = hash; else apply(next); };

  const enterSection = async (section) => {
    if (busy.current) return;
    busy.current = true;
    lastSection.current = section.id;
    const el = home.current?.sectionEl(section.id);
    pendingOrigin.current = el?.querySelector('.bbx-visual') || el || null;
    if (!prefersReducedMotion()) { el?.classList.add('is-launching'); await wait(PRESS_MS); }
    busy.current = false;
    // Record where the user was, so Back returns to this section.
    window.history.replaceState(null, '', formatRoute({ mode: 'home', section: section.id }));
    go({ mode: 'workspace', page: section.opens.page, param: section.opens.param || null });
  };
  const openWorkspace = (page, param = null, originEl = null) => {
    pendingOrigin.current = originEl;
    go({ mode: 'workspace', page, param });
  };
  const exitToHome = () => go({ mode: 'home', section: lastSection.current });
  const onSectionChange = (id) => {
    lastSection.current = id;
    if (routeRef.current.mode === 'home') {
      const next = { mode: 'home', section: id };
      routeRef.current = next;
      window.history.replaceState(null, '', formatRoute(next));
    }
  };
  const onWorkspaceRoute = (page, param) => {
    if (routeRef.current.mode !== 'workspace') return;
    const hash = formatRoute({ mode: 'workspace', page, param: param || null });
    if (window.location.hash !== hash) window.location.hash = hash;
  };

  // First load on a homepage URL with a section: start there.
  useEffect(() => {
    if (route.mode === 'home' && route.section) requestAnimationFrame(() => home.current?.jumpTo(route.section));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isHome = route.mode === 'home';
  return (
    <PlatformProvider>
      <div className="bbx-layer" ref={homeLayer} hidden={!isHome}>
        <HomeExperience ref={home} onEnterSection={enterSection} onOpenWorkspace={openWorkspace} onSectionChange={onSectionChange} />
      </div>
      {workspaceMounted && (
        <div className="bbx-workspace-layer" ref={workspaceLayer} hidden={isHome}>
          <App route={isHome ? null : route} onRouteChange={onWorkspaceRoute} onExitToHome={exitToHome} />
        </div>
      )}
    </PlatformProvider>
  );
}
