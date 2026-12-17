// Screen layout in CSS pixels (converted to canvas pixels with DPR). Landscape only.
import { clamp, FLOOR_Y, VIEW_H } from './core/tune';
export const DPR = Math.min(window.devicePixelRatio || 1, 2);

const saDiv = document.createElement('div');
saDiv.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.appendChild(saDiv);
export function safeInsets() {
  const c = getComputedStyle(saDiv);
  return { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 };
}
export interface Btn { id: 'left' | 'right' | 'jump' | 'bark' | 'slide'; x: number; y: number; r: number; }
export interface Layout { w: number; h: number; sx: number; sy: number; sw: number; sh: number; zoom: number; viewTop: number; viewW: number; buttons: Btn[]; }

/** All values in canvas pixels. */
export function computeLayout(canvasW: number, canvasH: number): Layout {
  const W = canvasW / DPR, H = canvasH / DPR, s = safeInsets();
  const sx = s.l, sy = s.t, sw = W - s.l - s.r, sh = H - s.t - s.b;
  const zoomCss = H / VIEW_H;
  const r = clamp(sh * 0.105, 34, 62), pad = 22;
  const under = clamp(((2 * r + pad) / zoomCss) * 0.8, 40, 150);
  const viewTop = FLOOR_Y + under - VIEW_H;
  const k = DPR;
  return {
    w: canvasW, h: canvasH, sx: sx * k, sy: sy * k, sw: sw * k, sh: sh * k,
    zoom: zoomCss * k, viewTop, viewW: W / zoomCss,
    buttons: [
      { id: 'left', x: (sx + r + pad) * k, y: (sy + sh - r - pad) * k, r: r * k },
      { id: 'right', x: (sx + 3 * r + pad + 18) * k, y: (sy + sh - r - pad) * k, r: r * k },
      { id: 'jump', x: (sx + sw - r - pad) * k, y: (sy + sh - r - pad) * k, r: r * 1.08 * k },
      { id: 'bark', x: (sx + sw - 3 * r - pad - 22) * k, y: (sy + sh - r * 0.85 - pad) * k, r: r * 0.85 * k },
      { id: 'slide', x: (sx + sw - r - pad) * k, y: (sy + sh - 3 * r - pad - 16) * k, r: r * 0.78 * k },
    ],
  };
}
