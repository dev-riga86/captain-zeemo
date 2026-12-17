// @ts-nocheck
/* Placeholder paper-cut art, drawn in code (ported from the feel prototype).
   Baked once into a texture atlas at boot. Replaced by Higgsfield art in Batch 2. */
export let ctx: CanvasRenderingContext2D;
export function setCtx(c: CanvasRenderingContext2D) { ctx = c; }
export let time = 0;
export function setTime(t: number) { time = t; }
export const PAPER = '#fffaf0';
export const FLOOR_Y = 480;
export function ell(x, y, rx, ry, rot = 0) { ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
export function circ(x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
export function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// paper-cut shape: soft drop shadow, white paper edge, flat colour
export function paper(build, fill, edge = 3, shadow = true) {
  if (shadow) { ctx.save(); ctx.translate(1.5, 2.5); ctx.beginPath(); build(); ctx.fillStyle = 'rgba(60,30,20,.18)'; ctx.fill(); ctx.restore(); }
  ctx.beginPath(); build();
  if (edge > 0) { ctx.lineJoin = 'round'; ctx.strokeStyle = PAPER; ctx.lineWidth = edge; ctx.stroke(); }
  ctx.fillStyle = fill; ctx.fill();
}
export function flat(build, fill) { ctx.beginPath(); build(); ctx.fillStyle = fill; ctx.fill(); }

export const COL = { white: '#fbf4e8', tan: '#d9a35b', tanDark: '#a8692c', patch: '#c98a3e', eye: '#15100d', nose: '#1b1412', red: '#d7262e', tongue: '#f27f9b' };

export function drawBowTie(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  paper(() => { ctx.moveTo(0, 0); ctx.lineTo(-11, -7); ctx.lineTo(-11, 7); ctx.closePath(); ctx.moveTo(0, 0); ctx.lineTo(11, -7); ctx.lineTo(11, 7); ctx.closePath(); }, COL.red, 2);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); circ(-7, -2, 1.4); circ(-6, 3.5, 1.3); circ(-9.5, 1, 1.1); circ(7, -2, 1.4); circ(6, 3.5, 1.3); circ(9.5, 1, 1.1); ctx.fill();
  paper(() => rr(-3.2, -4, 6.4, 8, 2.5), '#b81d24', 1.5, false);
  ctx.restore();
}

export function drawZeemoSide(x, y, facing, pose, t, cape) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  let rot = 0, bob = 0, legPhase = 0, legAmp = 0, sq = 1;
  if (pose === 'run') { legPhase = t * 22; legAmp = 0.75; bob = -Math.abs(Math.sin(t * 22)) * 3; }
  if (pose === 'jump') rot = -0.15;
  if (pose === 'fall') { rot = 0.1; legAmp = 0; }
  if (pose === 'glide') { rot = 0.05; }
  if (pose === 'spring') rot = -0.8;
  if (pose === 'skid') rot = 0.2;
  if (pose === 'sit') sq = 0.82;
  if (pose === 'stand') { legAmp = 0; }
  ctx.translate(0, bob);
  ctx.scale(1, sq);
  ctx.translate(-12, -6); ctx.rotate(rot); ctx.translate(12, 6);

  if (cape) {
    const f = pose === 'glide' ? 1.8 : 1;
    paper(() => {
      ctx.moveTo(8, -24); ctx.quadraticCurveTo(-12, -34 - f * 2, -34, -28 + Math.sin(t * 14) * 4 * f);
      ctx.lineTo(-38, -6 + Math.sin(t * 12 + 1) * 5 * f); ctx.quadraticCurveTo(-12, -12, 6, -13); ctx.closePath();
    }, COL.red);
  }
  // tail (fluffy, over the back)
  paper(() => ell(-22, -29, 8, 10, -0.6), COL.tan);
  flat(() => ell(-23, -31, 4.5, 6, -0.6), '#e8c48d');
  // legs
  const leg = (lx, ph, fill) => {
    const a = Math.sin(legPhase + ph) * legAmp;
    ctx.save(); ctx.translate(lx, -13); ctx.rotate(pose === 'spring' ? 0.5 : a);
    paper(() => rr(-4, 0, 8, 13, 4), fill, 2);
    ctx.restore();
  };
  leg(-15, Math.PI, '#eadcc6'); leg(11, 0, '#eadcc6');
  // body
  paper(() => ell(-3, -18, 21, 12), COL.white);
  flat(() => ell(-7, -24, 15, 5.5), COL.tan);
  leg(-10, 0, COL.white); leg(15, Math.PI, COL.white);

  // head
  const hx = 16 + (pose === 'bark' ? 3 : 0), hy = -31 + (pose === 'bark' ? 1 : 0);
  drawBowTie(hx - 4, hy + 13, 0.75);
  paper(() => circ(hx, hy, 13), COL.white);
  flat(() => ell(hx - 2, hy - 9, 8, 4.5), COL.tan);
  flat(() => ell(hx + 4, hy - 3, 6, 5.5), COL.patch);
  // muzzle + underbite
  paper(() => ell(hx + 10, hy + 4, 8.5, 6), COL.white, 1.5, false);
  if (pose === 'bark') {
    flat(() => ell(hx + 13, hy + 9, 4.5, 3.4), '#5a1f22');
    ctx.fillStyle = '#fff'; ctx.fillRect(hx + 11, hy + 10, 1.6, 2); ctx.fillRect(hx + 14, hy + 10, 1.6, 2);
  } else {
    ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx + 8, hy + 8); ctx.quadraticCurveTo(hx + 12, hy + 10, hx + 16, hy + 8); ctx.stroke();
    // Ritu's rule: no underbite/teeth in the side (run) poses; the underbite only shows in the idle close-up.
  }
  // eye: near-black with a thin sliver of eye-white (Ritu's cartoon-art rule)
  const blink = (t % 4.2) < 0.12;
  if (blink) { ctx.strokeStyle = COL.eye; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx + 1.5, hy - 3); ctx.lineTo(hx + 6.5, hy - 3); ctx.stroke(); }
  else { flat(() => circ(hx + 3.3, hy - 2.8, 3.3), '#fff'); flat(() => circ(hx + 4.2, hy - 3, 2.9), COL.eye); flat(() => circ(hx + 5.1, hy - 4, 0.9), '#fff'); }
  flat(() => ell(hx + 17.5, hy + 1, 3.6, 3), COL.nose);
  // ear: short, hanging down, darker tip (never perked)
  paper(() => ell(hx - 6, hy + 3, 6, 11, 0.25), COL.tan, 2);
  flat(() => ell(hx - 4.5, hy + 11, 4.8, 3.6, 0.25), COL.tanDark);
  ctx.restore();
}

