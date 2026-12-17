// Pure game simulation (no Phaser): ported from the feel prototype so the feel stays identical.
import { T, ROWS, WORLD_H, FLOOR_Y, VIEW_H, TUNE, clamp } from './tune';
import { buildLevel, Level, Enemy, Body, Mode } from './level';

export interface Input { left: boolean; right: boolean; jump: boolean; bark: boolean; jumpPressed: boolean; barkPressed: boolean; slide?: boolean; }
export interface Player extends Body {
  facing: number; coy: number; buf: number; canDouble: boolean; jumping: boolean; springT: number;
  barkCd: number; barkT: number; paws: number; inv: number; cape: boolean; gliding: boolean; heroT: number;
  idleT: number; sitT: number; skid: boolean; safe: { x: number; y: number }; runT: number; prevBottom: number; slideT: number;
}
export type Pose = 'slide' | 'bark' | 'sit' | 'spring' | 'glide' | 'jump' | 'fall' | 'skid' | 'idle' | 'run' | 'stand';

export type SimEvent =
  | { k: 'sfx'; name: string }
  | { k: 'burst'; x: number; y: number; text: string; color: string }
  | { k: 'puff'; x: number; y: number; color: string; n: number; sp: number }
  | { k: 'ring'; x: number; y: number }
  | { k: 'float'; x: number; y: number; text: string }
  | { k: 'stomp'; e: Enemy }
  | { k: 'pickup'; i: number }
  | { k: 'treat'; x: number; y: number }
  | { k: 'respawn' }
  | { k: 'woof' } | { k: 'hero'; on: boolean }
  | { k: 'clear' } | { k: 'over' };

export class Sim {
  L: Level; P: Player; score = 0; done: null | 'clear' | 'over' = null; bone = false;
  events: SimEvent[] = [];
  constructor(n: number, mode: Mode = 'story', seed = 0) {
    this.L = buildLevel(n, mode, seed);
    const L = this.L;
    this.P = {
      x: L.spawn.x, y: L.spawn.y, w: 36, h: 38, vx: 0, vy: 0, facing: 1, onGround: false,
      coy: 0, buf: 0, canDouble: true, jumping: false, springT: 0, barkCd: 0, barkT: 0,
      paws: 3, inv: 0, cape: false, gliding: false, heroT: 0, idleT: 0, sitT: 0, skid: false,
      safe: { x: L.spawn.x, y: L.spawn.y }, runT: 0, prevBottom: 0, slideT: 0,
    };
  }
  private ev(e: SimEvent) { this.events.push(e); }
  private cam = 0; private viewW = 800;

  tileAt(c: number, r: number) {
    if (c < 0 || c >= this.L.cols) return '#';
    if (r < 0 || r >= ROWS) return '.';
    return this.L.tiles[r][c];
  }
  moveBody(b: Body, dt: number) {
    b.hitWall = 0;
    b.x += b.vx * dt;
    const top = Math.floor(b.y / T), bot = Math.floor((b.y + b.h - 1) / T);
    if (b.vx > 0) { const c = Math.floor((b.x + b.w) / T); for (let r = top; r <= bot; r++) if (this.tileAt(c, r) === '#') { b.x = c * T - b.w; b.vx = 0; b.hitWall = 1; break; } }
    else if (b.vx < 0) { const c = Math.floor(b.x / T); for (let r = top; r <= bot; r++) if (this.tileAt(c, r) === '#') { b.x = (c + 1) * T; b.vx = 0; b.hitWall = -1; break; } }
    const prevBottom = b.y + b.h;
    b.y += b.vy * dt; b.onGround = false;
    const l = Math.floor((b.x + 1) / T), rgt = Math.floor((b.x + b.w - 2) / T);
    if (b.vy > 0) {
      const r = Math.floor((b.y + b.h) / T);
      for (let c = l; c <= rgt; c++) {
        const t = this.tileAt(c, r);
        if (t === '#' || (t === '=' && prevBottom <= r * T + 1)) { b.y = r * T - b.h; b.vy = 0; b.onGround = true; b.groundTile = t; break; }
      }
    } else if (b.vy < 0) {
      const r = Math.floor(b.y / T);
      for (let c = l; c <= rgt; c++) if (this.tileAt(c, r) === '#') { b.y = (r + 1) * T; b.vy = 0; break; }
    }
  }
  overlap(a: Body, b: Body, s = 5) { return a.x + s < b.x + b.w - s && a.x + a.w - s > b.x + s && a.y + s < b.y + b.h - s && a.y + a.h - s > b.y + s; }

