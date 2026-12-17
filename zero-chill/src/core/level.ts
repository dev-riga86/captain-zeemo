import { T, ROWS, FLOOR_Y, mulberry32 } from './tune';

/* Level chunks (hand-made, stitched in seeded random order). Rows are bottom-aligned.
   # floor  = cushion (one-way)  o treat  e random ground enemy  f maybe pigeon
   B broccoli  V vacuum  S spawn  F goal flag  C hero cape  G big treat
   l low flier (slide under it, or jump over)  L low flier always */
interface Chunk { d?: number; from?: number; rows: string[]; }
const CHUNKS: Chunk[] = [
  { d: 0, rows: ['..o..o..o.....', '..............', '..............', '........e.....', '##############', '##############'] },
  { d: 0, rows: ['.....oo.....ooo.', '...........====.', '...====.........', '.............e..', '################', '################'] },
  { d: 0, rows: ['.....ooo......', '..............', '..e...........', '#####...######', '#####...######'] },
  { d: 1, rows: ['...f......f.....', '................', '..o..o..o..o..o.', '................', '................', '################', '################'] },
  { d: 1, rows: ['....o....o......', '...===..===.....', '.......B.....B..', '################', '################'] },
  { d: 1, rows: ['......oooo......', '......====......', '................', '###..........###', '###..........###'] },
  { d: 2, rows: ['..........ooo.....', '.........=====....', '....==............', '..V...............', '##################', '##################'] },
  { d: 1, from: 4, rows: ['..o.o.o.o.o.o.o..', '.................', '.................', '..........L......', '#################', '#################'] },
  { d: 1, from: 4, rows: ['.....ooo.........', '....=====........', '.................', '.............l...', '#################', '#################'] },
  { d: 2, from: 4, rows: ['...o.o.o....o.o.o....', '.....................', '.....................', '....L.........L......', '#####################', '#####################'] },
  { d: 2, rows: ['......f.........', '................', '..ooo...........', '..===...........', '.........e......', '######...#######', '######...#######'] },
];
const START: Chunk = { rows: ['............', '............', '..S.........', '############', '############'] };
const END: Chunk = { rows: ['..o.o.o.........', '................', '......F.........', '################', '################'] }; // extra floor after the goal so it sits mid-screen, clear of the touch buttons

export type EnemyType = 'broccoli' | 'vacuum' | 'pigeon' | 'car';
export interface Body { x: number; y: number; w: number; h: number; vx: number; vy: number; onGround: boolean; hitWall?: number; groundTile?: string; }
export interface Enemy extends Body {
  type: EnemyType; dead: boolean; deadT: number; slowT: number; t: number; face: number;
  hx: number; hy: number; hopT?: number; dir?: number; offT?: number; chasing?: boolean;
  state?: 'fly' | 'dive' | 'rise' | 'low'; cool?: number; dvx?: number; dvy?: number; diveT?: number;
}
export type Mutator = 'none' | 'double' | 'slippery' | 'lowgrav';
export const MUTATOR_TEXT: Record<Mutator, string> = { none: '', double: 'Treats x2!', slippery: 'Slippery floor!', lowgrav: 'Floaty paws (low gravity)!' };
export type Pal = 'day' | 'sunset' | 'night';
/** story = Journey level n; hard = Zero Chill Mode remix of level n; daily = Daily Zoomies (seed = yyyymmdd); endless = Endless Run */
export type Mode = 'story' | 'hard' | 'daily' | 'endless';

export interface Level {
  n: number; cols: number; width: number; tiles: string[][];
  enemies: Enemy[]; treats: { x: number; y: number }[]; pickups: { type: 'cape' | 'big' | 'bone'; x: number; y: number }[];
  spawn: { x: number; y: number }; flag: { x: number } | null; name: string; pal: Pal; mutator: Mutator; age: number; mode: Mode; seed: number;
}

function fullRows(ch: Chunk) {
  const w = Math.max(...ch.rows.map(r => r.length));
  const rows = ch.rows.map(r => r.padEnd(w, '.'));
  while (rows.length < ROWS) rows.unshift('.'.repeat(w));
  return { w, rows };
}

export function makeEnemy(type: EnemyType, c: number, r: number, low = false): Enemy {
  const e: Enemy = { type, x: 0, y: 0, w: 30, h: 40, vx: 0, vy: 0, onGround: false, dead: false, deadT: 0, slowT: 0, t: Math.random() * 6, face: -1, hx: 0, hy: 0 };
  if (type === 'broccoli') { e.w = 30; e.h = 40; e.hopT = 0.6 + Math.random(); }
  if (type === 'vacuum') { e.w = 46; e.h = 62; e.dir = -1; e.offT = 0; e.chasing = false; }
  if (type === 'pigeon') { e.w = 34; e.h = 24; e.state = 'fly'; e.cool = 0; }
  if (type === 'car') { e.w = 44; e.h = 28; e.dir = -1; e.hopT = 2 + Math.random(); e.offT = 0; }
  e.x = c * T + (T - e.w) / 2;
  e.y = type === 'pigeon' ? r * T + (T - e.h) / 2 : (r + 1) * T - e.h;
  if (low) { e.state = 'low'; e.y = FLOOR_Y - 22 - e.h; }
  e.hx = e.x; e.hy = e.y;
  return e;
}

/** Stage 1 (Living Room) ground enemy. The broccoli comes back in the Kitchen stage. */
const GROUND: EnemyType = 'car';