export function drawZeemoFront(x, y, t, sc = 1) {
  const pant = Math.sin(t * 9);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  paper(() => ell(17, -12, 7, 9, 0.6), COL.tan);
  // haunches + body (breathing)
  paper(() => ell(-13, -7, 9, 8), COL.white);
  paper(() => ell(13, -7, 9, 8), COL.white);
  ctx.save(); ctx.translate(0, -2); ctx.scale(1, 1 + pant * 0.035); ctx.translate(0, 2);
  paper(() => ell(0, -18, 16, 17), COL.white);
  flat(() => ell(-12, -21, 4, 10), COL.tan); flat(() => ell(12, -21, 4, 10), COL.tan);
  ctx.restore();
  paper(() => rr(-10, -11, 8, 11, 4), COL.white, 2);
  paper(() => rr(2, -11, 8, 11, 4), COL.white, 2);
  // head
  const hy = -41 + pant * 0.5;
  paper(() => ell(-15.5, hy + 5, 6, 13, 0.18), COL.tan, 2);
  paper(() => ell(15.5, hy + 5, 6, 13, -0.18), COL.tan, 2);
  flat(() => ell(-16.5, hy + 15, 5, 4, 0.18), COL.tanDark);
  flat(() => ell(16.5, hy + 15, 5, 4, -0.18), COL.tanDark);
  paper(() => circ(0, hy, 16), COL.white);
  flat(() => ell(0, hy - 11, 9, 5), COL.tan);
  flat(() => ell(-7, hy - 2, 6.2, 6), COL.patch); flat(() => ell(7, hy - 2, 6.2, 6), COL.patch);
  const blink = (t % 3.7) < 0.12;
  if (blink) { ctx.strokeStyle = COL.eye; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-10, hy - 2); ctx.lineTo(-3, hy - 2); ctx.moveTo(3, hy - 2); ctx.lineTo(10, hy - 2); ctx.stroke(); }
  else {
    flat(() => { circ(-7.1, hy - 1.7, 3.5); circ(7.1, hy - 1.7, 3.5); }, '#fff');
    flat(() => { circ(-6.5, hy - 2, 3.1); circ(6.5, hy - 2, 3.1); }, COL.eye);
    flat(() => { circ(-5.5, hy - 3, 1); circ(7.5, hy - 3, 1); }, '#fff');
  }
  paper(() => ell(0, hy + 7, 8.5, 6.2), COL.white, 1.5, false);
  // tongue tip out, panting
  flat(() => rr(-2.8, hy + 9.5 + pant * 0.7, 5.6, 6.5 + pant * 1.2, 2.8), COL.tongue);
  ctx.strokeStyle = '#d45d7a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, hy + 11); ctx.lineTo(0, hy + 14 + pant); ctx.stroke();
  ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, hy + 9); ctx.quadraticCurveTo(0, hy + 11.5, 5, hy + 9); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(-3.2, hy + 8, 1.5, 1.8); ctx.fillRect(1.7, hy + 8, 1.5, 1.8); // small underbite
  flat(() => ell(0, hy + 4, 3.8, 2.9), COL.nose);
  drawBowTie(0, hy + 20, 1);
  ctx.restore();
}