  pose(): Pose {
    const P = this.P;
    if (P.slideT > 0) return 'slide';
    if (P.barkT > 0) return 'bark';
    if (P.sitT > 0) return 'sit';
    if (!P.onGround) { if (P.springT > 0) return 'spring'; if (P.gliding) return 'glide'; return P.vy < 0 ? 'jump' : 'fall'; }
    if (P.skid) return 'skid';
    if (P.idleT > TUNE.idleDelay) return 'idle';
    if (Math.abs(P.vx) > 1) return 'run';
    return 'stand';
  }

  /** cam/viewW are only used to freeze far-away enemies, like the prototype. */
  update(dt: number, input: Input, cam: number, viewW: number) {
    if (this.done) return;
    this.cam = cam; this.viewW = viewW;
    this.L.age += dt;
    this.updatePlayer(dt, input);
    this.updateEnemies(dt, input, cam, viewW);
    this.updatePickups();
  }

  private hurt(fall: boolean) {
    const P = this.P;
    if (!fall && P.inv > 0) return;
    if (!fall && P.heroT > 0) return; // Hero Mode: nothing hurts
    P.paws--; P.inv = TUNE.invuln; this.ev({ k: 'sfx', name: 'hurt' });
    this.ev({ k: 'burst', x: P.x + P.w / 2, y: P.y - 10, text: 'OOF!', color: '#e3262f' });
    if (fall) { P.x = P.safe.x; P.y = P.safe.y - 6; P.vx = 0; P.vy = 0; this.ev({ k: 'respawn' }); }
    else { P.vx = -P.facing * 260; P.vy = -380; }
    if (P.paws <= 0) { this.done = 'over'; this.ev({ k: 'over' }); }
  }

  /** Room above a sliding Zeemo to stand up again? */
  private roomToStand() {
    const P = this.P, top = P.y + P.h - TUNE.standH;
    const r = Math.floor(top / T), l = Math.floor((P.x + 1) / T), rg = Math.floor((P.x + P.w - 2) / T);
    for (let c = l; c <= rg; c++) if (this.tileAt(c, r) === '#') return false;
    return true;
  }
  private setHeight(h: number) { const P = this.P; P.y += P.h - h; P.h = h; }

