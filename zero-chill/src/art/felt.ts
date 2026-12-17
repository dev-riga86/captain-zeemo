import Phaser from 'phaser';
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
} as const;
export type FeltKey = keyof typeof FELT;
/** zeemo-poses-8 order */
export const POSE_IDX: Record<string, number> = { stand: 0, jump: 1, fall: 2, spring: 3, skid: 4, sit: 5, bark: 6, slide: 7 };
/** zeemo-cape-poses-8 order (no cape bark/slide: use stand) */
export const CAPE_IDX: Record<string, number> = { stand: 0, jump: 1, fall: 2, spring: 3, skid: 4, sit: 5, glide: 6, dive: 7, bark: 0, slide: 0 };
/** idle loop: sit, pant, pant-tilt, pant, ... blink */
export const IDLE_SEQ = [0, 1, 2, 1, 0, 1, 2, 1, 0, 3];
/** world scale so Zeemo's run body is ~2 tiles (96 px) */
export const ZS = 0.38, IDLE_S = 0.34, CAR_S = 0.25, VAC_S = 0.3, HELI_S = 0.26;
export function loadFelt(load: Phaser.Loader.LoaderPlugin) {
  for (const f of Object.values(FELT)) load.spritesheet(f.key, `/shared/gameplay/${f.file}.webp`, { frameWidth: f.w, frameHeight: f.h });
}
export const hasFelt = (scene: Phaser.Scene) => scene.textures.exists('g_run');