export function buildLevel(n: number, mode: Mode = 'story', seed = 0): Level {
  const story = mode === 'story' || mode === 'hard';
  const rng = mulberry32(story ? n * 7919 + 13 : seed * 31 + (mode === 'endless' ? 999 : 7));
  // levels 1-3 keep their tuned length; later levels grow slowly (30 per stage)
  const len = mode === 'endless' ? 60 : mode === 'daily' ? 12 : n <= 3 ? 4 + n * 2 : Math.min(10 + Math.floor((n - 3) / 3), 18);
  const maxD = !story ? 2 : n <= 1 ? 0 : n <= 3 ? 1 : 2;
  const nEff = story ? n : 99;
  const seq: Chunk[] = [START];
  let prev = -1;
  for (let i = 0; i < len; i++) {
    // Endless ramps up: easy pieces first, everything after ~10 pieces
    const dCap = mode === 'endless' ? (i < 4 ? 0 : i < 10 ? 1 : 2) : maxD;
    const pool = CHUNKS.filter(c => (c.d ?? 0) <= dCap && (c.from ?? 0) <= nEff);
    let k: number;
    do { k = Math.floor(rng() * pool.length); } while (k === prev && pool.length > 1);
    prev = k; seq.push(pool[k]);
  }
  // Level 4 teaches the slide: a guaranteed low flier early on
  if (story && n === 4) seq.splice(2, 0, CHUNKS.find(c => c.from === 4)!);
  seq.push(END);
  const hard = mode === 'hard', nE = story ? n : mode === 'endless' ? 6 : 8; // enemy density level
  const total = seq.reduce((s, c) => s + fullRows(c).w, 0);
  const tiles: string[][] = [];
  for (let r = 0; r < ROWS; r++) tiles.push(new Array(total).fill('.'));
  const L: Level = {
    n, cols: total, width: total * T, tiles, enemies: [], treats: [], pickups: [],
    spawn: { x: 2 * T, y: FLOOR_Y - 40 }, flag: null,
    name: mode === 'daily' ? 'Daily Zoomies' : mode === 'endless' ? 'Endless Run' : hard ? 'Zero Chill Mode · Level ' + n : 'Level ' + n,
    pal: (['day', 'sunset', 'night'] as Pal[])[((story ? n : seed) - 1 + 300) % 3],
    mutator: mode === 'endless' ? 'none' : !story ? (['double', 'slippery', 'lowgrav', 'none'] as Mutator[])[Math.floor(rng() * 4)] : n === 1 ? 'none' : n === 2 ? 'double' : n === 3 ? 'slippery' : (['double', 'slippery', 'lowgrav', 'none'] as Mutator[])[Math.floor(rng() * 4)],
    age: 0, mode, seed,
  };
  const midChunk = Math.floor(seq.length / 2);
  const capeChunk = Math.max(2, Math.floor(seq.length * 0.35));
  let x0 = 0;
  seq.forEach((ch, ci) => {
    const { w, rows } = fullRows(ch);
    const dy = ch !== START && ch !== END && rng() < 0.4 ? 1 : 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < w; c++) {
      const s = rows[r][c], X = x0 + c;
      const r2 = r < 9 && '=ofCG'.includes(s) ? Math.min(8, r + dy) : r;
      if (s === '#') tiles[r][X] = '#';
      else if (s === '=') tiles[r2][X] = '=';
      else if (s === 'o') { if (rng() < (hard ? 0.6 : 0.88)) L.treats.push({ x: X * T + T / 2, y: r2 * T + T / 2 }); }
      else if (s === 'e' && X < 16) { /* keep the start calm */ }
      else if (s === 'e') { if (hard || rng() < 0.55 + 0.12 * nE) L.enemies.push(makeEnemy(nE >= 2 && rng() < (hard ? 0.5 : 0.35) ? 'vacuum' : GROUND, X, r)); }
      else if (s === 'f') { if (hard || rng() < 0.5 + 0.15 * nE) L.enemies.push(makeEnemy('pigeon', X, r2)); }
      else if (s === 'L' && X >= 16) L.enemies.push(makeEnemy('pigeon', X, r, true));
      else if (s === 'l' && X >= 16) { if (hard || rng() < 0.5 + 0.12 * nE) L.enemies.push(makeEnemy('pigeon', X, r, true)); }
      else if (s === 'B') L.enemies.push(makeEnemy(GROUND, X, r));
      else if (s === 'V') L.enemies.push(makeEnemy('vacuum', X, r));
      else if (s === 'S') L.spawn = { x: X * T + 6, y: FLOOR_Y - 40 };
      else if (s === 'F') L.flag = { x: X * T + T / 2 };
    }
    if (mode === 'endless' ? ci % 15 === 7 : ci === midChunk && !hard) L.pickups.push({ type: 'big', x: (x0 + 3) * T + T / 2, y: 6 * T + T / 2 });
    // Golden bone (#42): one hidden collectible per story level, very high up near the end
    if (mode === 'story' && ci === seq.length - 3) L.pickups.push({ type: 'bone', x: (x0 + Math.min(w - 3, 6)) * T + T / 2, y: 4 * T + 10 });
    // Hero Cape: hidden once per level, high up (needs the spring double jump)
    if (mode === 'endless' ? ci % 20 === 12 : ci === capeChunk) L.pickups.push({ type: 'cape', x: (x0 + Math.min(w - 2, 4)) * T + T / 2, y: 5 * T + 8 });
    x0 += w;
  });
  return L;
}
