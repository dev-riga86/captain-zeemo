import Phaser from 'phaser';
import { DPR } from '../layout';
import { Save } from '../core/save';
import { button, text, C } from '../ui';
import { unlockAudio, sfx } from '../audio/sfx';
import { AVATARS } from '../welcome';
import { PANT_FRAMES, ART_SCALE } from '../art/atlas';

// Premium Journey map (idea #19), the landing hub (idea #25).
// A scrollable felt diorama with 3 depth layers:
//   back  = pastel felt scenery (A-008/A-009), moves slowly
//   path  = stitched felt ribbon, paw-stamp pedestals, room banner, Zeemo
//   front = felt bushes/flowers that slide past faster than the path
// Rooms group levels; the next room is a locked "zZ" door until it ships.

type Node = { x: number; y: number; n: number; kind: 'level' | 'endless' | 'door' };
const LEVELS = [
  { n: 1, name: 'Living Room Patrol' },
  { n: 2, name: 'Sofa Summit' },
  { n: 3, name: 'Midnight Snack Run' },
];
const PALE = { mint: 0xb9e2c8, mintDk: 0x8fcaa6, peach: 0xf7b9a0, peachDk: 0xe89c82, lilac: 0xc8b6e6, lilacDk: 0xa996cf, butter: 0xffe08a, sky: 0xbfe0f5, cream: 0xfff3df, stitch: 0xfffaf0, grey: 0xb9b2c4, greyDk: 0x9a92a8 };

export class JourneyScene extends Phaser.Scene {
  constructor() { super('Journey'); }
  private portrait = false;
  private worldLen = 0;
  private dragging = false;
  private dragDist = 0;
  private vel = 0;
  private back!: Phaser.GameObjects.Image;
  private backBase = { x: 0, y: 0, range: 0 };