export function drawPigeon(e) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, t = e.t;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(e.face || 1, 1);
  if (e.state === 'dive') ctx.rotate(0.45);
  paper(() => { ctx.moveTo(-14, 0); ctx.lineTo(-28, -6); ctx.lineTo(-28, 6); ctx.closePath(); }, '#8e95a3', 2);
  paper(() => ell(0, 0, 17, 12), '#a7aebb');
  ctx.save(); ctx.translate(-2, -4); ctx.rotate(-0.4 + Math.sin(t * 18) * 0.7);
  paper(() => ell(-9, 0, 13, 6), '#8b93a3', 2); ctx.restore();
  flat(() => ell(10, -5, 7, 7), '#7b5ea7'); flat(() => ell(11, -3, 5, 4), '#4fae8b');
  paper(() => circ(14, -12, 7.5), '#b6bcc8', 2);
  flat(() => circ(17, -13, 2.3), '#f08a24'); flat(() => circ(17.4, -13, 1), '#111');
  flat(() => { ctx.moveTo(20.5, -13); ctx.lineTo(27, -10.5); ctx.lineTo(20.5, -9); ctx.closePath(); }, '#4d4d55');
  ctx.strokeStyle = '#e98aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, 11); ctx.lineTo(-4, 15); ctx.moveTo(4, 11); ctx.lineTo(3, 15); ctx.stroke();
  ctx.restore();
}
export function drawBroccoli(e) {
  const cx = e.x + e.w / 2, by = e.y + e.h;
  const squish = e.onGround ? 1 : 1.06;
  ctx.save(); ctx.translate(cx, by); ctx.scale(1 / squish, squish);
  paper(() => rr(-8, -24, 16, 24, 6), '#a8d672');
  paper(() => { circ(-11, -28, 10); circ(0, -35, 11.5); circ(11, -28, 10); circ(-5, -22, 8); circ(6, -22, 8); }, '#3f9b4a');
  flat(() => { circ(-6, -33, 2.4); circ(5, -36, 2.6); circ(10, -27, 2.2); circ(-12, -26, 2); }, '#5cb865');
  flat(() => { circ(-3, -10, 1.9); circ(3, -10, 1.9); }, '#1b2a1c');
  ctx.strokeStyle = '#1b2a1c'; ctx.lineWidth = 1.3; ctx.beginPath();
  ctx.moveTo(-5.5, -14); ctx.lineTo(-1.5, -12.5); ctx.moveTo(5.5, -14); ctx.lineTo(1.5, -12.5);
  ctx.moveTo(-2.5, -5); ctx.quadraticCurveTo(0, -7, 2.5, -5); ctx.stroke();
  ctx.restore();
}
export function drawVacuum(e) {
  const cx = e.x + e.w / 2, by = e.y + e.h, on = e.offT <= 0;
  ctx.save(); ctx.translate(cx, by); ctx.scale((e.face || -1) * -0.8, 0.8);
  if (on && e.chasing) ctx.rotate(Math.sin(time * 30) * 0.02);
  paper(() => rr(-30, -13, 60, 13, 5), '#2f6b45');
  flat(() => { for (let i = -24; i < 26; i += 9) { ctx.rect(i, -10, 4, 7); } }, '#58a571');
  ctx.save(); ctx.translate(2, -12); ctx.rotate(-0.38); paper(() => rr(-3.5, -58, 7, 58, 3), '#6b7178', 2); ctx.restore();
  paper(() => rr(14, -92, 38, 24, 10), '#1f5c3a');
  paper(() => rr(20, -116, 22, 26, 6), 'rgba(215,238,255,.85)', 2);
  flat(() => rr(23, -100, 16, 8, 3), 'rgba(160,150,140,.5)');
  paper(() => rr(44, -122, 8, 34, 4), '#555b62', 2);
  const pulse = on ? (e.chasing ? 0.6 + 0.4 * Math.sin(time * 12) : 0.6) : 0;
  if (on) flat(() => circ(26, -80, 11), 'rgba(125,255,154,' + (0.25 * pulse) + ')');
  paper(() => circ(26, -80, 6.5), on ? '#7dff9a' : '#7a807a', 2);
  flat(() => circ(26, -80, 3), on ? '#e9fff0' : '#5b605b');
  ctx.restore();
  if (!on) { ctx.fillStyle = '#5b5fa8'; ctx.font = 'bold 14px system-ui,sans-serif'; ctx.fillText('z', cx + 14, e.y - 6 - Math.sin(time * 3) * 4); ctx.fillText('Z', cx + 22, e.y - 18 - Math.sin(time * 3 + 1) * 4); }
}
export function drawSlowFx(e) {
  if (e.slowT <= 0 || e.dead) return;
  const cx = e.x + e.w / 2, cy = e.y - 8;
  ctx.strokeStyle = 'rgba(60,140,240,.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = time * 3 + i * 2.1;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 4, 4, 0, Math.PI * 1.5); ctx.stroke();
  }
}
export function drawTreat(x, y, big) {
  const s = big ? 1.6 : 1;
  ctx.save(); ctx.translate(x, y + Math.sin(time * 4 + x) * 3); ctx.rotate(-0.3); ctx.scale(s, s);
  paper(() => { rr(-10, -3.5, 20, 7, 3); circ(-10, -4, 4.2); circ(-10, 4, 4.2); circ(10, -4, 4.2); circ(10, 4, 4.2); }, big ? '#f0c34a' : '#e8b86b', 2.5);
  if (big) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('★', 0, 3); }
  ctx.restore();
}
export function drawCapePickup(x, y) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 3) * 4);
  paper(() => { ctx.moveTo(-6, -16); ctx.lineTo(6, -16); ctx.quadraticCurveTo(18, 4, 15, 16); ctx.quadraticCurveTo(0, 11, -15, 16); ctx.quadraticCurveTo(-18, 4, -6, -16); ctx.closePath(); }, COL.red);
  paper(() => circ(0, -14, 6), '#d7262e', 2); flat(() => circ(0, -14, 4.2), '#fff'); flat(() => circ(0, -14, 3), '#2a5fc4');
  ctx.restore();
}
export function drawPaw(x, y, s, fill, edge = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const b = () => { ctx.moveTo(0, 9); ctx.bezierCurveTo(-11, 4, -9, -3, 0, -1); ctx.bezierCurveTo(9, -3, 11, 4, 0, 9); circ(-8, -6, 3.2); circ(-3, -10, 3.4); circ(3, -10, 3.4); circ(8, -6, 3.2); };
  if (edge) paper(b, fill, 2.5, false); else flat(b, fill);
  ctx.restore();
}
export function drawFlag(x) {
  ctx.save();
  paper(() => rr(x - 3, FLOOR_Y - 160, 6, 160, 3), '#8a5a35', 2);
  const wave = Math.sin(time * 5) * 5;
  paper(() => { ctx.moveTo(x + 3, FLOOR_Y - 158); ctx.quadraticCurveTo(x + 35, FLOOR_Y - 168 + wave, x + 66, FLOOR_Y - 150); ctx.lineTo(x + 66, FLOOR_Y - 108); ctx.quadraticCurveTo(x + 35, FLOOR_Y - 120 + wave, x + 3, FLOOR_Y - 110); ctx.closePath(); }, '#ce1e28');
  drawPaw(x + 34, FLOOR_Y - 132, 1.05, '#fff', false);
  ctx.restore();
}

