// Bakes the code-drawn placeholder art into ONE texture atlas (cheap on mid-range Android GPUs).
import Phaser from 'phaser';
import * as D from './draw';
import { PROPS, PALETTES } from './props';

export const ART_SCALE = 2; // bake at 2x for crisp phones; sprites are shown at 1/ART_SCALE
type Frame = { name: string; w: number; h: number; ox: number; oy: number; draw: () => void; k?: number };
/** Background props are baked at 1x (they sit at 55% opacity behind the action). */
export const PROP_SCALE = 1;

export const SIDE_POSES = ['stand', 'jump', 'fall', 'spring', 'skid', 'sit', 'bark', 'glide'] as const;
export const RUN_FRAMES = 8, CAPE_FRAMES = 4, PANT_FRAMES = 8, FLAG_FRAMES = 6;

function frames(): Frame[] {
  const F: Frame[] = [];
  const add = (name: string, w: number, h: number, ox: number, oy: number, draw: () => void) => F.push({ name, w, h, ox, oy, draw });
  // Zeemo side view, origin = feet centre
  const zw = 110, zh = 90, zox = 58, zoy = 78;
  for (const cape of [false, true]) {
    const c = cape ? 'c' : 'n';
    for (let i = 0; i < RUN_FRAMES; i++) add(`z_${c}_run_${i}`, zw, zh, zox, zoy, () => D.drawZeemoSide(0, 0, 1, 'run', (i / RUN_FRAMES) * (Math.PI * 2 / 22), cape));
    for (const p of SIDE_POSES) {
      if (p === 'glide' && !cape) continue;
      const n = cape ? CAPE_FRAMES : 1;
      for (let i = 0; i < n; i++) add(`z_${c}_${p}_${i}`, zw, zh, zox, zoy, () => D.drawZeemoSide(0, 0, 1, p, 0.5 + i * 0.11, cape));
    }
  }
  // Zeemo front idle (sitting, tongue out, panting)
  for (let i = 0; i < PANT_FRAMES; i++) add(`z_idle_${i}`, 60, 80, 30, 74, () => D.drawZeemoFront(0, 0, 0.5 + (i / PANT_FRAMES) * (Math.PI * 2 / 9), 1));
  // enemies (drawn with e at origin box)
  const E = (o: any) => Object.assign({ x: 0, y: 0, w: 0, h: 0, face: 1, t: 0, onGround: true, offT: 0, chasing: false, state: 'fly' }, o);
  for (let i = 0; i < 4; i++) add(`pigeon_fly_${i}`, 70, 50, 35, 25, () => D.drawPigeon(E({ x: -17, y: -12, w: 34, h: 24, t: i * 0.087 })));
  add('pigeon_dive', 70, 60, 35, 30, () => D.drawPigeon(E({ x: -17, y: -12, w: 34, h: 24, state: 'dive' })));
  for (let i = 0; i < 4; i++) add(`car_${i}`, 64, 50, 32, 44, () => D.drawToyCar(i * 0.8, i * Math.PI / 2));
  add('broc_ground', 50, 56, 25, 50, () => D.drawBroccoli(E({ x: -15, y: -40, w: 30, h: 40, onGround: true })));
  add('broc_air', 50, 60, 25, 54, () => D.drawBroccoli(E({ x: -15, y: -40, w: 30, h: 40, onGround: false })));
  for (let i = 0; i < 4; i++) add(`vac_on_${i}`, 90, 112, 45, 104, () => { D.setTime(i * 0.13); D.drawVacuum(E({ x: -23, y: -62, w: 46, h: 62, face: -1, offT: 0, chasing: true })); });
  add('vac_off', 90, 112, 45, 104, () => { D.setTime(0); D.drawVacuum(E({ x: -23, y: -62, w: 46, h: 62, face: -1, offT: 1 })); });
  // pickups + flag + paws
  add('treat', 40, 30, 20, 15, () => { D.setTime(0); D.drawTreat(0, -Math.sin(0) * 3, false); });
  add('treat_big', 60, 44, 30, 22, () => { D.setTime(0); D.drawTreat(0, 0, true); });
  add('cape', 44, 44, 22, 22, () => { D.setTime(0); D.drawCapePickup(0, 0); });
  for (let i = 0; i < FLAG_FRAMES; i++) add(`flag_${i}`, 80, 172, 6, 166, () => { D.setTime((i / FLAG_FRAMES) * (Math.PI * 2 / 5)); D.drawFlag(0 - 0); });
  for (const [k, fill] of [['paw_red', '#ce1e28'], ['paw_white', '#ffffff'], ['paw_empty', 'rgba(255,255,255,.35)']] as const)
    add(k, 30, 30, 15, 15, () => D.drawPaw(0, 0, 1.15, fill));
  add('bowtie', 34, 24, 17, 12, () => D.drawBowTie(0, 0, 1.3));
  // comic bursts
  for (const [txt, col] of [['OOF!', '#e3262f'], ['WOOF!', '#2a7de1'], ['POW!', '#e3262f'], ['SAT ON IT!', '#e3262f'], ['HERO CAPE!', '#e3262f'], ['YUM!', '#e08a00']]) {
    const R = 18 + txt.length * 6.2;
    add('burst_' + txt, Math.ceil(R * 2 + 12), Math.ceil(R * 1.4 + 12), Math.ceil(R + 6), Math.ceil(R * 0.7 + 6), () => D.drawBurst({ x: 0, y: 0, text: txt, color: col, t: 0.12 }));
  }
  // background props + cushion tiles, one per palette
  for (const pal of PALETTES) for (const [k, pr] of Object.entries(PROPS) as any) {
    if ((k === 'frame' || k === 'shelf') && pal !== 'day') continue; // same in every palette
    const [x0, y0, x1, y1] = pr.b;
    add(`prop_${k}_${pal}`, x1 - x0, y1 - y0, -x0, -y0, () => pr.draw(pal));
    if (k !== 'cushion') F[F.length - 1].k = PROP_SCALE;
  }
  return F;
}

/** Draws every frame into one canvas and registers it as texture 'art' with named frames. */
export function bakeAtlas(scene: Phaser.Scene) {
  const list = frames(), W = 2048;
  let x = 0, y = 0, rowH = 0;
  const pos = list.map(f => {
    const K = f.k ?? ART_SCALE, w = Math.ceil(f.w * K) + 2, h = Math.ceil(f.h * K) + 2;
    if (x + w > W) { x = 0; y += rowH; rowH = 0; }
    const p = { x, y, w, h }; x += w; rowH = Math.max(rowH, h); return p;
  });
  const H = y + rowH;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  D.setCtx(c);
  list.forEach((f, i) => {
    const p = pos[i];
    const K = f.k ?? ART_SCALE; c.save(); c.translate(p.x + 1, p.y + 1); c.scale(K, K); c.translate(f.ox, f.oy);
    f.draw(); c.restore();
  });
  const tex = scene.textures.addCanvas('art', canvas)!;
  list.forEach((f, i) => {
    const p = pos[i];
    const K = f.k ?? ART_SCALE; const fr = tex.add(f.name, 0, p.x + 1, p.y + 1, Math.ceil(f.w * K), Math.ceil(f.h * K));
    // custom pivot so sprites can be placed by feet/centre like the prototype
    if (fr) { fr.customPivot = true; fr.pivotX = f.ox / f.w; fr.pivotY = f.oy / f.h; }
  });
  return { w: W, h: H, count: list.length };
}
