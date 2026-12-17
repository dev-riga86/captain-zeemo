import Phaser from 'phaser';
import { autoCleanUpdates } from './cleanup';
import { T, ROWS, WORLD_H, FLOOR_Y, TUNE, clamp, hash } from '../core/tune';
import { Sim, Input } from '../core/sim';
import { MUTATOR_TEXT, Mode } from '../core/level';
import { Save, dayKey, yesterdayKey } from '../core/save';
import { computeLayout, Layout } from '../layout';
import { ART_SCALE, RUN_FRAMES, CAPE_FRAMES, PANT_FRAMES, FLAG_FRAMES, PROP_SCALE } from '../art/atlas';
import { PALS } from '../art/draw';
/** top of the felt baseboard in the G-009 strip (floor top is FLOOR_Y = row 480) */
const BASE_Y = 448;
import { HOUSE_DOOR_X, HOUSE_S, FELT, POSE_IDX, CAPE_IDX, IDLE_SEQ, ZS, IDLE_S, CAR_S, VAC_S, HELI_S, PICK_IDX, LR_PROPS, hasFelt } from '../art/felt';
import { sfx, unlockAudio, voice } from '../audio/sfx';
import { awardStickers, type StickerDef } from '../core/stickers';
import { FONT } from '../ui';
import { isPortrait, showRotate, hideRotate } from '../rotate';

const K = 1 / ART_SCALE;
const hex = (s: string) => parseInt(s.slice(1), 16);
type Burst = { s: Phaser.GameObjects.Image; t: number; x: number; y: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: number; r: number };