  create() {
    const { width: w, height: h } = this.scale;
    const portrait = (this.portrait = h > w);
    const cam = this.cameras.main;
    cam.fadeIn(250, 255, 250, 240);
    this.input.once('pointerdown', () => unlockAudio());

    // ---- world size: about two screens of map along the scroll axis
    this.worldLen = portrait ? Math.round(h * 2.1) : Math.round(w * 2.0);
    const worldW = portrait ? w : this.worldLen, worldH = portrait ? this.worldLen : h;
    cam.setBounds(0, 0, worldW, worldH);

    // ---- back layer: diorama, fixed to the screen, shifted a little for parallax
    const key = portrait ? 'bg_tall' : 'bg_wide';
    this.back = this.add.image(0, 0, key).setScrollFactor(0).setDepth(-10);
    const extra = 1.12; // slightly bigger than the screen so it can drift
    this.back.setScale(Math.max(w / this.back.width, h / this.back.height) * extra);
    this.backBase = { x: w / 2, y: portrait ? h / 2 : h - this.back.displayHeight / 2, range: (portrait ? this.back.displayHeight - h : this.back.displayWidth - w) / 2 };
    this.back.setPosition(this.backBase.x, this.backBase.y);
    this.add.rectangle(0, 0, w, h, 0xffffff, 0.12).setOrigin(0).setScrollFactor(0).setDepth(-9);

    // ---- nodes along the map
    const nodes = this.layoutNodes(w, h);
    this.drawPath(nodes);
    this.drawRoomBanner(nodes[0], 'Room 1 · Living Room');
    nodes.forEach((nd) => (nd.kind === 'door' ? this.drawDoor(nd) : this.drawPedestal(nd)));
    this.drawFront(w, h, worldW, worldH);

    // ---- Zeemo on the current node; hops forward if a new level opened
    const unlocked = Math.min(Save.data.unlocked, 4);
    const seen = Math.min(Math.max(1, Save.data.seenUnlocked || 1), unlocked);
    const at = (k: number) => nodes[Math.min(k, 4) - 1];
    const off = 58 * DPR;
    const zPos = (nd: Node) => ({ x: nd.x + (portrait && nd.x > w / 2 ? -off : off), y: nd.y - 6 * DPR });
    const start = zPos(at(seen));
    const z = this.add.sprite(start.x, start.y, 'art', 'z_idle_0').setScale(1.25 * DPR / ART_SCALE).setDepth(5);
    let t = 0;
    this.events.on('update', (_: number, dt: number) => { t += dt / 1000; z.setFrame('z_idle_' + (Math.floor(t * 9 / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES)); });
    this.centerOn(z.x, z.y, false);
    if (unlocked > seen) {
      const to = zPos(at(unlocked));
      this.time.delayedCall(700, () => this.hop(z, to, at(unlocked)));
      Save.data.seenUnlocked = unlocked; Save.write();
    }

    // ---- fixed header (screen space)
    this.header(w, h);
    this.setupScroll(w, h);

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (/^Digit[1-4]$/.test(e.code)) { const n = +e.code.slice(5); if (n <= Save.data.unlocked) this.play(n); }
    });
    this.scale.once('resize', () => this.scene.restart());
  }

  update(_: number, dtMs: number) {
    const cam = this.cameras.main, dt = dtMs / 1000;
    if (!this.dragging && Math.abs(this.vel) > 1) {
      if (this.portrait) cam.scrollY += this.vel * dt; else cam.scrollX += this.vel * dt;
      this.vel *= Math.pow(0.04, dt);
    }
    // parallax for the back layer: drift a fraction of the camera travel
    const maxScroll = this.portrait ? cam.getBounds().height - cam.height : cam.getBounds().width - cam.width;
    const k = maxScroll > 0 ? (this.portrait ? cam.scrollY : cam.scrollX) / maxScroll : 0; // 0..1
    const shift = (0.5 - k) * 2 * this.backBase.range;
    if (this.portrait) this.back.y = this.backBase.y + shift; else this.back.x = this.backBase.x + shift;
  }

  // ---------------------------------------------------------------- layout
  private layoutNodes(w: number, h: number): Node[] {
    const L = this.worldLen, out: Node[] = [];
    const kinds: Node['kind'][] = ['level', 'level', 'level', 'endless', 'door'];
    kinds.forEach((kind, i) => {
      const k = i / (kinds.length - 1);
      if (this.portrait) {
        const y = L - h * 0.22 - k * (L - h * 0.5);
        const x = w * (0.5 + Math.sin(i * 1.9 + 0.6) * 0.2);
        out.push({ x, y, n: i + 1, kind });
      } else {
        const x = w * 0.2 + k * (L - w * 0.42);
        const y = h * (0.56 + Math.sin(i * 1.7 + 0.3) * 0.13);
        out.push({ x, y, n: i + 1, kind });
      }
    });
    return out;
  }

  // ---------------------------------------------------------------- path
  private drawPath(nodes: Node[]) {
    const pts = nodes.map((n) => new Phaser.Math.Vector2(n.x, n.y + 8 * DPR));
    const curve = new Phaser.Curves.Spline(pts);
    const len = curve.getLength(), sp = curve.getSpacedPoints(Math.max(40, Math.floor(len / (6 * DPR))));
    const g = this.add.graphics().setDepth(1);
    const ribbon = (width: number, color: number, alpha = 1) => {
      g.lineStyle(width, color, alpha); g.beginPath(); g.moveTo(sp[0].x, sp[0].y);
      for (const p of sp) g.lineTo(p.x, p.y); g.strokePath();
    };
    ribbon(34 * DPR, 0x0a0f2a, 0.12);
    ribbon(30 * DPR, 0xe9cfa8);
    ribbon(22 * DPR, PALE.cream);
    // running stitches down both edges of the felt ribbon
    const st = curve.getSpacedPoints(Math.floor(len / (11 * DPR)));
    g.fillStyle(0xd9b98c, 1);
    for (let i = 1; i < st.length; i++) {
      const a = st[i - 1], b = st[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d, ox = nx * 7.5 * DPR, oy = ny * 7.5 * DPR;
      if (i % 2) {
        g.lineStyle(2 * DPR, 0xd9b98c, 1);
        g.lineBetween(a.x + ox, a.y + oy, (a.x + b.x) / 2 + ox, (a.y + b.y) / 2 + oy);
        g.lineBetween(a.x - ox, a.y - oy, (a.x + b.x) / 2 - ox, (a.y + b.y) / 2 - oy);
      }
    }
    // little paw prints along the ribbon centre
    const pp = curve.getSpacedPoints(Math.floor(len / (46 * DPR)));
    for (let i = 1; i < pp.length - 1; i++) {
      const p = pp[i], q = pp[i + 1], ang = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      this.add.image(p.x, p.y, 'art', 'paw_white').setScale(0.42 * DPR / ART_SCALE).setRotation(ang).setTint(0xe2c6a0).setDepth(1);
    }
  }

  // ---------------------------------------------------------------- pedestals
  private drawPedestal(nd: Node) {
    const unlockedTo = Save.data.unlocked;
    const isEndless = nd.kind === 'endless';
    const open = isEndless ? unlockedTo >= 4 : nd.n <= unlockedTo;
    const cleared = !isEndless && nd.n < unlockedTo;
    const current = open && !cleared && !isEndless ? true : isEndless && open;
    const r = 34 * DPR;
    const cont = this.add.container(nd.x, nd.y).setDepth(3);
    const g = this.add.graphics();
    const top = open ? C.red : PALE.grey, side = open ? 0xa81c24 : PALE.greyDk;
    g.fillStyle(0x0a0f2a, 0.18); g.fillEllipse(3 * DPR, r * 0.95, r * 2.3, r * 0.7);
    g.fillStyle(side, 1); g.fillEllipse(0, 12 * DPR, r * 2.12, r * 1.5);
    g.fillRect(-r * 1.06, 0, r * 2.12, 12 * DPR);
    g.fillStyle(PALE.stitch, 1); g.fillCircle(0, 0, r + 5 * DPR);
    g.fillStyle(top, 1); g.fillCircle(0, 0, r);
    // stitched ring
    g.fillStyle(PALE.stitch, 0.9);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; g.fillCircle(Math.cos(a) * (r - 6 * DPR), Math.sin(a) * (r - 6 * DPR), 1.6 * DPR); }
    cont.add(g);
    if (open) {
      cont.add(this.add.image(0, -7 * DPR, 'art', 'paw_white').setScale(1.0 * DPR / ART_SCALE));
      cont.add(text(this, 0, 15 * DPR, isEndless ? '∞' : String(nd.n), isEndless ? 18 : 15, '#ffffff'));
    } else {
      cont.add(text(this, 0, 0, isEndless ? '∞' : String(nd.n), 24, '#ffffff'));
    }
    // name tag
    const name = isEndless ? 'Endless Patrol' : LEVELS[nd.n - 1].name;
    const tag = this.feltTag(0, r + 26 * DPR, (open ? '' : 'Locked · ') + name, open ? C.ink : '#6d6478');
    cont.add(tag);
    // paw-stars from the best clear
    if (!isEndless) {
      const got = Save.data.levelStars[nd.n] || (cleared ? 1 : 0);
      for (let i = 0; i < 3; i++) {
        const sx = (i - 1) * 22 * DPR, sy = -r - 12 * DPR + (i === 1 ? -6 * DPR : 0);
        const s = this.add.star(sx, sy, 5, 5 * DPR, 11 * DPR, i < got ? PALE.butter : 0xffffff, i < got ? 1 : 0.55).setStrokeStyle(2 * DPR, i < got ? 0xd99a1a : 0xd8d0de);
        cont.add(s);
      }
    }
    const best = !isEndless ? Save.data.levelBest[nd.n] : Save.data.best;
    if (best && open) cont.add(text(this, 0, r + 50 * DPR, 'Best ' + best, 12, '#21473a'));
    if (current) {
      const ring = this.add.circle(0, 0, r + 9 * DPR).setStrokeStyle(4 * DPR, PALE.butter, 1);
      cont.addAt(ring, 0);
      this.tweens.add({ targets: ring, scale: 1.22, alpha: 0, duration: 1200, repeat: -1, ease: 'Sine.out' });
      this.tweens.add({ targets: cont, y: nd.y - 3 * DPR, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    if (open) {
      const hit = this.add.zone(nd.x, nd.y, r * 2.4, r * 2.6).setInteractive({ useHandCursor: true }).setDepth(6);
      hit.on('pointerup', () => { if (this.dragDist < 12 * DPR) this.play(isEndless ? Math.max(4, Save.data.unlocked) : nd.n); });
    }
    (nd as any).cont = cont;
  }

  private drawDoor(nd: Node) {
    const cont = this.add.container(nd.x, nd.y).setDepth(3);
    const g = this.add.graphics();
    const dw = 70 * DPR, dh = 92 * DPR;
    g.fillStyle(0x0a0f2a, 0.16); g.fillEllipse(4 * DPR, dh * 0.42, dw * 1.5, 18 * DPR);
    g.fillStyle(PALE.peachDk, 1); g.fillRoundedRect(-dw / 2 - 8 * DPR, -dh / 2 - 8 * DPR, dw + 16 * DPR, dh + 8 * DPR, { tl: dw / 2 + 8 * DPR, tr: dw / 2 + 8 * DPR, bl: 0, br: 0 });
    g.fillStyle(PALE.lilac, 1); g.fillRoundedRect(-dw / 2, -dh / 2, dw, dh, { tl: dw / 2, tr: dw / 2, bl: 0, br: 0 });
    g.lineStyle(2 * DPR, PALE.stitch, 0.9);
    for (let y = -dh / 2 + 34 * DPR; y < dh / 2 - 6 * DPR; y += 10 * DPR) g.lineBetween(-dw / 2 + 7 * DPR, y, -dw / 2 + 13 * DPR, y);
    g.fillStyle(PALE.butter, 1); g.fillCircle(dw / 2 - 14 * DPR, 6 * DPR, 5 * DPR);
    cont.add(g);
    const zz = text(this, dw * 0.25, -dh / 2 - 6 * DPR, 'zZ', 22, '#6d5a9a');
    cont.add(zz);
    this.tweens.add({ targets: zz, y: zz.y - 10 * DPR, alpha: 0.4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    cont.add(this.feltTag(0, dh / 2 + 20 * DPR, 'Room 2 · Kitchen · coming soon', '#6d6478'));
  }

  private drawRoomBanner(first: Node, label: string) {
    const x = this.portrait ? this.scale.width / 2 : first.x - 10 * DPR;
    const y = this.portrait ? first.y + 120 * DPR : first.y - 112 * DPR;
    const c = this.add.container(x, y).setDepth(2);
    const t = text(this, 0, 0, label, 15, '#FFF3DC');
    const bw = t.width + 36 * DPR, bh = 32 * DPR;
    const g = this.add.graphics();
    g.fillStyle(0x16204a, 1);
    g.fillTriangle(-bw / 2 - 14 * DPR, -bh / 2 + 6 * DPR, -bw / 2 + 4 * DPR, -bh / 2 + 6 * DPR, -bw / 2 + 4 * DPR, bh / 2 + 6 * DPR);
    g.fillTriangle(bw / 2 + 14 * DPR, -bh / 2 + 6 * DPR, bw / 2 - 4 * DPR, -bh / 2 + 6 * DPR, bw / 2 - 4 * DPR, bh / 2 + 6 * DPR);
    g.fillStyle(C.navy, 1); g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9 * DPR);
    g.lineStyle(1.6 * DPR, PALE.stitch, 0.8);
    for (let xx = -bw / 2 + 8 * DPR; xx < bw / 2 - 8 * DPR; xx += 9 * DPR) { g.lineBetween(xx, -bh / 2 + 4 * DPR, xx + 4 * DPR, -bh / 2 + 4 * DPR); g.lineBetween(xx, bh / 2 - 4 * DPR, xx + 4 * DPR, bh / 2 - 4 * DPR); }
    c.add([g, t]);
  }

  private feltTag(x: number, y: number, s: string, color: string) {
    const c = this.add.container(x, y);
    const t = text(this, 0, 0, s, 13, color);
    const bw = t.width + 22 * DPR, bh = 26 * DPR;
    const g = this.add.graphics();
    g.fillStyle(0x0a0f2a, 0.14); g.fillRoundedRect(-bw / 2 + 2 * DPR, -bh / 2 + 3 * DPR, bw, bh, 12 * DPR);
    g.fillStyle(PALE.cream, 1); g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12 * DPR);
    g.lineStyle(1.5 * DPR, 0xe3c9a2, 1); g.strokeRoundedRect(-bw / 2 + 3 * DPR, -bh / 2 + 3 * DPR, bw - 6 * DPR, bh - 6 * DPR, 9 * DPR);
    c.add([g, t]);
    return c;
  }

  // ---------------------------------------------------------------- front layer
  private drawFront(w: number, h: number, worldW: number, worldH: number) {
    const F = 1.35; // moves faster than the path = closer to the camera
    const g = this.add.graphics().setScrollFactor(F).setDepth(8);
    const bush = (x: number, y: number, r: number, col: number, dk: number) => {
      g.fillStyle(0x0a0f2a, 0.12); g.fillEllipse(x + 3 * DPR, y + r * 0.55, r * 2.8, r * 0.7);
      g.fillStyle(dk, 1); [[-0.9, 0.1, 0.75], [0.9, 0.12, 0.72], [0, -0.25, 0.95]].forEach(([dx, dy, s]) => g.fillCircle(x + dx * r, y + dy * r + 3 * DPR, r * s));
      g.fillStyle(col, 1); [[-0.9, 0.1, 0.7], [0.9, 0.12, 0.67], [0, -0.25, 0.9]].forEach(([dx, dy, s]) => g.fillCircle(x + dx * r, y + dy * r, r * s));
      g.fillStyle(PALE.stitch, 0.85);
      for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + i / 13 * 0.9); g.fillCircle(x + Math.cos(a) * r * 0.78, y - 0.25 * r + Math.sin(a) * r * 0.78, 1.3 * DPR); }
    };
    const flower = (x: number, y: number, col: number) => {
      g.lineStyle(3 * DPR, PALE.mintDk, 1); g.lineBetween(x, y, x, y + 26 * DPR);
      g.fillStyle(col, 1); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.fillCircle(x + Math.cos(a) * 7 * DPR, y + Math.sin(a) * 7 * DPR, 6 * DPR); }
      g.fillStyle(PALE.butter, 1); g.fillCircle(x, y, 5 * DPR);
    };
    const span = (this.portrait ? worldH : worldW) * F;
    const cols = [[PALE.mint, PALE.mintDk], [PALE.peach, PALE.peachDk], [PALE.lilac, PALE.lilacDk]];
    let i = 0;
    for (let p = -80 * DPR; p < span; p += 150 * DPR, i++) {
      const [c, d] = cols[i % 3], r = (30 + (i * 37) % 18) * DPR;
      if (this.portrait) {
        const side = i % 2 ? w + 22 * DPR : -22 * DPR;
        bush(side, p, r, c, d);
        if (i % 3 === 1) flower(i % 2 ? w - 22 * DPR : 22 * DPR, p + 60 * DPR, i % 2 ? PALE.peach : 0xffffff);
      } else {
        bush(p, h + 6 * DPR, r, c, d);
        if (i % 2) flower(p + 72 * DPR, h - 34 * DPR, i % 4 === 1 ? PALE.peach : 0xffffff);
      }
    }
  }

  // ---------------------------------------------------------------- header
  private header(w: number, h: number) {
    const fix = <T extends Phaser.GameObjects.GameObject & { setScrollFactor: (n: number) => T; setDepth: (n: number) => T }>(o: T) => o.setScrollFactor(0).setDepth(20);
    const nick = Save.data.nickname || 'Guest';
    const dot = fix(this.add.circle(18 * DPR, 30 * DPR, 7 * DPR, Phaser.Display.Color.HexStringToColor(AVATARS[Save.data.avatar]?.color || '#D7262E').color).setStrokeStyle(2 * DPR, C.paper));
    fix(text(this, dot.x + 14 * DPR, 30 * DPR, 'Hi, ' + nick + '!', 16, '#1E2A5A').setOrigin(0, 0.5));
    const title = text(this, w / 2, (this.portrait ? 74 : 30) * DPR, "Zeemo's Journey", 26, '#FFF3DC');
    title.setStroke('#1E2A5A', 7 * DPR); fix(title);
    this.gearButton(w - 38 * DPR, 34 * DPR);
    const hint = fix(text(this, w / 2, h - 16 * DPR, this.portrait ? 'Swipe up to explore' : 'Swipe to explore', 12, '#21473a'));
    this.tweens.add({ targets: hint, alpha: 0, delay: 3500, duration: 800 });
  }

  // ---------------------------------------------------------------- scrolling
  private setupScroll(w: number, h: number) {
    let last = 0, lastT = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.dragging = true; this.dragDist = 0; this.vel = 0; last = this.portrait ? p.y : p.x; lastT = p.time; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragging || !p.isDown) return;
      const cur = this.portrait ? p.y : p.x, d = cur - last, dt = Math.max(1, p.time - lastT) / 1000;
      this.dragDist += Math.abs(d);
      const cam = this.cameras.main;
      if (this.portrait) cam.scrollY -= d; else cam.scrollX -= d;
      this.vel = -d / dt; last = cur; lastT = p.time;
    });
    this.input.on('pointerup', () => { this.dragging = false; if (this.dragDist < 12 * DPR) this.vel = 0; });
    this.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) => { const cam = this.cameras.main; if (this.portrait) cam.scrollY += dy; else cam.scrollX += dy + dx; });
  }

  private centerOn(x: number, y: number, smooth: boolean) {
    const cam = this.cameras.main;
    if (smooth) cam.pan(x, y, 700, Phaser.Math.Easing.Sine.InOut as any);
    else cam.centerOn(x, y);
  }

  private hop(z: Phaser.GameObjects.Sprite, to: { x: number; y: number }, nd: Node) {
    const from = { x: z.x, y: z.y }, hops = 3;
    this.centerOn(to.x, to.y, true);
    for (let i = 0; i < hops; i++) {
      this.time.delayedCall(i * 380, () => {
        sfx('jump');
        const a = { x: from.x + (to.x - from.x) * i / hops, y: from.y + (to.y - from.y) * i / hops };
        const b = { x: from.x + (to.x - from.x) * (i + 1) / hops, y: from.y + (to.y - from.y) * (i + 1) / hops };
        this.tweens.addCounter({ from: 0, to: 1, duration: 340, ease: 'Sine.inOut', onUpdate: (tw) => {
          const k = tw.getValue() ?? 0; z.x = a.x + (b.x - a.x) * k; z.y = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * 34 * DPR;
          z.setScale(1.25 * DPR / ART_SCALE * (1 + Math.sin(Math.PI * k) * 0.06));
        } });
      });
    }
    this.time.delayedCall(hops * 380 + 60, () => {
      sfx('big');
      const cont = (nd as any).cont as Phaser.GameObjects.Container | undefined;
      if (cont) { cont.setScale(0.7); this.tweens.add({ targets: cont, scale: 1, duration: 500, ease: 'Back.out' }); }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const s = this.add.star(nd.x, nd.y, 4, 4 * DPR, 10 * DPR, PALE.butter).setDepth(7).setStrokeStyle(2 * DPR, 0xfffaf0);
        this.tweens.add({ targets: s, x: nd.x + Math.cos(a) * 62 * DPR, y: nd.y + Math.sin(a) * 62 * DPR, alpha: 0, angle: 120, duration: 650, ease: 'Cubic.out', onComplete: () => s.destroy() });
      }
    });
  }

  private play(n: number) {
    sfx('tap');
    this.scene.start('Game', { level: n });
  }

  // ---------------------------------------------------------------- settings
  private gearButton(x: number, y: number) {
    const r = 18 * DPR, g = this.add.graphics({ x, y }).setScrollFactor(0).setDepth(20);
    g.fillStyle(0x0a0f2a, 0.25); g.fillCircle(2 * DPR, 4 * DPR, r + 4 * DPR);
    g.fillStyle(C.paper, 1); g.fillCircle(0, 0, r + 4 * DPR);
    g.fillStyle(C.navy, 1);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.fillCircle(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.24); }
    g.fillCircle(0, 0, r * 0.62); g.fillStyle(C.paper, 1); g.fillCircle(0, 0, r * 0.26);
    const z = this.add.zone(x, y, r * 2.8, r * 2.8).setScrollFactor(0).setDepth(21).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => { if (this.dragDist < 12 * DPR) { sfx('tap'); this.openSettings(); } });
  }
  private openSettings() {
    const { width: w, height: h } = this.scale;
    const layer = this.add.container(0, 0).setDepth(50).setScrollFactor(0);
    const shade = this.add.rectangle(0, 0, w, h, 0x141a3a, 0.55).setOrigin(0).setInteractive();
    const pw = Math.min(w * 0.86, 340 * DPR), ph = 250 * DPR, px = w / 2, py = h / 2;
    const card = this.add.graphics();
    card.fillStyle(0x0a0f2a, 0.3); card.fillRoundedRect(px - pw / 2 + 3 * DPR, py - ph / 2 + 7 * DPR, pw, ph, 24 * DPR);
    card.fillStyle(C.paper, 1); card.fillRoundedRect(px - pw / 2 - 5 * DPR, py - ph / 2 - 5 * DPR, pw + 10 * DPR, ph + 10 * DPR, 28 * DPR);
    card.fillStyle(0xfff3df, 1); card.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 24 * DPR);
    const title = text(this, px, py - ph / 2 + 30 * DPR, 'Settings', 22);
    const close = () => { layer.destroy(); this.dragDist = 99 * DPR; };
    const snd = button(this, px, py - 30 * DPR, 220, 48, Save.data.muted ? 'Sound: Off' : 'Sound: On', () => { Save.data.muted = !Save.data.muted; Save.write(); layer.destroy(); this.openSettings(); }, Save.data.muted ? 0xd9d3dc : C.yellow);
    const prof = button(this, px, py + 30 * DPR, 220, 48, 'Nickname & bow tie', () => { Save.data.termsV = 0; Save.write(); this.scene.start('Home'); }, C.paper);
    const done = button(this, px, py + 88 * DPR, 140, 44, 'Close', close, C.paper);
    shade.on('pointerup', close);
    layer.add([shade, card, title, snd, prof, done]);
  }
}