export const PALS = {
  day: { wall: '#f6e3cf', stripe: '#f0d6bd', sky: '#bfe6ff', floor: '#ead7b7', grout: '#d4bc96', under: '#cdb38c', cushion: '#9fc7e8', tint: null },
  sunset: { wall: '#f8d4c2', stripe: '#f2c1ab', sky: '#ffb47a', floor: '#e9cdb0', grout: '#cfae8c', under: '#c6a17f', cushion: '#a9b8e6', tint: 'rgba(255,140,80,.08)' },
  night: { wall: '#6d6a9e', stripe: '#646199', sky: '#1d2350', floor: '#9d93b4', grout: '#857ba0', under: '#756b90', cushion: '#86a6dc', tint: 'rgba(20,20,70,.18)' }
};
export function drawBurst(b) {
  const p = Math.min(1, b.t / 0.12), a = b.t > 0.6 ? 1 - (b.t - 0.6) / 0.2 : 1;
  const s = 0.6 + 0.5 * p;
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(b.x, b.y - b.t * 20); ctx.scale(s, s); ctx.rotate(-0.08);
  const len = b.text.length;
  const R = 18 + len * 6.2, r2 = R * 0.72;
  paper(() => { for (let i = 0; i < 24; i++) { const ang = i / 24 * Math.PI * 2, rad = i % 2 ? r2 : R; const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad * 0.62; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }, '#ffd23f', 4);
  ctx.font = '900 20px "Arial Black",Impact,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(b.text, 0, 1); ctx.fillStyle = b.color; ctx.fillText(b.text, 0, 1);
  ctx.restore();
}


/** Placeholder wind-up toy car (felt art coming). Origin = bottom centre. t = wheel spin, key = key angle. */
export function drawToyCar(t = 0, key = 0) {
  ctx.save();
  paper(() => rr(-22, -24, 44, 18, 7), '#e3262f');
  paper(() => rr(-12, -34, 22, 12, 5), '#ffe08a');
  flat(() => rr(-8, -31, 7, 7, 2), '#a9d4f5'); flat(() => rr(1, -31, 7, 7, 2), '#a9d4f5');
  flat(() => { circ(-18, -17, 2.2); circ(18, -17, 2.2); }, '#fffaf0');
  for (const x of [-13, 13]) { paper(() => circ(x, -6, 6.5), '#1e2a5a'); ctx.save(); ctx.translate(x, -6); ctx.rotate(t); flat(() => rr(-1.2, -5, 2.4, 10, 1), '#fffaf0'); ctx.restore(); }
  ctx.save(); ctx.translate(-23, -18); ctx.rotate(key);
  flat(() => rr(-6, -1.5, 6, 3, 1), '#b8860b'); flat(() => { ell(-8, -4, 3, 4); ell(-8, 4, 3, 4); }, '#ffd23f');
  ctx.restore();
  ctx.restore();
}