export class GameScene extends Phaser.Scene {
  sim!: Sim; lay!: Layout; level = 1;
  cam = 0; time0 = 0; paused = false; ended: null | 'clear' | 'over' = null;
  input0: Input = { left: false, right: false, jump: false, bark: false, jumpPressed: false, barkPressed: false, slide: false };
  touch = { left: false, right: false, jump: false, bark: false, slide: false };
  private player!: Phaser.GameObjects.Sprite;
  private enemySprites: Phaser.GameObjects.Sprite[] = [];
  private zzz: Phaser.GameObjects.Text[] = [];
  private treatSprites: Phaser.GameObjects.Image[] = [];
  private pickupSprites: Phaser.GameObjects.Image[] = [];
  private flag?: Phaser.GameObjects.Sprite;
  private stripes!: Phaser.GameObjects.TileSprite;
  private fx!: Phaser.GameObjects.Graphics;
  private tint?: Phaser.GameObjects.Rectangle;
  private bursts: Burst[] = [];
  private particles: Particle[] = [];
  private rings: { x: number; y: number; t: number }[] = [];
  private woofT = 9;
  private floats: { o: Phaser.GameObjects.Text; life: number }[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  newStickers: StickerDef[] = []; private run = { treats: 0, stomps: 0, cape: false, hit: false };
  runTime = 0; prevTime = 0; speedBonus = 0; private felt = false; private lowShadows: number[] = [];
  private zoom = { on: false, dx: 0, dy: 0, face: 1, falling: false };
  private lastYum = -99;
  prevBest = 0;

  constructor() { super('Game'); }
  mode: Mode = 'story'; seed = 0;
  init(data: { level?: number; mode?: Mode; seed?: number }) { this.level = data.level ?? 1; this.mode = data.mode ?? 'story'; this.seed = data.seed ?? 0; }

  create() {
    autoCleanUpdates(this);
    this.sim = new Sim(this.level, this.mode, this.seed);
    this.felt = hasFelt(this);
    this.newStickers = []; this.run = { treats: 0, stomps: 0, cape: false, hit: false }; this.distance = 0; this.speedBonus = 0;
    this.cam = 0; this.time0 = 0; this.paused = false; this.ended = null;
    this.tint = undefined; this.flag = undefined;
    this.bursts = []; this.particles = []; this.rings = []; this.floats = []; this.enemySprites = []; this.treatSprites = []; this.pickupSprites = []; this.zzz = [];
    const L = this.sim.L, pal = PALS[L.pal];
    this.cameras.main.setBackgroundColor(pal.wall);
    this.applyLayout();

    // far: wallpaper stripes (parallax 0.2)
    const sg = this.make.graphics({}, false); sg.fillStyle(hex(pal.stripe), 1); sg.fillRect(0, 0, 26, 8); sg.generateTexture('stripe_' + L.pal, 64, 8); sg.destroy();
    const feltRoom = this.felt && this.textures.exists('g_lr_bg');
    // felt wallpaper = rows above the baseboard only (the baseboard belongs to the floor, so it breaks at pits)
    if (feltRoom && !this.textures.get('g_lr_bg').has('wall')) this.textures.get('g_lr_bg').add('wall', 0, 0, 0, 1298, BASE_Y);
    this.stripes = this.add.tileSprite(0, 0, 4000, FLOOR_Y, feltRoom ? 'g_lr_bg' : 'stripe_' + L.pal, feltRoom ? 'wall' : undefined).setOrigin(0, 0).setScrollFactor(0, 1);
    if (feltRoom && L.pal !== 'day') this.stripes.setTint(L.pal === 'night' ? 0x8c8cc8 : 0xffd9c4);
    // mid: room props (parallax 0.5), seeded per slot like the prototype
    const slot = 380, kMax = Math.ceil((L.width * 0.5 + 3000) / slot);
    if (feltRoom) {
      // felt Living Room props (G-010): wall props drift with the wallpaper, floor props sit on the floor
      const ptint = L.pal === 'night' ? 0xa4a4d8 : L.pal === 'sunset' ? 0xffe2d0 : 0xffffff;
      for (let k = -1; k <= kMax; k++) {
        const h = hash(k + L.n * 31), P = LR_PROPS[Math.floor(h * LR_PROPS.length) % LR_PROPS.length];
        const im = this.add.image(0, P.bottom, FELT.props.key, P.f).setOrigin(0.5, 1).setScale(P.s).setTint(ptint);
        if (P.wall) im.setPosition(k * slot + 40, P.bottom).setScrollFactor(0.5, 1).setAlpha(0.95);
        else { // floor props live in the world, never over a pit
          const x = k * slot * 2 + 200, hw = (FELT.props.w * P.s) / 2;
          let pit = false; for (let c = Math.floor((x - hw) / T); c <= Math.floor((x + hw) / T); c++) if (L.tiles[10][c] !== '#') pit = true;
          if (pit) im.destroy(); else im.setPosition(x, P.bottom + 2).setAlpha(0.9);
        }
      }
    } else for (let k = -1; k <= kMax; k++) {
      const h = hash(k + L.n * 31);
      const kind = h < 0.3 ? 'window' : h < 0.55 ? 'frame' : h < 0.8 ? 'sofa' : 'shelf';
      const key = kind === 'frame' || kind === 'shelf' ? `prop_${kind}_day` : `prop_${kind}_${L.pal}`;
      this.add.image(k * slot + 40, 0, 'art', key).setScrollFactor(0.5, 1).setAlpha(0.55).setScale(1 / PROP_SCALE);
    }
    this.drawTiles();
    // flag, treats, pickups
    if (L.flag) this.flag = this.felt
      ? this.add.sprite(L.flag.x, FLOOR_Y + 4, FELT.house.key, 0).setOrigin(HOUSE_DOOR_X, FELT.house.oy).setScale(HOUSE_S) // felt dog house: doorway = finish
      : this.add.sprite(L.flag.x, FLOOR_Y, 'art', 'flag_0').setScale(K);
    const fp = this.felt && this.textures.exists(FELT.pick.key);
    this.treatSprites = L.treats.map(t => fp ? this.add.image(t.x, t.y, FELT.pick.key, PICK_IDX.treat).setScale(0.22).setRotation(-0.12) : this.add.image(t.x, t.y, 'art', 'treat').setScale(K).setRotation(-0.3));
    this.pickupSprites = L.pickups.map(p => {
      const im = fp ? this.add.image(p.x, p.y, FELT.pick.key, PICK_IDX[p.type]).setScale(p.type === 'cape' ? 0.3 : 0.27) : this.add.image(p.x, p.y, 'art', p.type === 'cape' ? 'cape' : 'treat_big').setScale(K);
      im.setData('type', p.type).setData('s0', im.scaleX);
      if (p.type === 'bone') { if (!fp) im.setTint(0xffd23f).setScale(K * 1.15); if (Save.data.bones?.[L.n]) im.setAlpha(0.45); }
      if (fp && (p.type === 'bone' || p.type === 'cape')) {
        // shine overlay (additive) for the golden bone flash and the cape shimmer
        const sh = this.add.image(p.x, p.y, FELT.pick.key, PICK_IDX[p.type]).setScale(im.scaleX).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        im.setData('shine', sh);
      }
      return im; });
    // enemies
    for (const e of L.enemies) {
      const s = this.add.sprite(0, 0, 'art', e.type === 'pigeon' ? 'pigeon_fly_0' : e.type === 'broccoli' ? 'broc_ground' : e.type === 'car' ? 'car_0' : 'vac_on_0').setScale(K);
      this.enemySprites.push(s);
      this.zzz.push(this.add.text(0, 0, 'z Z', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#5b5fa8' }).setVisible(false));
    }
    this.fx = this.add.graphics();
    this.player = this.add.sprite(0, 0, 'art', 'z_n_stand_0').setScale(K);
    this.fx.setDepth(5); this.player.setDepth(6);
    if (pal.tint) {
      const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(pal.tint)!;
      this.tint = this.add.rectangle(0, 0, 10, 10, (+m[1] << 16) | (+m[2] << 8) | +m[3], +m[4]).setOrigin(0).setScrollFactor(0).setDepth(20);
    }

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,UP,DOWN,SPACE,A,D,W,S,C,Z,X,B,SHIFT,ESC,P,ENTER,M') as any;
    kb.on('keydown', () => unlockAudio());
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-M', () => { Save.data.muted = !Save.data.muted; Save.write(); });
    this.input.on('pointerdown', () => unlockAudio());

    this.scale.on('resize', this.applyLayout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.applyLayout, this));
    const sub = L.mode === 'endless' ? 'Run as far as you can!' : L.mode === 'hard' ? 'Faster enemies, fewer treats. Good luck!' : L.mode === 'story' && L.n === 4 ? 'NEW: tap SLIDE to slip under low fliers!' : MUTATOR_TEXT[L.mutator];
    this.scene.launch('Hud', { banner: { title: L.name, sub } });
    this.scene.bringToTop('Hud');
    this.zoom = { on: false, dx: 0, dy: 0, face: 1, falling: false }; this.lastYum = -99;
    this.time.delayedCall(700, () => voice('letsgo'));
    (window as any).__zeemo.scene = this;
    this.checkOrientation();
    this.events.once('shutdown', () => hideRotate());
  }

  /** Gameplay is landscape-only: in portrait, pause and show the rotate popup; resume when turned. */
  rotatePaused = false;
  checkOrientation() {
    if (isPortrait()) {
      if (!this.paused && !this.ended) { this.paused = true; this.rotatePaused = true; }
      showRotate(() => { this.scene.stop('Hud'); this.scene.start('Journey'); });
    } else {
      hideRotate();
      if (this.rotatePaused) { this.rotatePaused = false; this.paused = false; }
    }
  }

  applyLayout() {
    if (this.sim) this.checkOrientation();
    this.lay = computeLayout(this.scale.width, this.scale.height);
    const c = this.cameras.main;
    c.setSize(this.scale.width, this.scale.height);
    c.setOrigin(0, 0); c.setZoom(this.lay.zoom);
    c.scrollY = this.lay.viewTop;
    if (this.tint) this.tint.setSize(this.scale.width / this.lay.zoom + 4, this.scale.height / this.lay.zoom + 4);
  }

  private drawTiles() {
    const L = this.sim.L, pal = PALS[L.pal];
    const feltFloor = this.felt && this.textures.exists('g_lr_bg');
    const edges: [number, number][] = [];
    const feltCush = this.felt && this.textures.exists(FELT.cush.key);
    if (feltFloor) {
      // felt wooden floor (bottom of the G-009 strip, rows 479-575) for every run of floor tiles
      let c = 0;
      while (c < L.cols) {
        if (L.tiles[10][c] !== '#') { c++; continue; }
        let e = c; while (e < L.cols && L.tiles[10][e] === '#') e++;
        // baseboard + floor boards (rows BASE_Y..575 of the strip), so the baseboard stops at every pit
        const fl = this.add.tileSprite(c * T, BASE_Y, (e - c) * T, WORLD_H - BASE_Y, 'g_lr_bg', '__BASE').setOrigin(0, 0);
        fl.tilePositionX = c * T; fl.tilePositionY = BASE_Y;
        if (L.pal !== 'day') fl.setTint(L.pal === 'night' ? 0x8c8cc8 : 0xffd9c4);
        edges.push([c * T, e < L.cols ? e * T : -1]);
        c = e;
      }
    }
    const g = this.add.graphics();
    for (let c = 0; c < L.cols; c++) {
      const x = c * T;
      if (L.tiles[10][c] === '.') { // Shadow Realm gap
        g.fillGradientStyle(0x3a2a55, 0x3a2a55, 0x140d22, 0x140d22, 1); g.fillRect(x, FLOOR_Y, T + 0.5, WORLD_H - FLOOR_Y);
        g.fillStyle(0x140d22, 1); g.fillRect(x, WORLD_H, T + 0.5, 240);
        if (feltFloor) { // the hole starts at the baseboard: wall darkens into the pit
          g.fillStyle(0x3a2a55, 1); g.fillRect(x, BASE_Y, T + 0.5, FLOOR_Y - BASE_Y);
        }
        if (hash(c * 3.3) < 0.35) { g.fillStyle(0xffe46b, 1); g.fillCircle(x + 18, FLOOR_Y + 50, 2.5); g.fillCircle(x + 28, FLOOR_Y + 50, 2.5); }
      }
      if (L.tiles[11][c] === '#') { g.fillStyle(hex(pal.under), 1); g.fillRect(x, WORLD_H, T + 0.5, 240); }
      for (let r = 0; r < ROWS; r++) {
        const t = L.tiles[r][c], y = r * T;
        if (t === '#' && feltFloor && (r === 10 || r === 11)) continue;
        if (t === '#') {
          const top = r === 0 || L.tiles[r - 1][c] !== '#';
          g.fillStyle(hex(top ? pal.floor : pal.under), 1); g.fillRect(x, y, T + 0.5, T + 0.5);
          g.fillStyle(hex(pal.grout), 1); g.fillRect(x + T - 2, y, 2, T);
          if (top) {
            g.fillStyle(0xfffaf0, 1); g.fillRect(x, y, T + 0.5, 4);
            g.fillStyle(0x3c1e14, 0.12); g.fillRect(x, y + 4, T + 0.5, 3);
            if (L.mutator === 'slippery') { g.fillStyle(0xffffff, 0.55); g.fillRect(x + 8, y + 14, 18, 3); g.fillRect(x + 22, y + 22, 10, 2); }
          }
        } else if (t === '=' && !feltCush) this.add.image(x, y, 'art', 'prop_cushion_' + L.pal).setScale(K);
      }
    }
    if (feltFloor) this.drawPitEdges(g, edges);
    if (feltCush) this.drawCushions();
  }

  /** Felt cushions (G-013) for one-way platforms: each run of '=' gets ~1.5-tile cushions in one colour. */
  private drawCushions() {
    const L = this.sim.L, tint = L.pal === 'night' ? 0xa4a4d8 : L.pal === 'sunset' ? 0xffe2d0 : 0xffffff;
    for (let r = 0; r < ROWS; r++) {
      let c = 0;
      while (c < L.cols) {
        if (L.tiles[r][c] !== '=') { c++; continue; }
        let e = c; while (e < L.cols && L.tiles[r][e] === '=') e++;
        const wpx = (e - c) * T, n = Math.max(1, Math.round(wpx / 76)), cw = wpx / n, f = Math.floor(hash(r * 97 + c * 13) * 3) % 3;
        for (let i = 0; i < n; i++) {
          const sc = (cw + 8) / FELT.cush.w;
          this.add.image(c * T + cw * (i + 0.5), r * T, FELT.cush.key, f).setOrigin(0.5, FELT.cush.oy).setScale(sc).setTint(tint);
        }
        c = e;
      }
    }
  }

  /** Felt floor ends at a pit: shadow falling into the hole + a stitched cream lip on the floor edge. */
  private drawPitEdges(g: Phaser.GameObjects.Graphics, edges: [number, number][]) {
    const H = WORLD_H - BASE_Y;
    for (const [a, b] of edges) for (const [x, dir] of [[a, -1], [b, 1]] as const) {
      if (x <= 0) continue;
      // shadow into the pit
      if (dir === 1) g.fillGradientStyle(0x0a0614, 0x0a0614, 0x0a0614, 0x0a0614, 0.75, 0, 0.75, 0); else g.fillGradientStyle(0x0a0614, 0x0a0614, 0x0a0614, 0x0a0614, 0, 0.75, 0, 0.75);
      g.fillRect(dir === 1 ? x : x - 16, BASE_Y, 16, H);
      // lip: navy outline + cream felt edge with stitches
      const lx = dir === 1 ? x - 6 : x;
      g.fillStyle(0x1e2a5a, 1); g.fillRect(dir === 1 ? x - 2 : x, BASE_Y, 2, H);
      g.fillStyle(0xfff3df, 1); g.fillRect(dir === 1 ? lx : lx + 2, BASE_Y, 4, H);
      g.fillStyle(0xc98a4a, 1); for (let y = BASE_Y + 6; y < WORLD_H; y += 12) g.fillRect((dir === 1 ? lx : lx + 2) + 1, y, 2, 6);
    }
  }

  togglePause() { if (this.ended) return; this.paused = !this.paused; this.events.emit('pause-changed', this.paused); }

  private readInput() {
    const k = this.keys, t = { left: false, right: false, jump: false, bark: false, slide: false };
    if (!this.paused && !this.ended) {
      for (const p of this.input.manager.pointers) {
        if (!p.isDown) continue;
        for (const b of this.lay.buttons) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.3) t[b.id] = true;
      }
    }
    this.touch = { ...t };
    if (k.LEFT.isDown || k.A.isDown) t.left = true;
    if (k.RIGHT.isDown || k.D.isDown) t.right = true;
    if (k.SPACE.isDown || k.UP.isDown || k.W.isDown || k.Z.isDown) t.jump = true;
    if (k.X.isDown || k.B.isDown || k.SHIFT.isDown) t.bark = true;
    if (k.DOWN.isDown || k.S.isDown || k.C.isDown) t.slide = true;
    const i = this.input0;
    i.jumpPressed = t.jump && !i.jump; i.barkPressed = t.bark && !i.bark;
    Object.assign(i, t);
  }

  update(_: number, deltaMs: number) {
    const dt = Math.min(1 / 30, deltaMs / 1000);
    this.time0 += dt;
    this.readInput();
    const S = this.sim, L = S.L, P = S.P, lay = this.lay;
    if (!this.paused && !this.ended) {
      S.update(dt, this.input0, this.cam, lay.viewW);
      for (const e of S.events) this.handle(e);
      S.events.length = 0;
      const target = P.x + P.w / 2 - lay.viewW * 0.4 + P.facing * 40;
      this.cam += (target - this.cam) * Math.min(1, dt * 5);
      this.cam = clamp(this.cam, 0, Math.max(0, L.width - lay.viewW));
    }
    const c = this.cameras.main;
    c.scrollX = this.cam; c.scrollY = lay.viewTop;
    this.stripes.tilePositionX = this.cam * (this.stripes.texture.key === 'g_lr_bg' ? 0.5 : 0.2); this.stripes.width = lay.viewW + 80;
    this.render(dt);
  }

  private handle(e: any) {
    const S = this.sim;
    switch (e.k) {
      case 'sfx': if (e.name === 'hurt') this.run.hit = true; sfx(e.name); if (e.name === 'hurt' && S.P.paws > 0) voice(S.P.paws === 1 ? 'uhoh' : 'ooohnooo', 3); break;
      case 'burst': this.burst(e.x, e.y, e.text); break;
      case 'puff': this.puff(e.x, e.y, hex(e.color), e.n, e.sp); break;
      case 'ring': this.rings.push({ x: e.x, y: e.y, t: 0 }); break;
      case 'woof': voice('woof', 2); this.woofT = 0; this.cameras.main.shake(140, 0.004); break;
      case 'hero': if (e.on) { this.run.cape = true; this.cameras.main.flash(220, 255, 230, 160); voice('herotime', 3); } break;
      case 'float': { const o = this.add.text(e.x, e.y, e.text, { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: '#b8741a' }).setOrigin(0.5).setDepth(8); this.floats.push({ o, life: 0.5 }); break; }
      case 'treat': { this.run.treats++; const i = this.treatSprites.findIndex(s => s.x === e.x && Math.abs((s.getData('y0') ?? s.y) - e.y) < 1); if (i >= 0) { this.treatSprites[i].destroy(); this.treatSprites.splice(i, 1); } this.puff(e.x, e.y, 0xffd23f, 4, 80); if (this.time0 - this.lastYum > 7 && Math.random() < 0.5) { this.lastYum = this.time0; voice('yum'); } break; }
      case 'pickup': {
        const s = this.pickupSprites.splice(e.i, 1)[0];
        if (s) {
          const ty = s.getData('type');
          if (ty === 'cape' || ty === 'bone') this.starPop(s.x, s.y, ty === 'cape' ? 0xe3262f : 0xffd23f);
          (s.getData('shine') as Phaser.GameObjects.Image | undefined)?.destroy(); s.destroy();
        }
        break; }
      case 'respawn': this.cam = clamp(S.P.x - this.lay.viewW * 0.35, 0, Math.max(0, S.L.width - this.lay.viewW)); break;
      case 'stomp': this.run.stomps++; break;
      case 'clear': this.finish('clear'); break;
      case 'over': this.finish('over'); break;
    }
  }

  private finish(kind: 'clear' | 'over') {
    this.ended = kind; const S = this.sim, n = S.L.n;
    const D = Save.data, mode = S.L.mode;
    this.prevBest = mode === 'story' ? D.levelBest[n] || 0 : mode === 'hard' ? D.hardBest?.[n] || 0 : mode === 'daily' ? D.dailyBest?.[S.L.seed] || 0 : D.endlessBest || 0;
    this.prevTime = mode === 'story' ? D.levelTime?.[n] || 0 : 0;
    sfx(kind);
    if (mode !== 'story') return this.finishMode(kind);
    if (kind === 'clear') {
      // Stopwatch (#39): best time per level + speed bonus for beating par
      this.runTime = S.L.age;
      const par = S.L.width / 210;
      this.speedBonus = Math.max(0, Math.round((par - this.runTime) * 2)) * 10;
      S.score += this.speedBonus;
      Save.data.levelTime ??= {};
      if (!this.prevTime || this.runTime < this.prevTime) Save.data.levelTime[n] = Math.round(this.runTime * 10) / 10;
      Save.data.unlocked = Math.max(Save.data.unlocked, n + 1);
      Save.data.levelBest[n] = Math.max(Save.data.levelBest[n] || 0, S.score);
      // paw-stars on the Journey map = paws left at the flag (best kept)
      Save.data.levelStars[n] = Math.max(Save.data.levelStars[n] || 0, Math.max(1, S.P.paws));
      if (S.bone) { Save.data.bones ??= {}; Save.data.bones[n] = true; }
    }
    if (S.score > Save.data.best) Save.data.best = S.score;
    this.stickers(kind);
    Save.write();
    if (kind === 'clear') this.finale();
    else { voice('ooohnooo', 5); this.time.delayedCall(900, () => this.events.emit('ended', kind, S.score)); }
  }

  private stickers(kind: 'clear' | 'over') {
    const S = this.sim, r = this.run;
    this.newStickers = awardStickers({ mode: S.L.mode, level: S.L.n, clear: kind === 'clear', paws: S.P.paws, bone: !!S.bone, cape: r.cape, treats: r.treats, stomps: r.stomps, speedBonus: this.speedBonus, distance: this.distance, hit: r.hit });
  }

  /** Results for Daily Zoomies, Endless Run and Zero Chill Mode. */
  distance = 0;
  private finishMode(kind: 'clear' | 'over') {
    const S = this.sim, L = S.L, D = Save.data, n = L.n;
    this.runTime = L.age;
    if (L.mode === 'endless') {
      this.distance = Math.max(0, Math.round((S.P.x - L.spawn.x) / T));
      S.score += this.distance;
      D.endlessBest = Math.max(D.endlessBest || 0, this.distance);
    } else if (L.mode === 'daily') {
      D.dailyBest ??= {}; D.dailyBest[L.seed] = Math.max(D.dailyBest[L.seed] || 0, S.score);
      if (kind === 'clear') {
        const today = String(dayKey());
        if (D.dailyLast !== today) { D.dailyStreak = D.dailyLast === String(yesterdayKey()) ? (D.dailyStreak || 0) + 1 : 1; D.dailyLast = today; }
      }
    } else if (L.mode === 'hard' && kind === 'clear') {
      D.hardStars ??= {}; D.hardBest ??= {};
      D.hardStars[n] = Math.max(D.hardStars[n] || 0, Math.max(1, S.P.paws));
      D.hardBest[n] = Math.max(D.hardBest[n] || 0, S.score);
    }
    if (S.score > D.best) D.best = S.score;
    this.stickers(kind);
    Save.write();
    if (kind === 'clear') this.finale();
    else { voice('ooohnooo', 5); this.time.delayedCall(900, () => this.events.emit('ended', kind, S.score)); }
  }

  /** Zero Chill Finale, part 1 (world): flag stamp flash + victory zoomies. Hud does the confetti, banner and results. */
  private finale() {
    const S = this.sim, P = S.P;
    this.cameras.main.flash(180, 255, 246, 220);
    if (this.flag) {
      const fs = this.felt ? HOUSE_S : K;
      if (this.felt) this.flag.setFrame(1); // pennant up with the paw stamp
      this.tweens.add({ targets: this.flag, scaleX: fs * 1.15, scaleY: fs * 1.15, duration: 140, yoyo: true, ease: 'Sine.out' });
      this.puff(this.flag.x + (this.felt ? 30 : 0), FLOOR_Y - (this.felt ? 150 : 60), 0xffd23f, 16, 220);
    }
    // If Zeemo touched the flag mid-jump, land him on the floor first so the zoomies are on the ground, not in the air.
    const drop = Math.max(0, FLOOR_Y - (P.y + P.h));
    this.zoom.on = true; this.zoom.face = P.facing; let last = 0;
    if (drop > 2) {
      this.zoom.falling = true;
      this.tweens.addCounter({ from: 0, to: drop, duration: Math.min(420, 140 + drop * 0.9), ease: 'Quad.in',
        onUpdate: (tw) => { this.zoom.dy = tw.getValue() ?? 0; },
        onComplete: () => { this.zoom.falling = false; this.puff(P.x + P.w / 2, FLOOR_Y - 6, 0xffffff, 8, 120); } });
    }
    this.tweens.addCounter({ from: 0, to: 1, duration: 1600, delay: drop > 2 ? Math.min(420, 140 + drop * 0.9) : 0, ease: 'Sine.inOut', onUpdate: (tw) => {
      const q = tw.getValue() ?? 0, dx = -Math.sin(q * Math.PI * 2) * 170 * (1 - q * 0.25);
      this.zoom.face = dx < last ? -1 : 1; last = dx; this.zoom.dx = dx;
      if (Math.random() < 0.35) this.particles.push({ x: P.x + P.w / 2 + dx, y: P.y + P.h + this.zoom.dy - 4, vx: -this.zoom.face * 60, vy: -40, life: 0.4, max: 0.4, color: 0xffffff, r: 4 + Math.random() * 3 });
    }, onComplete: () => { P.y += this.zoom.dy; if (this.zoom.dy > 0 || P.y + P.h >= FLOOR_Y - 2) { P.onGround = true; P.vy = 0; } this.zoom.on = false; this.zoom.dx = 0; this.zoom.dy = 0; } });
    this.events.emit('finale', { paws: Math.max(1, P.paws), score: S.score });
  }

  /** little felt stars bursting out (cape / golden bone collected) */
  private starPop(x: number, y: number, col: number) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, d = 50 + Math.random() * 40;
      const st = this.add.star(x, y, 5, 4, 10, i % 2 ? 0xffe08a : col).setStrokeStyle(1.5, 0xfffaf0).setDepth(9);
      this.tweens.add({ targets: st, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 10, angle: 180, alpha: 0, scale: 0.4, duration: 600, ease: 'Cubic.out', onComplete: () => st.destroy() });
    }
  }

  private burst(x: number, y: number, text: string) {
    if (!this.textures.get('art').has('burst_' + text)) return;
    const s = this.add.image(x, y, 'art', 'burst_' + text).setDepth(9).setRotation(-0.08);
    this.bursts.push({ s, t: 0, x, y });
  }
  private puff(x: number, y: number, color: number, n: number, sp: number) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random() * 0.8); this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + Math.random() * 0.3, max: 0.8, color, r: 3 + Math.random() * 4 }); }
  }

  private render(dt: number) {
    const S = this.sim, L = S.L, P = S.P, tm = this.time0, cam = this.cam, vw = this.lay.viewW;
    const live = !this.paused;
    // treats bob
    for (const t of this.treatSprites) { if (t.getData('y0') === undefined) t.setData('y0', t.y); t.y = t.getData('y0') + Math.sin(tm * 4 + t.x) * 3; t.setVisible(t.x > cam - 60 && t.x < cam + vw + 60); }
    this.pickupSprites.forEach((s, i) => {
      const p = L.pickups[i]; if (!p) return;
      s.y = p.y + Math.sin(tm * (p.type === 'cape' ? 3 : 4) + (p.type === 'cape' ? 0 : p.x)) * (p.type === 'cape' ? 4 : 3);
      const sh = s.getData('shine') as Phaser.GameObjects.Image | undefined, s0 = s.getData('s0') as number;
      if (p.type === 'bone' && sh) {
        // golden bone: fake 3D spin (squash width), flash sweep and sparkles
        const sx = s0 * Math.cos(tm * 2.6);
        s.setScale(Math.abs(sx) < s0 * 0.08 ? s0 * 0.08 : sx, s0);
        const fl = Math.max(0, Math.sin(tm * 2.6 * 2)) ** 6;
        sh.setPosition(s.x, s.y).setScale(s.scaleX, s0).setAlpha(fl * 0.85);
        if (Math.random() < dt * 5) { const st = this.add.star(s.x + (Math.random() - 0.5) * 50, s.y + (Math.random() - 0.5) * 34, 4, 2, 6, 0xfffbe0).setDepth(4); this.tweens.add({ targets: st, scale: 0, angle: 90, duration: 500, onComplete: () => st.destroy() }); }
      } else if (p.type === 'cape' && sh) {
        // cape: float, sway, shimmer
        s.setRotation(Math.sin(tm * 2.2) * 0.18);
        sh.setPosition(s.x, s.y).setRotation(s.rotation).setAlpha(0.35 * (0.5 + 0.5 * Math.sin(tm * 5)));
      }
    });
    if (this.flag && !this.felt) this.flag.setFrame('flag_' + (Math.floor((tm * 5) / (Math.PI * 2) * FLAG_FRAMES) % FLAG_FRAMES));
    // enemies
    this.lowShadows.length = 0;
    L.enemies.forEach((e, i) => {
      const s = this.enemySprites[i], z = this.zzz[i];
      const vis = !e.dead && e.x > cam - 140 && e.x < cam + vw + 140;
      s.setVisible(vis); z.setVisible(false);
      if (!vis) return;
      if (e.slowT > 0) { s.setTint(0xb8d4ff); z.setVisible(true); z.setPosition(e.x + e.w / 2 + 10, e.y - 18 - Math.sin(tm * 3) * 4); } else s.clearTint();
      if (e.type === 'pigeon') {
        if (this.felt) { /* felt frame set below */ } else if (e.state === 'dive') s.setFrame('pigeon_dive'); else s.setFrame('pigeon_fly_' + (Math.floor((e.t * 18) / (Math.PI * 2) * 4) % 4 + 4) % 4);
        s.setPosition(e.x + e.w / 2, e.y + e.h / 2); s.setScale((e.face || 1) * K, K);
      } else if (e.type === 'car') {
        const winding = (e.offT ?? 0) > 0;
        if (!this.felt) s.setFrame('car_' + (Math.floor((winding ? tm * 10 : e.x / 9)) % 4 + 4) % 4);
        s.setPosition(e.x + e.w / 2, e.y + e.h); s.setScale((e.face === -1 ? -1 : 1) * K, K);
        s.setRotation(winding ? 0 : Math.sin(tm * 25) * 0.03);
      } else if (e.type === 'broccoli') {
        s.setFrame(e.onGround ? 'broc_ground' : 'broc_air'); s.setPosition(e.x + e.w / 2, e.y + e.h); s.setScale(K);
      } else {
        const on = (e.offT ?? 0) <= 0;
        if (!this.felt) s.setFrame(on ? 'vac_on_' + (Math.floor(tm * 12 / (Math.PI * 2) * 4) % 4) : 'vac_off');
        s.setPosition(e.x + e.w / 2, e.y + e.h); s.setScale(((e.face || -1) === 1 ? -1 : 1) * K, K);
        s.setRotation(on && e.chasing ? Math.sin(tm * 30) * 0.02 : 0);
        if (!on) { z.setVisible(true); z.setPosition(e.x + e.w / 2 + 12, e.y - 22 - Math.sin(tm * 3) * 4); }
      }
      if (this.felt) {
        // felt sheets face left: flip when moving right
        if (e.type === 'pigeon') {
          s.setTexture(FELT.heli.key, e.state === 'dive' ? 5 : e.state === 'rise' ? 4 : Math.floor(tm * 14) % 4).setOrigin(0.5, 0.5);
          if (e.state === 'low') {
            // low flier: always visibly in the air (smaller, drawn above its hitbox) with a shadow on the floor
            s.setScale(-(e.face || 1) * HELI_S * 0.78, HELI_S * 0.78).setPosition(e.x + e.w / 2, FLOOR_Y - 60 + Math.sin(tm * 4) * 2);
            this.lowShadows.push(e.x + e.w / 2);
          } else s.setScale(-(e.face || 1) * HELI_S, HELI_S);
        } else if (e.type === 'car') {
          const winding = (e.offT ?? 0) > 0;
          s.setTexture(FELT.car.key, winding ? 4 + (Math.floor(tm * 6) % 2) : ((Math.floor(e.x / 9) % 4) + 4) % 4).setOrigin(0.5, FELT.car.oy);
          s.setScale((e.face === 1 ? -1 : 1) * CAR_S, CAR_S);
        } else if (e.type === 'vacuum') {
          const on = (e.offT ?? 0) <= 0;
          s.setTexture(FELT.vac.key, on ? Math.floor(tm * 12 / (Math.PI * 2) * 4) % 4 : 4).setOrigin(0.5, FELT.vac.oy);
          s.setScale(((e.face || -1) === 1 ? -1 : 1) * VAC_S, VAC_S);
        }
      }
    });
    // player
    const pose = S.pose();
    const cp = P.cape ? 'c' : 'n';
    let frame: string;
    if (pose === 'idle') frame = 'z_idle_' + (Math.floor((tm * 9) / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES);
    else if (pose === 'run') frame = `z_${cp}_run_${Math.floor(((P.runT * 22) % (Math.PI * 2)) / (Math.PI * 2) * RUN_FRAMES) % RUN_FRAMES}`;
    else if (pose === 'slide') frame = `z_${cp}_run_3`; // placeholder belly-slide: squashed run frame (felt slide pose coming)
    else { const p = pose === 'glide' && !P.cape ? 'fall' : pose; frame = `z_${cp}_${p}_${P.cape ? Math.floor(tm / 0.11) % CAPE_FRAMES : 0}`; }
    if (this.zoom.on) frame = this.zoom.falling ? `z_${cp}_fall_0` : `z_${cp}_run_${Math.floor(tm * 18) % RUN_FRAMES}`;
    if (this.felt) {
      const zp = this.zoom.on ? (this.zoom.falling ? 'fall' : 'run') : pose;
      let f: { key: string; oy: number } = FELT.poses, fr = 0, sc = ZS;
      if (zp === 'idle') { f = FELT.idle; fr = IDLE_SEQ[Math.floor(tm * 5) % IDLE_SEQ.length]; sc = IDLE_S; }
      else if (zp === 'run') { f = P.cape ? FELT.crun : FELT.run; fr = this.zoom.on ? Math.floor(tm * 18) % 8 : Math.floor(((P.runT * 22) % (Math.PI * 2)) / (Math.PI * 2) * 8) % 8; }
      else if (P.cape) { f = FELT.cposes; fr = CAPE_IDX[zp] ?? 0; }
      else { f = FELT.poses; fr = POSE_IDX[zp === 'glide' ? 'fall' : zp] ?? 0; }
      this.player.setTexture(f.key, fr).setOrigin(0.5, f.oy);
      this.player.setPosition(P.x + P.w / 2 + (this.zoom.on ? this.zoom.dx : 0), P.y + P.h + (this.zoom.on ? this.zoom.dy : 0));
      this.player.setScale((this.zoom.on ? this.zoom.face : zp === 'idle' ? 1 : P.facing) * sc, sc);
    } else {
    this.player.setFrame(frame);
    this.player.setPosition(P.x + P.w / 2 + (this.zoom.on ? this.zoom.dx : 0), P.y + P.h + (this.zoom.on ? this.zoom.dy : 0));
    const sl = pose === 'slide' && !this.zoom.on;
    this.player.setScale((this.zoom.on ? this.zoom.face : pose === 'idle' ? 1 : P.facing) * K * (sl ? 1.15 : 1), K * (sl ? 0.58 : 1));
    }
    this.player.setVisible(!(P.inv > 0 && Math.floor(tm * 16) % 2 === 0));
    // fx layer
    const g = this.fx; g.clear();
    for (const x of this.lowShadows) { g.fillStyle(0x3c1e14, 0.14); g.fillEllipse(x, FLOOR_Y, 34, 6); }
    if (this.zoom.on && !this.zoom.falling) { g.fillStyle(0x3c1e14, 0.18); g.fillEllipse(P.x + P.w / 2 + this.zoom.dx, FLOOR_Y, 40, 8); }
    else if (P.onGround && this.player.visible) { g.fillStyle(0x3c1e14, 0.18); g.fillEllipse(P.x + P.w / 2, P.y + P.h, 40, 8); }
    for (const e of L.enemies) if (e.slowT > 0 && !e.dead) {
      const cx = e.x + e.w / 2, cy = e.y - 8; g.lineStyle(2, 0x3c8cf0, 0.85);
      for (let i = 0; i < 3; i++) { const a = tm * 3 + i * 2.1; g.beginPath(); g.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 4, 4, 0, Math.PI * 1.5); g.strokePath(); }
    }
    // Big Woof: a felt-blue wave sweeps across the whole screen
    if (live) this.woofT += dt;
    if (this.woofT < 0.55) {
      const k = this.woofT / 0.55, cx = P.x + P.w / 2, cy = P.y + P.h / 2;
      for (let j = 0; j < 3; j++) { const kk = Math.max(0, k - j * 0.12); if (kk <= 0) continue; g.lineStyle(10 * (1 - kk) + 2, 0x6fa8ff, 0.55 * (1 - kk)); g.strokeCircle(cx, cy, 30 + kk * vw * 1.1); }
      g.fillStyle(0x6fa8ff, 0.10 * (1 - k)); g.fillRect(cam, this.lay.viewTop, vw, 2000);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; if (live) r.t += dt; const k = r.t / 0.45;
      if (k >= 1) { this.rings.splice(i, 1); continue; }
      g.lineStyle(6 * (1 - k) + 1, 0x2a7de1, 1 - k); g.strokeCircle(r.x, r.y, 20 + k * TUNE.barkRadius * 0.9);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (live) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      g.fillStyle(p.color, Math.max(0, p.life / p.max)); g.fillCircle(p.x, p.y, p.r);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; if (live) { f.life -= dt; f.o.y -= 80 * dt; }
      f.o.setAlpha(Math.max(0, f.life / 0.5)); if (f.life <= 0) { f.o.destroy(); this.floats.splice(i, 1); }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i]; if (live) b.t += dt;
      if (b.t > 0.8) { b.s.destroy(); this.bursts.splice(i, 1); continue; }
      const p = Math.min(1, b.t / 0.12), a = b.t > 0.6 ? 1 - (b.t - 0.6) / 0.2 : 1, sc = 0.6 + 0.5 * p;
      b.s.setScale(sc * K).setAlpha(Math.max(0, a)).setPosition(b.x, b.y - b.t * 20);
    }
  }
}
