// @ts-nocheck
// Background room props (placeholder paper-cut), ported from the prototype's drawBackground.
import { ctx, paper, flat, rr, circ, drawPaw, PALS, PAPER } from './draw';
import { hash } from '../core/tune';

/** Each prop: drawn with its local origin at (slotX, worldY=0). bounds = [minX,minY,maxX,maxY]. */
export const PROPS = {
  window: { b: [-12, 76, 162, 274], draw(pal) {
    const P = PALS[pal];
    paper(() => rr(0, 90, 150, 170, 8), PAPER, 4);
    flat(() => rr(10, 100, 130, 150, 4), P.sky);
    if (pal === 'night') { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) ctx.fillRect(20 + hash(9 + i) * 110, 110 + hash(7 + i) * 120, 2, 2); flat(() => circ(110, 130, 12), '#fff6c8'); }
    else flat(() => { circ(40, 140, 14); circ(58, 136, 18); circ(78, 142, 13); }, 'rgba(255,255,255,.85)');
    ctx.fillStyle = PAPER; ctx.fillRect(72, 100, 6, 150); ctx.fillRect(10, 172, 130, 6);
    paper(() => { ctx.moveTo(-8, 80); ctx.lineTo(30, 80); ctx.quadraticCurveTo(20, 180, 0, 270); ctx.lineTo(-8, 270); ctx.closePath(); }, '#f3a6a0', 3);
    paper(() => { ctx.moveTo(158, 80); ctx.lineTo(120, 80); ctx.quadraticCurveTo(130, 180, 150, 270); ctx.lineTo(158, 270); ctx.closePath(); }, '#f3a6a0', 3);
  } },
  frame: { b: [6, 116, 212, 484], draw() {
    paper(() => rr(10, 120, 90, 110, 6), '#e7b04f', 4);
    flat(() => rr(20, 130, 70, 90, 3), '#fff3df');
    drawPaw(55, 178, 1.6, '#ce1e28', false);
    paper(() => rr(180, 300, 8, 180, 3), '#7a6a5a', 2);
    paper(() => { ctx.moveTo(160, 300); ctx.lineTo(208, 300); ctx.lineTo(196, 250); ctx.lineTo(172, 250); ctx.closePath(); }, '#ffe08a');
  } },
  sofa: { b: [-14, 356, 254, 484], draw(pal) {
    paper(() => rr(0, 360, 240, 120, 20), PALS[pal].cushion, 4);
    paper(() => rr(-10, 390, 40, 90, 14), '#8bb6dc', 3);
    paper(() => rr(210, 390, 40, 90, 14), '#8bb6dc', 3);
    paper(() => rr(40, 380, 60, 40, 12), '#f7c66b', 3);
    flat(() => { circ(60, 395, 4); circ(80, 405, 4); }, '#e07a5f');
  } },
  shelf: { b: [-4, 138, 174, 226], draw() {
    paper(() => rr(0, 210, 170, 12, 4), '#a8743f', 3);
    paper(() => rr(20, 170, 34, 40, 6), '#e07a5f', 3);
    paper(() => { circ(37, 160, 16); circ(24, 168, 10); circ(50, 168, 10); }, '#6fbf73', 3);
    paper(() => circ(120, 180, 24), '#fff3df', 4);
    ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(120, 180); ctx.lineTo(120, 164); ctx.moveTo(120, 180); ctx.lineTo(132, 186); ctx.stroke();
  } },
  cushion: { b: [-2, 1, 50, 32], draw(pal) {
    paper(() => rr(1, 3, 46, 26, 9), PALS[pal].cushion, 3);
    flat(() => circ(24, 15, 2.5), '#6f95c0');
  } },
};
export const PALETTES = ['day', 'sunset', 'night'] as const;
