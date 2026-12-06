import { useEffect, useRef } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Sizes a canvas to its CSS box (device-pixel aware), runs `draw(ctx, w, h, t)` only while the
// canvas is on screen, and renders a single still frame when the user prefers reduced motion.
export function useCanvasAnimation(draw, { stillTime = 1.2 } = {}) {
  const ref = useRef(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    let frame = 0, visible = false, w = 0, h = 0, start = performance.now();
    const reduced = prefersReducedMotion();

    const paint = (t) => {
      if (!w || !h) return;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      drawRef.current(ctx, w, h, t);
      ctx.restore();
    };
    const loop = (now) => {
      paint((now - start) / 1000);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced || !visible) paint(stillTime);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced && !frame) frame = requestAnimationFrame(loop);
    }, { threshold: 0.01 });
    io.observe(canvas);
    resize();
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(frame); };
  }, [stillTime]);

  return ref;
}

// Deterministic pseudo-random noise, so scrolling traces stay stable frame to frame.
export function hashNoise(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}
export const gauss = (x, mu, sigma) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma));
