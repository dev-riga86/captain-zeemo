// Tuning carried over 1:1 from the feel prototype (prototype/captain-zeemo-feel.html).
export const T = 48;
export const ROWS = 12;
export const WORLD_H = T * ROWS;
export const FLOOR_Y = 10 * T;
/** Logical world height shown on screen in landscape (prototype VIEW_H). */
export const VIEW_H = 432;

export const TUNE = {
  gravity: 2300, maxFall: 900,
  accelGround: 2600, accelAir: 1600, friction: 2800, maxRun: 310,
  jumpVel: 820, jumpCut: 0.45, springVel: 660,
  coyote: 0.09, buffer: 0.12,
  stompBounce: 470, stompBounceHeld: 700,
  glideFall: 110,
  // Big Woof (Ritu, 15 Dec): slows everything on screen except Zeemo
  barkRadius: 190, barkSlow: 0.25, barkSlowTime: 3, barkCooldown: 4,
  // Hero Cape = Hero Mode (idea #20): fly, run faster, knock enemies away
  heroTime: 10, heroRun: 1.3, heroFlyVel: 340, heroThrust: 3600,
  invuln: 1.4, idleDelay: 0.5,
  enemyGrace: 1.2,
  // Slide (idea #37): low belly-slide under low fliers
  slideTime: 0.55, slideSpeed: 400, slideFriction: 520, slideMin: 140, standH: 38, slideH: 20,
};

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(i: number) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
