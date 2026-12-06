import { prefersReducedMotion } from './visuals/useCanvasAnimation';

// Section-to-workspace "portal" transition.
//  enter: the homepage recedes (scales back, dims) while the workspace opens out of the
//         clicked section's visual, as if emerging from behind it.
//  exit:  the workspace collapses back into the section and the homepage comes forward.
// Uses the View Transitions API where available, a CSS clip-path animation otherwise, and an
// instant swap when the user prefers reduced motion.
// `update` must commit the new route synchronously (flushSync) before it returns.

const root = () => document.documentElement;

function setPortalRect(rect) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const r = rect && rect.width > 0 && rect.height > 0
    ? rect
    : { top: vh * 0.25, left: vw * 0.25, right: vw * 0.75, bottom: vh * 0.75 }; // centred default
  const clamp = (v, max) => Math.max(0, Math.min(max, v));
  const top = clamp(r.top, vh - 40), left = clamp(r.left, vw - 40);
  const right = clamp(vw - r.right, vw - left - 40), bottom = clamp(vh - r.bottom, vh - top - 40);
  const s = root().style;
  s.setProperty('--bbx-o-top', `${Math.round(top)}px`);
  s.setProperty('--bbx-o-right', `${Math.round(right)}px`);
  s.setProperty('--bbx-o-bottom', `${Math.round(bottom)}px`);
  s.setProperty('--bbx-o-left', `${Math.round(left)}px`);
}

function animateFallback(el, className) {
  if (!el) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; el.classList.remove(className); resolve(); };
    el.classList.add(className);
    el.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 1000); // never leave the class behind if animationend is missed
  });
}

export function runPortalTransition({ direction, origin, update, target, layers }) {
  if (prefersReducedMotion()) { update(); return Promise.resolve(); }
  if (direction === 'enter') setPortalRect(origin?.getBoundingClientRect?.());

  if (typeof document.startViewTransition === 'function') {
    root().dataset.bbxTransition = direction;
    const vt = document.startViewTransition(() => {
      update();
      if (direction === 'exit') setPortalRect(target());
    });
    return vt.finished.catch(() => {}).finally(() => { delete root().dataset.bbxTransition; });
  }

  // CSS fallback (no View Transitions API): animate the incoming layer only.
  update();
  const { home, workspace } = layers();
  if (direction === 'enter') return animateFallback(workspace, 'bbx-fallback-enter');
  setPortalRect(target());
  return animateFallback(home, 'bbx-fallback-exit');
}
