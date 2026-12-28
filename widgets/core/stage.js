// A canvas "stage": the drawing area of a canvas widget.
// Space is reserved with CSS aspect-ratio before anything loads, so the page
// never jumps. Sharp on HiDPI screens (device pixel ratio capped at 2).
// Draw in CSS pixels: stage.w, stage.h; the transform is set for you.
import { el } from './core.js';

// focusable: make the canvas a tab stop. Only for a canvas that answers keys (it has a keydown
// handler); a display-only canvas stays out of the tab order but keeps its label for screen readers.
export function createStage(parent, { aspect = '16 / 9', phoneAspect = '1 / 1', label = '', focusable = false } = {}) {
  const box = el('div', { className: 'ul-stage' }, parent);
  box.style.setProperty('--ul-aspect', aspect);
  box.style.setProperty('--ul-aspect-phone', phoneAspect);
  const canvas = el('canvas', {}, box);
  if (focusable) canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  if (label) canvas.setAttribute('aria-label', label);
  const ctx = canvas.getContext('2d');
  const stage = {
    box, canvas, ctx, w: 0, h: 0,
    // Call from the widget's resize(); returns true if the size changed.
    fit() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (W === canvas.width && H === canvas.height && stage.w) return false;
      canvas.width = W; canvas.height = H; stage.w = r.width; stage.h = r.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    },
    // The whole bitmap, whatever the rounding: a fractional CSS width would leave the last column uncleared.
    clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); },
  };
  return stage;
}