  private updatePlayer(dt: number, input: Input) {
    const P = this.P, L = this.L;
    const G = L.mutator === 'lowgrav' ? 0.7 : 1;
    const slip = L.mutator === 'slippery' && P.onGround && P.groundTile === '#' ? 0.22 : 1;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    // Slide (#37): start on the ground, ends after slideTime / on jump / when sliding off a ledge
    if (P.slideT > 0) {
      P.slideT -= dt;
      const wantUp = input.jumpPressed || !P.onGround || (P.slideT <= 0 && !input.slide);
      if (wantUp && this.roomToStand()) { P.slideT = 0; this.setHeight(TUNE.standH); }
      else if (P.slideT <= 0) P.slideT = 0.05;
    } else if (input.slide && P.onGround && P.heroT <= 0 && !input.jumpPressed) {
      P.slideT = TUNE.slideTime; this.setHeight(TUNE.slideH);
      if (dir) P.facing = dir;
      P.vx = P.facing * Math.max(Math.abs(P.vx), TUNE.slideSpeed);
      this.ev({ k: 'sfx', name: 'slide' });
      this.ev({ k: 'puff', x: P.x + P.w / 2 - P.facing * 14, y: P.y + P.h, color: '#ffffff', n: 6, sp: 90 });
    }
    const sliding = P.slideT > 0;
    if (sliding) {
      P.skid = false;
      const v = Math.max(TUNE.slideMin, Math.abs(P.vx) - TUNE.slideFriction * dt);
      P.vx = Math.sign(P.vx || P.facing) * v;
    } else if (dir) {
      P.skid = P.onGround && Math.sign(P.vx) === -dir && Math.abs(P.vx) > 140;
      const a = P.onGround ? TUNE.accelGround * slip : TUNE.accelAir;
      P.vx += dir * a * (P.skid ? 1.5 : 1) * dt; P.facing = dir;
    } else {
      P.skid = false;
      if (P.onGround) { const f = TUNE.friction * slip * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f; }
      else P.vx *= 1 - 1.2 * dt;
    }
    const maxRun = TUNE.maxRun * (P.heroT > 0 ? TUNE.heroRun : 1);
    P.vx = clamp(P.vx, -maxRun, maxRun);

    if (P.onGround) { P.coy = TUNE.coyote; P.canDouble = true; } else P.coy -= dt;
    P.buf = input.jumpPressed ? TUNE.buffer : P.buf - dt;
    if (sliding) P.buf = 0;
    if (P.buf > 0 && P.coy > 0) {
      P.vy = -TUNE.jumpVel * (G < 1 ? 0.9 : 1); P.coy = 0; P.buf = 0; P.jumping = true; this.ev({ k: 'sfx', name: 'jump' });
    } else if (input.jumpPressed && !sliding && P.coy <= 0 && P.canDouble) {
      P.vy = -TUNE.springVel; P.canDouble = false; P.springT = 0.35; P.jumping = true; P.buf = 0; this.ev({ k: 'sfx', name: 'spring' });
      this.ev({ k: 'puff', x: P.x + P.w / 2, y: P.y + P.h, color: '#ffffff', n: 6, sp: 120 });
    }
    if (!input.jump && P.jumping && P.vy < 0) { P.vy *= TUNE.jumpCut; P.jumping = false; }
    if (P.vy >= 0) P.jumping = false;

    P.vy += TUNE.gravity * G * dt;
    P.gliding = false;
    if (P.heroT > 0) {
      // Hero Mode: hold jump to fly
      if (input.jump && !P.onGround && !(P.jumping && P.vy < -TUNE.heroFlyVel)) { P.vy = Math.max(P.vy - TUNE.heroThrust * dt, -TUNE.heroFlyVel); P.gliding = true; }
      P.heroT -= dt;
      if (P.heroT <= 0) { P.heroT = 0; P.cape = false; this.ev({ k: 'hero', on: false }); this.ev({ k: 'burst', x: P.x + P.w / 2, y: P.y - 20, text: 'BYE CAPE!', color: '#e3262f' }); this.ev({ k: 'puff', x: P.x + P.w / 2, y: P.y, color: '#e3262f', n: 10, sp: 140 }); }
    }
    P.vy = Math.min(P.vy, TUNE.maxFall);

    P.prevBottom = P.y + P.h;
    this.moveBody(P, dt);
    // keep Zeemo inside the visible band (the view shows the bottom VIEW_H of the world)
    const ceil = P.heroT > 0 ? WORLD_H - VIEW_H + 70 : -T;
    if (P.y < ceil) { P.y = ceil; if (P.vy < 0) P.vy = 0; }

    if (P.onGround && P.groundTile === '#' && this.tileAt(Math.floor(P.x / T), 10) === '#' && this.tileAt(Math.floor((P.x + P.w) / T), 10) === '#') P.safe = { x: P.x, y: P.y };

    P.barkCd = Math.max(0, P.barkCd - dt); P.barkT = Math.max(0, P.barkT - dt);
    if (input.barkPressed && P.barkCd <= 0) {
      P.barkCd = TUNE.barkCooldown; P.barkT = 0.3; this.ev({ k: 'sfx', name: 'bark' });
      const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
      this.ev({ k: 'ring', x: cx + P.facing * 14, y: cy - 8 });
      this.ev({ k: 'burst', x: cx + P.facing * 40, y: cy - 40, text: 'WOOF!', color: '#2a7de1' });
      // Big Woof: everything on screen (except Zeemo) slows down
      this.ev({ k: 'woof' });
      const a = this.cam - 60, b = this.cam + this.viewW + 60;
      for (const e of L.enemies) if (!e.dead && e.x + e.w > a && e.x < b) e.slowT = TUNE.barkSlowTime;
    }

    P.inv = Math.max(0, P.inv - dt); P.springT = Math.max(0, P.springT - dt); P.sitT = Math.max(0, P.sitT - dt);
    if (P.onGround && dir === 0 && Math.abs(P.vx) < 1 && P.barkT <= 0) P.idleT += dt; else P.idleT = 0;
    if (P.onGround && Math.abs(P.vx) > 1) P.runT += dt * (Math.abs(P.vx) / TUNE.maxRun);

    if (P.y > WORLD_H + 60) this.hurt(true);
    if (L.flag && P.x + P.w > L.flag.x && !this.done) {
      this.score += P.paws * 100; this.done = 'clear'; this.ev({ k: 'clear' });
    }
  }

