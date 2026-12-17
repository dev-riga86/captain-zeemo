import Phaser from 'phaser';
import { STICKERS } from '../core/stickers';
// Felt gameplay sheets (G-001..G-007, asset thread 17 Dec). One row of equal cells, shared feet baseline.
// Zeemo faces right; enemies face left; helicopter is centred.
export const FELT = {
  run: { key: 'g_run', file: 'zeemo-run-8', w: 263, h: 221, oy: 217 / 221 },
  poses: { key: 'g_poses', file: 'zeemo-poses-8', w: 264, h: 229, oy: 225 / 229 },
  crun: { key: 'g_crun', file: 'zeemo-cape-run-8', w: 264, h: 227, oy: 223 / 227 },
  cposes: { key: 'g_cposes', file: 'zeemo-cape-poses-8', w: 264, h: 249, oy: 245 / 249 },
  idle: { key: 'g_idle', file: 'zeemo-idle-front-4', w: 209, h: 264, oy: 260 / 264 },
  heli: { key: 'g_heli', file: 'enemy-helicopter-6', w: 255, h: 264, oy: 0.5 },
  car: { key: 'g_car', file: 'enemy-toycar-6', w: 264, h: 219, oy: 215 / 219 },
  vac: { key: 'g_vac', file: 'enemy-vacuum-5', w: 264, h: 189, oy: 185 / 189 },
  pick: { key: 'g_pick', file: 'pickups-4', w: 200, h: 161, oy: 0.5 },
  props: { key: 'g_props', file: 'livingroom-props-6', w: 392, h: 351, oy: 1 },
  house: { key: 'g_house', file: 'goal-doghouse-2', w: 449, h: 520, oy: 510 / 520 },
  cush: { key: 'g_cush', file: 'cushions-3', w: 200, h: 156, oy: 30 / 156 },
} as const;
export type FeltKey = keyof typeof FELT;
/** zeemo-poses-8 order */
export const POSE_IDX: Record<string, number> = { stand: 0, jump: 1, fall: 2, spring: 3, skid: 4, sit: 5, bark: 6, slide: 7 };
/** zeemo-cape-poses-8 order (no cape bark/slide: use stand) */
export const CAPE_IDX: Record<string, number> = { stand: 0, jump: 1, fall: 2, spring: 3, skid: 4, sit: 5, glide: 6, dive: 7, bark: 0, slide: 0 };
/** idle loop: sit, pant, pant-tilt, pant, ... blink */
export const IDLE_SEQ = [0, 1, 2, 1, 0, 1, 2, 1, 0, 3];
/** world scale so Zeemo's run body is ~2 tiles (96 px) */
/** dog house goal: doorway centre (x) in the cell = the finish line; drawn ~3 tiles tall */
export const HOUSE_DOOR_X = 162 / 449, HOUSE_S = 0.3;
export const ZS = 0.3, IDLE_S = 0.27, CAR_S = 0.25, VAC_S = 0.3, HELI_S = 0.26;
export function loadFelt(load: Phaser.Loader.LoaderPlugin) {
  load.image('g_lr_bg', '/shared/gameplay/livingroom-bg-strip.webp'); // 1298x576, floor top at row 479
  load.image('bg_jlr_wide', '/shared/backgrounds/journey-living-wide.webp'); // G-011a stage 1 Journey backdrop
  load.image('bg_jlr_tall', '/shared/backgrounds/journey-living-tall.webp'); // G-011b
  for (const st of STICKERS) load.image('st_' + st.id, `/shared/stickers/${st.file}.webp`);
  load.image('road_indoor', '/shared/ui/road-indoor-felt.webp'); // G-014 felt runner, tiles left-right
  for (const f of Object.values(FELT)) load.spritesheet(f.key, `/shared/gameplay/${f.file}.webp`, { frameWidth: f.w, frameHeight: f.h });
}
/** Felt art is used only if every sheet loaded with the frames we expect (a stale or broken file falls back to the placeholder art). */
const NEED: Record<string, number> = { g_run: 8, g_poses: 8, g_crun: 8, g_cposes: 8, g_idle: 4, g_heli: 6, g_car: 6, g_vac: 5, g_pick: 4, g_props: 5, g_house: 2, g_cush: 3 };
export const hasFelt = (scene: Phaser.Scene) => Object.entries(NEED).every(([k, n]) => scene.textures.exists(k) && scene.textures.get(k).frameTotal - 1 >= n);
/** pickups-4 order */
export const PICK_IDX = { treat: 0, big: 1, bone: 2, cape: 3 } as const;
/** livingroom-props-6: window, lamp, frame, shelf, sofa, rug. wall = hung on the wall (parallax with the wallpaper) */
export const LR_PROPS = [
  { f: 0, s: 0.5, bottom: 300, wall: true },
  { f: 1, s: 0.56, bottom: 480, wall: false },
  { f: 2, s: 0.42, bottom: 250, wall: true },
  { f: 3, s: 0.45, bottom: 330, wall: true },
  { f: 4, s: 0.62, bottom: 480, wall: false },
];