  private updateEnemies(dt: number, input: Input, cam: number, viewW: number) {
    const L = this.L, P = this.P;
    const G = L.mutator === 'lowgrav' ? 0.7 : 1;
    const px = P.x + P.w / 2;
    for (const e of L.enemies) {
      if (e.dead) { e.deadT -= dt; continue; }
      if (Math.abs(e.x - (cam + viewW / 2)) > viewW + 300) continue;
      if (L.age < TUNE.enemyGrace) continue;
      const sp = (e.slowT > 0 ? TUNE.barkSlow : 1) * (L.mode === 'hard' ? 1.25 : 1);
      e.slowT -= dt; e.t += dt * sp;
      if (e.type === 'broccoli') {
        e.vy += TUNE.gravity * 0.8 * G * dt * sp;
        if (e.onGround) {
          e.vx = 0; e.hopT! -= dt * sp;
          if (e.hopT! <= 0) {
            const dx = px - (e.x + e.w / 2);
            e.face = Math.abs(dx) < 450 ? Math.sign(dx) : Math.random() < 0.5 ? -1 : 1;
            e.vx = e.face * 110; e.vy = -560; e.hopT = 0.9 + Math.random() * 0.6;
          }
        }
        const vx = e.vx, vy = e.vy; e.vx *= sp; e.vy *= sp; this.moveBody(e, dt);
        e.vx = e.hitWall ? -vx : vx; e.vy = e.onGround ? 0 : vy;
      } else if (e.type === 'car') {
        // wind-up toy car: drives, runs out of wind, re-winds (key spins), turns at walls and edges
        if (e.offT! > 0) { e.offT! -= dt * sp; e.vx *= 0.85; }
        else {
          e.hopT! -= dt * sp;
          const wind = clamp(e.hopT! / 0.8, 0.35, 1);
          e.vx = e.dir! * 130 * wind * sp;
          if (e.hopT! <= 0) { e.offT = 0.7; e.hopT = 2.2 + Math.random() * 1.2; }
        }
        e.vy += TUNE.gravity * G * dt;
        if (e.onGround && Math.abs(e.vx) > 1) {
          const ac = Math.floor((e.vx > 0 ? e.x + e.w + 2 : e.x - 2) / T), br = Math.floor((e.y + e.h + 2) / T);
          if (this.tileAt(ac, br) === '.') { e.dir! *= -1; e.vx = 0; }
        }
        this.moveBody(e, dt);
        if (e.hitWall) e.dir! *= -1;
        e.face = e.dir!;
      } else if (e.type === 'vacuum') {
        if (e.offT! > 0) { e.offT! -= dt; e.vx *= 0.9; e.chasing = false; }
        else {
          const dx = px - (e.x + e.w / 2);
          if (Math.abs(dx) < 430 && Math.abs(P.y - e.y) < 220) { e.chasing = true; e.vx += Math.sign(dx) * 520 * dt; }
          else { e.chasing = false; e.vx += e.dir! * 300 * dt; }
          const mx = (e.chasing ? 150 : 70) * sp; e.vx = clamp(e.vx, -mx, mx);
        }
        if (Math.abs(e.vx) > 2) e.face = Math.sign(e.vx);
        e.vy += TUNE.gravity * G * dt;
        if (e.onGround && Math.abs(e.vx) > 1) {
          const ac = Math.floor((e.vx > 0 ? e.x + e.w + 2 : e.x - 2) / T), br = Math.floor((e.y + e.h + 2) / T);
          if (this.tileAt(ac, br) === '.') { e.vx = 0; if (!e.chasing) e.dir! *= -1; }
        }
        this.moveBody(e, dt);
        if (e.hitWall) e.dir! *= -1;
      } else {
        e.cool! -= dt;
        const tx = e.hx + Math.sin(e.t * 0.9) * 110, ty = e.hy + Math.sin(e.t * 3) * 10;
        if (e.state === 'low') {
          // low flier: glides back and forth at Zeemo's head height (slide under or jump over)
          e.x = e.hx + Math.sin(e.t * 0.7) * 90; e.y = e.hy + Math.sin(e.t * 4) * 2;
          e.face = Math.cos(e.t * 0.7) > 0 ? 1 : -1;
        } else if (e.state === 'fly') {
          e.face = Math.cos(e.t * 0.9) > 0 ? 1 : -1;
          e.x = tx; e.y = ty;
          const dx = px - (e.x + e.w / 2);
          if (Math.abs(dx) < 170 && P.y > e.y + 40 && e.cool! <= 0) { e.state = 'dive'; e.dvx = Math.sign(dx) * 170; e.dvy = 340; e.diveT = 0; e.face = Math.sign(dx) || 1; }
        } else if (e.state === 'dive') {
          e.x += e.dvx! * dt * sp; e.y += e.dvy! * dt * sp; e.diveT! += dt;
          if (e.diveT! > 0.9 || e.y > e.hy + 230 || e.y + e.h > FLOOR_Y - 4) e.state = 'rise';
        } else {
          const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
          if (d < 6) { e.state = 'fly'; e.cool = 1.6; }
          else { const v = 200 * sp; e.x += (dx / d) * v * dt; e.y += (dy / d) * v * dt; e.face = Math.sign(dx) || e.face; }
        }
      }
      if (e.y > WORLD_H + 100) { e.dead = true; continue; }

      if (!this.done && this.overlap(P, e)) {
        const stomp = P.vy > 0 && P.prevBottom <= e.y + 14;
        if (e.type === 'vacuum' && e.offT! > 0) {
          if (stomp) { P.vy = -(input.jump ? TUNE.stompBounceHeld : TUNE.stompBounce); P.canDouble = true; }
          continue;
        }
        if (P.heroT > 0 && !(e.type === 'vacuum' && e.offT! > 0)) {
          // Hero Mode: enemies get bonked away
          e.dead = true; e.deadT = 0.4; this.score += 50;
          const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
          this.ev({ k: 'sfx', name: 'stomp' });
          this.ev({ k: 'puff', x: cx, y: cy, color: '#ffd23f', n: 12, sp: 200 });
          this.ev({ k: 'burst', x: cx, y: cy - 30, text: 'POW!', color: '#e3262f' });
          this.ev({ k: 'stomp', e });
          continue;
        }
        if (stomp) {
          P.vy = -(input.jump ? TUNE.stompBounceHeld : TUNE.stompBounce); P.canDouble = true; P.sitT = 0.28;
          this.ev({ k: 'sfx', name: 'stomp' }); this.score += 50;
          const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
          if (e.type === 'vacuum') { e.offT = 3.5; this.ev({ k: 'burst', x: cx, y: cy - 40, text: 'SAT ON IT!', color: '#e3262f' }); }
          else {
            e.dead = true; e.deadT = 0.4;
            this.ev({ k: 'puff', x: cx, y: cy, color: e.type === 'pigeon' ? '#a7aebb' : e.type === 'car' ? '#e3262f' : '#3f9b4a', n: 10, sp: 160 });
            this.ev({ k: 'burst', x: cx, y: cy - 30, text: 'POW!', color: '#e3262f' });
            this.ev({ k: 'stomp', e });
          }
        } else this.hurt(false);
      }
    }
  }

  private updatePickups() {
    const L = this.L, P = this.P;
    const mult = L.mutator === 'double' ? 2 : 1;
    for (let i = L.treats.length - 1; i >= 0; i--) {
      const t = L.treats[i];
      if (Math.abs(t.x - (P.x + P.w / 2)) < 30 && Math.abs(t.y - (P.y + P.h / 2)) < 34) {
        L.treats.splice(i, 1); this.score += 10 * mult; this.ev({ k: 'sfx', name: 'treat' });
        this.ev({ k: 'treat', x: t.x, y: t.y });
        this.ev({ k: 'float', x: t.x, y: t.y, text: '+' + 10 * mult });
      }
    }
    for (let i = L.pickups.length - 1; i >= 0; i--) {
      const p = L.pickups[i];
      if (Math.abs(p.x - (P.x + P.w / 2)) < 34 && Math.abs(p.y - (P.y + P.h / 2)) < 38) {
        L.pickups.splice(i, 1); this.ev({ k: 'pickup', i });
        if (p.type === 'bone') { this.bone = true; this.score += 250; this.ev({ k: 'sfx', name: 'chime' }); this.ev({ k: 'burst', x: p.x, y: p.y - 30, text: 'GOLDEN BONE!', color: '#e0a800' }); this.ev({ k: 'puff', x: p.x, y: p.y, color: '#ffd23f', n: 14, sp: 180 }); }
        else if (p.type === 'cape') { P.cape = true; P.heroT = TUNE.heroTime; this.ev({ k: 'hero', on: true }); this.ev({ k: 'sfx', name: 'cape' }); this.ev({ k: 'burst', x: p.x, y: p.y - 30, text: 'HERO MODE!', color: '#e3262f' }); }
        else { P.paws = Math.min(3, P.paws + 1); this.score += 100; this.ev({ k: 'sfx', name: 'big' }); this.ev({ k: 'burst', x: p.x, y: p.y - 30, text: 'YUM!', color: '#e08a00' }); }
      }
    }
  }
}
