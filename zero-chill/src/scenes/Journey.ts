import Phaser from 'phaser';
import { STICKERS, stickerCount } from '../core/stickers';
import { autoCleanUpdates } from './cleanup';
import { DPR } from '../layout';
import { Save, fmtTime, dayKey, liveStreak } from '../core/save';
import { button, text, C } from '../ui';
import { unlockAudio, sfx } from '../audio/sfx';
import { AVATARS } from '../welcome';
import { PANT_FRAMES, RUN_FRAMES, ART_SCALE } from '../art/atlas';
import { FELT, IDLE_SEQ, hasFelt } from '../art/felt';

// Journey map (ideas #19 + #25 + Ritu's 15 Dec notes): the landing hub.
// - Stage 1 = Living Room, levels 1-30, numbers only (no names)
// - Felt cookie markers (A-010): dough = locked, whole = current, bitten = done; up to 3 paws under done ones
// - Winding felt-cobble road (A-011) sunk into the ground; Zeemo RUNS along it to a newly opened level, then hops onto the cookie
// - Depth: diorama back (slow) / path + cookies / felt bushes in front (fast)
// - Motion: drifting clouds, butterflies, swaying flowers, floating seeds, sparkle trail

export const STAGE_LEVELS = 30;
const PALE = { mint: 0xb9e2c8, mintDk: 0x8fcaa6, peach: 0xf7b9a0, peachDk: 0xe89c82, lilac: 0xc8b6e6, lilacDk: 0xa996cf, butter: 0xffe08a, cream: 0xfff3df, stitch: 0xfffaf0 };
type Node = { x: number; y: number; n: number; door?: boolean; cont?: Phaser.GameObjects.Container };

export class JourneyScene extends Phaser.Scene {
  constructor() { super('Journey'); }
  private portrait = false;
  private dragging = false;
  private dragDist = 0;
  private vel = 0;
  private back!: Phaser.GameObjects.Image;
  private backBase = { x: 0, y: 0, range: 0 };
  private nodes: Node[] = [];
  private R = 34;
  private zee!: Phaser.GameObjects.Sprite;
  private zAt = 1;
  card?: Phaser.GameObjects.Container;
  private running = false;

  create() {
    autoCleanUpdates(this);
    const { width: w, height: h } = this.scale;
    const portrait = (this.portrait = h > w);
    this.running = false; this.vel = 0;
    const cam = this.cameras.main;
    cam.fadeIn(250, 255, 250, 240);
    this.input.once('pointerdown', () => unlockAudio());
    this.R = 36 * DPR;

    // ---- nodes on a diagonal zig-zag
    this.nodes = this.layoutNodes(w, h);
    const last = this.nodes[this.nodes.length - 1];
    const worldW = portrait ? w : last.x + w * 0.3;
    const worldH = portrait ? this.nodes[0].y + h * 0.32 : h;
    cam.setBounds(0, 0, worldW, worldH);

    // ---- back layer: diorama fixed to screen, drifting a little (parallax)
    // stage 1 = felt Living Room backdrop (G-011), falls back to the approved diorama
    const room = this.textures.exists('bg_jlr_wide') && this.textures.exists('bg_jlr_tall');
    this.back = this.add.image(0, 0, room ? (portrait ? 'bg_jlr_tall' : 'bg_jlr_wide') : (portrait ? 'bg_tall' : 'bg_wide')).setScrollFactor(0).setDepth(-10);
    this.back.setScale(Math.max(w / this.back.width, h / this.back.height) * 1.12);
    this.backBase = { x: w / 2, y: portrait ? h / 2 : h - this.back.displayHeight / 2, range: (portrait ? this.back.displayHeight - h : this.back.displayWidth - w) / 2 };
    this.back.setPosition(this.backBase.x, this.backBase.y);
    this.add.rectangle(0, 0, w, h, 0xffffff, 0.12).setOrigin(0).setScrollFactor(0).setDepth(-9);
    if (!room) this.clouds(w, h);

    // ---- path + cookies
    this.drawPath();
    this.drawRoomBanner(this.nodes[0], 'Living Room · Levels 1-' + STAGE_LEVELS);
    this.nodes.forEach((nd) => (nd.door ? this.drawDoor(nd) : this.drawCookie(nd)));
    this.drawFront(w, h, worldW, worldH);
    if (!room) this.butterflies(worldW, worldH);
    this.seeds(w, h);

    // ---- Zeemo: sits on the current cookie; runs there if a new level opened
    const cur = Math.min(Save.data.unlocked, STAGE_LEVELS + 1);
    const seen = Math.min(Math.max(1, Save.data.seenUnlocked || 1), cur);
    const z = this.add.sprite(0, 0, 'art', 'z_idle_0').setScale(1.05 * DPR / ART_SCALE).setDepth(6);
    this.zee = z; this.zAt = cur > seen ? cur : seen;
    const nd0 = this.nodes[seen - 1];
    z.setPosition(nd0.x, nd0.y - this.R * 0.35);
    let t = 0;
    this.felt = hasFelt(this);
    this.events.on('update', (_: number, dt: number) => { t += dt / 1000; if (!this.running) this.idleFrame(z, t); });
    cam.centerOn(z.x, z.y);
    if (cur > seen) {
      Save.data.seenUnlocked = cur; Save.write();
      this.time.delayedCall(600, () => this.runTo(z, seen, cur));
    }

    this.header(w, h);
    this.setupScroll();
    this.input.keyboard?.on('keydown-ENTER', () => { if (cur <= STAGE_LEVELS) this.play(cur); });
    this.scale.once('resize', () => this.scene.restart());
  }

  update(_: number, dtMs: number) {
    const cam = this.cameras.main, dt = dtMs / 1000;
    if (!this.dragging && !this.running && Math.abs(this.vel) > 1) {
      if (this.portrait) cam.scrollY += this.vel * dt; else cam.scrollX += this.vel * dt;
      this.vel *= Math.pow(0.04, dt);
    }
    const b = cam.getBounds();
    const maxScroll = this.portrait ? b.height - cam.height : b.width - cam.width;
    const k = maxScroll > 0 ? (this.portrait ? cam.scrollY : cam.scrollX) / maxScroll : 0;
    const shift = (0.5 - k) * 2 * this.backBase.range;
    if (this.portrait) this.back.y = this.backBase.y + shift; else this.back.x = this.backBase.x + shift;
  }

  // ------------------------------------------------------------ layout
  private layoutNodes(w: number, h: number): Node[] {
    const out: Node[] = [];
    const total = STAGE_LEVELS + 1; // + the next-room door
    for (let i = 0; i < total; i++) {
      const s = Math.sin(i * 0.85 + 0.4);
      if (this.portrait) {
        // a winding road climbing upward (level 1 at the bottom)
        const gap = 112 * DPR, top = h * 0.36;
        out.push({ x: w * (0.5 + 0.27 * s), y: top + (total - 1 - i) * gap, n: i + 1 });
      } else {
        const gap = 140 * DPR;
        out.push({ x: w * 0.2 + i * gap, y: h * (0.56 + 0.15 * s), n: i + 1 });
      }
    }
    out[out.length - 1].door = true;
    return out;
  }

  // ------------------------------------------------------------ winding felt road (A-011 texture bent along a spline)
  private road: Phaser.Math.Vector2[] = [];
  private nodeIdx: number[] = [];
  private depthF: (y: number) => number = () => 1;
  private drawPath() {
    const N = this.nodes, W0 = 72 * DPR; // full road width incl. grass bank + rim (near / bottom of screen)
    // extend the curve a little past the first and last stops
    const first = N[0], second = N[1], last = N[N.length - 1], prev = N[N.length - 2];
    const ctrl = [new Phaser.Math.Vector2(first.x - (second.x - first.x) * 0.6, first.y - (second.y - first.y) * 0.6), ...N.map((n) => new Phaser.Math.Vector2(n.x, n.y)), new Phaser.Math.Vector2(last.x + (last.x - prev.x) * 0.4, last.y + (last.y - prev.y) * 0.4)];
    const spline = new Phaser.Curves.Spline(ctrl);
    const step = 6 * DPR;
    const pts = spline.getSpacedPoints(Math.ceil(spline.getLength() / step));
    this.road = pts;
    this.nodeIdx = N.map((n) => { let best = 0, bd = Infinity; pts.forEach((p, i) => { const d = (p.x - n.x) ** 2 + (p.y - n.y) ** 2; if (d < bd) { bd = d; best = i; } }); return best; });
    const normal = (i: number) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: -dy / d, y: dx / d }; };

    // depth: in portrait the road narrows towards the top of the SCREEN (far away), live as you scroll
    const cam = this.cameras.main;
    const F = (y: number) => this.portrait ? 0.5 + 0.5 * Phaser.Math.Clamp((y - cam.scrollY) / cam.height, 0, 1) : 1;
    this.depthF = F;

    // one baked strip: grass bank, felt rim, cobbles (A-011) with an inner shadow on the far edge, a lit lip + stitches on the near edge
    const indoor = this.textures.exists('road_indoor');
    const key = indoor ? 'road_strip_in' : 'road_strip';
    if (indoor && !this.textures.exists(key)) {
      // indoor felt runner (G-014): rug laid on the wooden floor, thin darker felt edge + soft inner shade
      const src = this.textures.get('road_indoor').getSourceImage() as HTMLImageElement;
      const H = 144, u = H / 72, tw = Math.round(src.width * (H - 4 * u) / src.height);
      const ct = this.textures.createCanvas(key, tw, H)!, c = ct.context;
      c.fillStyle = '#b8875a'; c.fillRect(0, 0, tw, H);
      c.drawImage(src, 0, 2 * u, tw, H - 4 * u);
      const g = c.createLinearGradient(0, 2 * u, 0, 10 * u); g.addColorStop(0, 'rgba(90,58,36,0.28)'); g.addColorStop(1, 'rgba(90,58,36,0)');
      c.fillStyle = g; c.fillRect(0, 2 * u, tw, 8 * u);
      ct.refresh();
    }
    if (!indoor && !this.textures.exists(key)) {
      const src = this.textures.get('road_felt').getSourceImage() as HTMLImageElement;
      const H = 144, u = H / 72, cob = 60 * u, tw = Math.round(src.width * cob / src.height);
      const ct = this.textures.createCanvas(key, tw, H)!, c = ct.context;
      const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
      c.fillStyle = hex(0x86b98f); c.fillRect(0, 0, tw, H);
      c.fillStyle = hex(0xc9936c); c.fillRect(0, 4 * u, tw, H - 7 * u);
      const top = 6 * u;
      c.drawImage(src, 0, top, tw, cob);
      const g = c.createLinearGradient(0, top, 0, top + 9 * u); g.addColorStop(0, 'rgba(90,58,36,0.38)'); g.addColorStop(1, 'rgba(90,58,36,0)');
      c.fillStyle = g; c.fillRect(0, top, tw, 9 * u);
      c.fillStyle = 'rgba(255,243,223,0.92)'; c.fillRect(0, top + cob - 3 * u, tw, 3 * u);
      c.strokeStyle = hex(0xd9b98c); c.lineWidth = 1.6 * u; c.setLineDash([5 * u, 4 * u]);
      c.beginPath(); c.moveTo(0, top + cob - 6 * u); c.lineTo(tw, top + cob - 6 * u); c.stroke();
      ct.refresh();
    }
    if (!this.textures.exists('road_shade')) { const ct = this.textures.createCanvas('road_shade', 8, 80)!; ct.context.fillStyle = '#3c5a3a'; ct.context.fillRect(0, 0, 8, 80); ct.refresh(); }

    const ropes: { r: Phaser.GameObjects.Rope; y0: number; y1: number }[] = [];
    const taper = (r: Phaser.GameObjects.Rope, scale: number) => {
      const orig = r.updateVertices.bind(r);
      (r as any).updateVertices = () => {
        orig();
        const v = r.vertices, P = r.points;
        for (let i = 0; i < P.length; i++) { const f = F(P[i].y) * scale, k = i * 4; v[k] = P[i].x + (v[k] - P[i].x) * f; v[k + 1] = P[i].y + (v[k + 1] - P[i].y) * f; v[k + 2] = P[i].x + (v[k + 2] - P[i].x) * f; v[k + 3] = P[i].y + (v[k + 3] - P[i].y) * f; }
        return r;
      };
    };
    const lay = (tex: string, texH: number, width: number, oy: number, depth: number, alpha: number, per: number) => {
      for (let s = 0; s < pts.length - 1; s += per) {
        const chunk = pts.slice(s, Math.min(pts.length, s + per + 1)).map((p) => new Phaser.Math.Vector2(p.x, p.y + oy));
        if (chunk.length < 2) break;
        const r = this.add.rope(0, 0, tex, undefined, chunk, true).setDepth(depth).setAlpha(alpha);
        taper(r, width / texH); r.setDirty();
        let y0 = Infinity, y1 = -Infinity; for (const p of chunk) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        ropes.push({ r, y0: y0 - W0, y1: y1 + W0 });
      }
    };
    const stripW = (this.textures.get(key).getSourceImage() as HTMLCanvasElement).width;
    const per = Math.max(2, Math.round(stripW * (W0 / 144) / step));
    lay('road_shade', 80, W0 + 8 * DPR, 7 * DPR, 1, 0.16, per);
    lay(key, 144, W0, 0, 1.5, 1, per);

    // grass tufts, pebbles and tiny flowers over both edges (they follow the taper too)
    const mk = (k: string, draw: (g: Phaser.GameObjects.Graphics) => void, w: number, h: number) => { if (this.textures.exists(k)) return; const g = this.make.graphics({}, false); draw(g); g.generateTexture(k, w, h); g.destroy(); };
    const S = 2 * DPR;
    const grass = (col: number) => (g: Phaser.GameObjects.Graphics) => { g.fillStyle(col, 1); for (let k = -1; k <= 1; k++) g.fillTriangle(9 * S + k * 5 * S - 3 * S, 14 * S, 9 * S + k * 5 * S + 3 * S, 14 * S, 9 * S + k * 4 * S + k * 1.5 * S, (k === 0 ? 0 : 4) * S); };
    mk('tuft_g1', grass(PALE.mintDk), 18 * S, 14 * S);
    mk('tuft_g2', grass(PALE.mint), 18 * S, 14 * S);
    mk('tuft_pb', (g) => { g.fillStyle(0x0a0f2a, 0.12); g.fillEllipse(7 * S, 6 * S, 11 * S, 5 * S); g.fillStyle(0xe8dccb, 1); g.fillEllipse(6 * S, 4.5 * S, 10 * S, 7 * S); g.fillStyle(0xfffaf0, 0.7); g.fillEllipse(4.5 * S, 3 * S, 4 * S, 2.5 * S); }, 13 * S, 9 * S);
    const flower = (col: number) => (g: Phaser.GameObjects.Graphics) => { g.fillStyle(col, 1); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.fillCircle(7 * S + Math.cos(a) * 3.5 * S, 7 * S + Math.sin(a) * 3.5 * S, 3 * S); } g.fillStyle(PALE.butter, 1); g.fillCircle(7 * S, 7 * S, 2.4 * S); };
    mk('tuft_fp', flower(PALE.peach), 14 * S, 14 * S);
    mk('tuft_fw', flower(0xffffff), 14 * S, 14 * S);
    const tufts: { i: number; side: number; img: Phaser.GameObjects.Image; nm: { x: number; y: number } }[] = [];
    for (let i = 4; i < pts.length - 2 && !indoor; i += 7) { // no grass indoors
      for (const side of [-1, 1]) {
        const j = ((i * 37 + (side > 0 ? 11 : 0)) % 17) / 17;
        const tex = j < 0.3 ? 'tuft_g1' : j < 0.55 ? 'tuft_g2' : j < 0.75 ? 'tuft_pb' : j < 0.8 ? 'tuft_fp' : j < 0.85 ? 'tuft_fw' : '';
        if (!tex) continue;
        const img = this.add.image(0, 0, tex).setOrigin(0.5, 0.85).setScale(0.5).setDepth(2);
        tufts.push({ i, side, img, nm: normal(i) });
      }
    }
    const placeTufts = (y0: number, y1: number) => {
      for (const t of tufts) {
        const p = pts[t.i]; if (p.y < y0 || p.y > y1) continue;
        const f = F(p.y), hw = (W0 / 2 - 4 * DPR) * f;
        t.img.setPosition(p.x + t.nm.x * t.side * hw, p.y + t.nm.y * t.side * hw).setScale(0.5 * (0.55 + 0.45 * f));
      }
    };
    placeTufts(-Infinity, Infinity);

    // live re-taper while scrolling (portrait only; only the parts on screen)
    if (this.portrait) {
      let last = NaN;
      this.events.on('postupdate', () => {
        if (Math.abs(cam.scrollY - last) < 0.5) return;
        last = cam.scrollY;
        const y0 = cam.scrollY - W0, y1 = cam.scrollY + cam.height + W0;
        for (const o of ropes) if (o.y1 >= y0 && o.y0 <= y1) o.r.setDirty();
        placeTufts(y0, y1);
      });
    }
  }

  // ------------------------------------------------------------ cookies
  private drawCookie(nd: Node) {
    const n = nd.n, unlocked = Save.data.unlocked;
    const done = n < unlocked, current = n === unlocked, locked = n > unlocked;
    const R = this.R;
    const cont = this.add.container(nd.x, nd.y).setDepth(3);
    const shadow = this.add.ellipse(2 * DPR, R * 0.78, R * 1.9, R * 0.5, 0x0a0f2a, 0.16);
    const key = locked ? 'cookie_dough' : done ? 'cookie_bitten' : 'cookie_whole';
    const img = this.add.image(0, 0, key);
    img.setScale((R * 2.15) / img.width);
    cont.add([shadow, img]);
    cont.add(text(this, 0, DPR, String(n), n >= 10 ? 20 : 22, locked ? '#b59a72' : '#1E2A5A'));
    if (done) {
      const got = Math.max(1, Save.data.levelStars[n] || 1);
      for (let i = 0; i < 3; i++) {
        const p = this.add.image((i - 1) * 19 * DPR, R + 10 * DPR + (i === 1 ? 4 * DPR : 0), 'art', 'paw_white').setScale(0.62 * DPR / ART_SCALE);
        p.setTint(i < got ? 0xd7262e : 0xd8cfc4).setAlpha(i < got ? 1 : 0.8);
        cont.add(p);
      }
      // replay badge
      const bx = R * 0.72, by = -R * 0.72;
      const bg = this.add.circle(bx, by, 11 * DPR, PALE.mint).setStrokeStyle(2 * DPR, 0xffffff, 1);
      cont.add([bg, text(this, bx, by + 0.5 * DPR, '↻', 14, '#1E2A5A')]);
    }
    if (current) {
      const ring = this.add.circle(0, 0, R + 6 * DPR).setStrokeStyle(4 * DPR, PALE.butter, 1);
      cont.addAt(ring, 0);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0, duration: 1300, repeat: -1, ease: 'Sine.out' });
      this.tweens.add({ targets: img, angle: { from: -4, to: 4 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const play = this.feltTag(0, R + 22 * DPR, 'PLAY', '#1E2A5A', PALE.butter);
      cont.add(play);
      this.tweens.add({ targets: play, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    if (!locked) {
      const hit = this.add.zone(nd.x, nd.y + R * 0.2, R * 3, R * 3.3).setInteractive({ useHandCursor: true }).setDepth(7);
      hit.on('pointerup', () => { if (this.dragDist < 18 * DPR && !this.running && !this.card) { if (done) this.replayCard(n); else this.goPlay(n); } });
    }
    nd.cont = cont;
  }

  private drawDoor(nd: Node) {
    const open = Save.data.unlocked > STAGE_LEVELS;
    const cont = this.add.container(nd.x, nd.y - 30 * DPR).setDepth(3);
    const g = this.add.graphics();
    const dw = 72 * DPR, dh = 96 * DPR;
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
    cont.add(this.feltTag(0, dh / 2 + 22 * DPR, open ? 'Kitchen · coming soon!' : 'Kitchen · after level ' + STAGE_LEVELS, '#6d6478'));
  }

  private drawRoomBanner(first: Node, label: string) {
    const x = this.portrait ? this.scale.width / 2 : first.x + 30 * DPR;
    const y = this.portrait ? first.y + 92 * DPR : first.y - 190 * DPR;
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

  private feltTag(x: number, y: number, s: string, color: string, fill: number = PALE.cream) {
    const c = this.add.container(x, y);
    const t = text(this, 0, 0, s, 13, color);
    const bw = t.width + 22 * DPR, bh = 26 * DPR;
    const g = this.add.graphics();
    g.fillStyle(0x0a0f2a, 0.14); g.fillRoundedRect(-bw / 2 + 2 * DPR, -bh / 2 + 3 * DPR, bw, bh, 12 * DPR);
    g.fillStyle(fill, 1); g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12 * DPR);
    g.lineStyle(1.5 * DPR, 0xe3c9a2, 1); g.strokeRoundedRect(-bw / 2 + 3 * DPR, -bh / 2 + 3 * DPR, bw - 6 * DPR, bh - 6 * DPR, 9 * DPR);
    c.add([g, t]);
    return c;
  }

  // ------------------------------------------------------------ Zeemo run (follows the winding road)
  private runTo(z: Phaser.GameObjects.Sprite, from: number, to: number, onDone?: () => void) {
    this.running = true;
    const cam = this.cameras.main;
    cam.startFollow(z, true, 0.08, 0.08);
    const speed = 150 * DPR; // slow, readable run
    const pts = to >= from ? this.road.slice(this.nodeIdx[from - 1], this.nodeIdx[to - 1] + 1) : this.road.slice(this.nodeIdx[to - 1], this.nodeIdx[from - 1] + 1).reverse();
    this.zAt = to;
    const K = 1.05 * DPR / ART_SCALE;
    z.setPosition(pts[0].x, pts[0].y);
    let idx = 0, carry = 0, clock = 0;
    const trail = this.time.addEvent({ delay: 90, loop: true, callback: () => {
      const s = this.add.star(z.x - Math.sign(z.scaleX) * 18 * DPR, z.y - 14 * DPR, 4, 2 * DPR, 6 * DPR, PALE.butter).setDepth(5);
      this.tweens.add({ targets: s, alpha: 0, scale: 0.3, y: s.y - 12 * DPR, duration: 600, onComplete: () => s.destroy() });
    } });
    // portrait: 3/4 felt run (A-012) — back view going up the road, front view coming down; shrinks with distance
    const p34 = this.portrait && this.textures.exists('zrun34');
    const goingUp = to >= from;
    let faceR = true;
    if (p34) z.setTexture('zrun34', goingUp ? 0 : 4).setOrigin(0.5, 0.94);
    const onUpdate = (_: number, dtMs: number) => {
      if (idx >= pts.length - 1) return;
      carry += speed * dtMs / 1000;
      let dx = 0;
      while (idx < pts.length - 1) {
        const a = pts[idx], b = pts[idx + 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        if (carry < d) { const k = carry / d; z.x = a.x + (b.x - a.x) * k; z.y = a.y + (b.y - a.y) * k; dx = (b.x - a.x) / d; break; }
        carry -= d; idx++;
      }
      clock += dtMs;
      if (p34) {
        if (dx > 0.25) faceR = true; else if (dx < -0.25) faceR = false;
        const f = this.depthF(z.y), sc = (74 * DPR / 200) * (0.6 + 0.4 * f) / 0.95 * 0.95;
        z.setFrame((goingUp ? 0 : 4) + (Math.floor(clock / 95) % 4));
        // back frames face right, front frames face left
        z.setFlipX(goingUp ? !faceR : faceR).setScale(sc);
        z.y -= Math.abs(Math.sin(clock / 95 * Math.PI / 2)) * 3 * DPR * f;
      } else {
        const fk = this.felt ? K * 220 / 263 : K;
        if (Math.abs(dx) > 0.05) z.setScale((dx >= 0 ? 1 : -1) * fk, fk);
        if (this.felt) z.setTexture(FELT.run.key, Math.floor(clock / 55) % 8).setOrigin(0.5, FELT.run.oy);
        else z.setFrame('z_n_run_' + (Math.floor(clock / 55) % RUN_FRAMES));
      }
      if (idx >= pts.length - 1) {
        this.events.off('update', onUpdate);
        trail.remove();
        const end = pts[pts.length - 1];
        sfx('jump');
        if (this.felt) z.setFlipX(false).setTexture(FELT.poses.key, 1).setOrigin(0.5, FELT.poses.oy).setScale(Math.sign(z.scaleX || 1) * K * 220 / 264, K * 220 / 264);
        else { if (p34) z.setFlipX(false).setTexture('art', 'z_n_jump_0').setScale(K); z.setFrame('z_n_jump_0'); }
        this.tweens.addCounter({ from: 0, to: 1, duration: 420, ease: 'Sine.inOut', onUpdate: (tw) => {
          const q = tw.getValue() ?? 0; z.x = end.x; z.y = end.y - this.R * 0.35 * q - Math.sin(Math.PI * q) * 30 * DPR;
        }, onComplete: () => {
          z.setScale(K); if (!this.felt) z.setTexture('art', 'z_idle_0'); this.running = false; cam.stopFollow();
          if (onDone) onDone(); else this.celebrate(this.nodes[to - 1]);
        } });
      }
    };
    this.events.on('update', onUpdate);
  }

  private felt = false;
  /** Sitting / panting Zeemo (felt sheet when loaded, else the code-drawn placeholder). */
  private idleFrame(z: Phaser.GameObjects.Sprite, t: number) {
    const K = 1.05 * DPR / ART_SCALE;
    if (this.felt) { z.setTexture(FELT.idle.key, IDLE_SEQ[Math.floor(t * 5) % IDLE_SEQ.length]).setOrigin(0.5, FELT.idle.oy); z.setScale(K * 160 / 264); }
    else z.setFrame('z_idle_' + (Math.floor(t * 9 / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES));
  }

  private celebrate(nd: Node) {
    sfx('big');
    if (nd.cont) { nd.cont.setScale(0.75); this.tweens.add({ targets: nd.cont, scale: 1, duration: 520, ease: 'Back.out' }); }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = this.add.star(nd.x, nd.y, 4, 4 * DPR, 10 * DPR, PALE.butter).setDepth(7).setStrokeStyle(2 * DPR, 0xfffaf0);
      this.tweens.add({ targets: s, x: nd.x + Math.cos(a) * 70 * DPR, y: nd.y + Math.sin(a) * 70 * DPR, alpha: 0, angle: 140, duration: 700, ease: 'Cubic.out', onComplete: () => s.destroy() });
    }
  }

  // ------------------------------------------------------------ motion + depth
  private clouds(w: number, h: number) {
    const mk = (key: string, col: number) => {
      if (this.textures.exists(key)) return;
      const g = this.make.graphics({}, false), s = DPR;
      g.fillStyle(0x0a0f2a, 0.08); [[30, 34, 20], [56, 26, 26], [84, 34, 20]].forEach(([x, y, r]) => g.fillCircle(x * s + 2 * s, y * s + 4 * s, r * s));
      g.fillStyle(col, 1); [[30, 34, 20], [56, 26, 26], [84, 34, 20], [56, 40, 18]].forEach(([x, y, r]) => g.fillCircle(x * s, y * s, r * s));
      g.fillStyle(0xfffaf0, 0.9); for (let i = 0; i < 16; i++) { const a = Math.PI * (1 + i / 15); g.fillCircle(56 * s + Math.cos(a) * 20 * s, 30 * s + Math.sin(a) * 16 * s, 1.2 * s); }
      g.generateTexture(key, 112 * s, 64 * s); g.destroy();
    };
    mk('felt_cloud_a', 0xfff6d6); mk('felt_cloud_b', 0xffffff);
    const W = w + 140 * DPR;
    for (let i = 0; i < 4; i++) {
      const c = this.add.image(Phaser.Math.Between(0, w), h * (0.1 + 0.12 * (i % 3)) + (this.portrait ? 90 * DPR : 50 * DPR), i % 2 ? 'felt_cloud_a' : 'felt_cloud_b').setScrollFactor(0).setDepth(-8).setAlpha(0.92).setScale(0.7 + (i % 3) * 0.25);
      const speed = W / (28000 + i * 7000);
      this.events.on('update', (_: number, dt: number) => { c.x += speed * dt; if (c.x > W) c.x = -140 * DPR; });
    }
  }

  private butterflies(worldW: number, worldH: number) {
    const cols = [PALE.peach, PALE.lilac, PALE.butter];
    const count = this.portrait ? 6 : 8;
    for (let i = 0; i < count; i++) {
      const b = this.add.container(0, 0).setDepth(9);
      const col = cols[i % 3];
      const wl = this.add.ellipse(-5 * DPR, 0, 11 * DPR, 14 * DPR, col).setStrokeStyle(1.5 * DPR, 0xfffaf0);
      const wr = this.add.ellipse(5 * DPR, 0, 11 * DPR, 14 * DPR, col).setStrokeStyle(1.5 * DPR, 0xfffaf0);
      const body = this.add.ellipse(0, 0, 3 * DPR, 12 * DPR, 0x1e2a5a);
      b.add([wl, wr, body]);
      this.tweens.add({ targets: [wl, wr], scaleX: 0.25, duration: 140 + i * 15, yoyo: true, repeat: -1 });
      const cx = this.portrait ? worldW * (0.25 + 0.5 * (i % 2)) : worldW * ((i + 0.5) / count);
      const cy = this.portrait ? worldH * ((i + 0.5) / count) : worldH * (0.28 + 0.14 * (i % 2));
      let t = i * 1.7;
      this.events.on('update', (_: number, dt: number) => { t += dt / 1000; b.x = cx + Math.sin(t * 0.45) * 110 * DPR + Math.sin(t * 1.7) * 14 * DPR; b.y = cy + Math.sin(t * 0.8) * 46 * DPR + Math.cos(t * 2.3) * 8 * DPR; b.rotation = Math.cos(t * 0.45) * 0.4; });
    }
  }

  private seeds(w: number, h: number) {
    if (!this.textures.exists('felt_seed')) {
      const g = this.make.graphics({}, false); g.fillStyle(0xffffff, 1); g.fillCircle(4 * DPR, 4 * DPR, 2.2 * DPR);
      g.lineStyle(1 * DPR, 0xffffff, 0.8); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.lineBetween(4 * DPR, 4 * DPR, 4 * DPR + Math.cos(a) * 4 * DPR, 4 * DPR + Math.sin(a) * 4 * DPR); }
      g.generateTexture('felt_seed', 8 * DPR, 8 * DPR); g.destroy();
    }
    for (let i = 0; i < 9; i++) {
      const s = this.add.image(Phaser.Math.Between(0, w), Phaser.Math.Between(h * 0.2, h * 0.95), 'felt_seed').setScrollFactor(0).setDepth(9).setAlpha(0.85);
      const vx = Phaser.Math.FloatBetween(0.02, 0.05) * DPR, vy = -Phaser.Math.FloatBetween(0.005, 0.02) * DPR;
      let t = i;
      this.events.on('update', (_: number, dt: number) => {
        t += dt / 1000; s.x += vx * dt; s.y += vy * dt + Math.sin(t * 1.3) * 0.15 * DPR;
        if (s.x > w + 10 * DPR || s.y < -10 * DPR) { s.x = -10 * DPR; s.y = Phaser.Math.Between(h * 0.3, h * 0.95); }
      });
    }
  }

  private drawFront(w: number, h: number, worldW: number, worldH: number) {
    const F = 1.35;
    const g = this.add.graphics().setScrollFactor(F).setDepth(8);
    const bush = (x: number, y: number, r: number, col: number, dk: number) => {
      g.fillStyle(0x0a0f2a, 0.12); g.fillEllipse(x + 3 * DPR, y + r * 0.55, r * 2.8, r * 0.7);
      g.fillStyle(dk, 1); [[-0.9, 0.1, 0.75], [0.9, 0.12, 0.72], [0, -0.25, 0.95]].forEach(([dx, dy, s]) => g.fillCircle(x + dx * r, y + dy * r + 3 * DPR, r * s));
      g.fillStyle(col, 1); [[-0.9, 0.1, 0.7], [0.9, 0.12, 0.67], [0, -0.25, 0.9]].forEach(([dx, dy, s]) => g.fillCircle(x + dx * r, y + dy * r, r * s));
      g.fillStyle(PALE.stitch, 0.85);
      for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + i / 13 * 0.9); g.fillCircle(x + Math.cos(a) * r * 0.78, y - 0.25 * r + Math.sin(a) * r * 0.78, 1.3 * DPR); }
    };
    const flower = (x: number, y: number, col: number, i: number) => {
      const f = this.add.container(x, y).setScrollFactor(F).setDepth(8);
      const fg = this.add.graphics();
      fg.lineStyle(3 * DPR, PALE.mintDk, 1); fg.lineBetween(0, 0, 0, -26 * DPR);
      fg.fillStyle(col, 1); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; fg.fillCircle(Math.cos(a) * 7 * DPR, -26 * DPR + Math.sin(a) * 7 * DPR, 6 * DPR); }
      fg.fillStyle(PALE.butter, 1); fg.fillCircle(0, -26 * DPR, 5 * DPR);
      f.add(fg);
      this.tweens.add({ targets: f, angle: { from: -7, to: 7 }, duration: 1600 + (i % 4) * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    };
    const span = (this.portrait ? worldH : worldW) * F;
    const cols = [[PALE.mint, PALE.mintDk], [PALE.peach, PALE.peachDk], [PALE.lilac, PALE.lilacDk]];
    let i = 0;
    for (let p = -80 * DPR; p < span; p += 150 * DPR, i++) {
      const [c, d] = cols[i % 3], r = (26 + (i * 37) % 14) * DPR;
      if (this.portrait) {
        bush(i % 2 ? w + 26 * DPR : -26 * DPR, p, r, c, d);
        if (i % 3 === 1) flower(i % 2 ? w - 14 * DPR : 14 * DPR, p + 80 * DPR, i % 2 ? PALE.peach : 0xffffff, i);
      } else {
        bush(p, h + 6 * DPR, r, c, d);
        if (i % 2) flower(p + 72 * DPR, h - 6 * DPR, i % 4 === 1 ? PALE.peach : 0xffffff, i);
      }
    }
  }

  // ------------------------------------------------------------ header
  private header(w: number, h: number) {
    const fix = <T extends Phaser.GameObjects.GameObject & { setScrollFactor: (n: number) => T; setDepth: (n: number) => T }>(o: T) => o.setScrollFactor(0).setDepth(20);
    const nick = Save.data.nickname || 'Guest';
    const dot = fix(this.add.circle(18 * DPR, 30 * DPR, 7 * DPR, Phaser.Display.Color.HexStringToColor(AVATARS[Save.data.avatar]?.color || '#D7262E').color).setStrokeStyle(2 * DPR, C.paper));
    fix(text(this, dot.x + 14 * DPR, 30 * DPR, 'Hi, ' + nick + '!', 16, '#1E2A5A').setOrigin(0, 0.5));
    const title = text(this, w / 2, (this.portrait ? 74 : 30) * DPR, "Zeemo's Journey", 26, '#FFF3DC');
    title.setStroke('#1E2A5A', 7 * DPR); fix(title);
    this.gearButton(w - 38 * DPR, 34 * DPR);
    if (this.textures.exists('st_first')) this.stickerButton(w - 92 * DPR, 34 * DPR);
    // Daily Zoomies + Endless Run (#42), open after level 3
    if (Save.data.unlocked >= 4) {
      const st = liveStreak(), bw = 134, gap = 10 * DPR;
      const y = this.portrait ? 122 * DPR : 70 * DPR;
      const xs = this.portrait ? [w / 2 - (bw * DPR + gap) / 2, w / 2 + (bw * DPR + gap) / 2] : [16 * DPR + bw * DPR / 2, 16 * DPR + bw * DPR * 1.5 + gap];
      const b1 = button(this, xs[0], y, bw, 34, 'Daily Zoomies' + (st ? ' · ' + st : ''), () => { sfx('tap'); this.scene.start('Game', { level: 1, mode: 'daily', seed: dayKey() }); });
      const b2 = button(this, xs[1], y, bw, 34, 'Endless Run', () => { sfx('tap'); this.scene.start('Game', { level: 1, mode: 'endless', seed: dayKey() }); }, 0xb9e2c8);
      [b1, b2].forEach((b) => { b.setScrollFactor(0).setDepth(20); b.list.forEach((o: any) => o.setScrollFactor?.(0)); });
    }
    const hint = fix(text(this, w / 2, h - 16 * DPR, 'Swipe to explore', 12, '#21473a'));
    this.tweens.add({ targets: hint, alpha: 0, delay: 3500, duration: 800 });
  }

  // ------------------------------------------------------------ scrolling
  private setupScroll() {
    let last = 0, lastT = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.dragging = true; this.dragDist = 0; this.vel = 0; last = this.portrait ? p.y : p.x; lastT = p.time; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragging || !p.isDown || this.running) return;
      const cur = this.portrait ? p.y : p.x, d = cur - last, dt = Math.max(1, p.time - lastT) / 1000;
      this.dragDist += Math.abs(d);
      const cam = this.cameras.main;
      if (this.portrait) cam.scrollY -= d; else cam.scrollX -= d;
      this.vel = -d / dt; last = cur; lastT = p.time;
    });
    this.input.on('pointerup', () => { this.dragging = false; if (this.dragDist < 18 * DPR) this.vel = 0; });
    this.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) => { const cam = this.cameras.main; if (this.portrait) cam.scrollY += dy; else cam.scrollX += dy + dx; });
  }

  /** Zeemo runs to cookie n (if he isn't there yet), then the level starts. */
  private goPlay(n: number) {
    if (this.zAt === n || !this.zee) { this.play(n); return; }
    sfx('tap');
    this.runTo(this.zee, this.zAt, n, () => this.time.delayedCall(150, () => this.play(n)));
  }

  private replayCard(n: number) {
    sfx('tap');
    const { width: w, height: h } = this.scale;
    const dim = this.add.rectangle(0, 0, w, h, 0x141a3a, 0.5).setOrigin(0).setInteractive();
    const cw = Math.min(300 * DPR, w - 40 * DPR), ch = Math.min(286 * DPR, h - 24 * DPR);
    const g = this.add.graphics();
    g.fillStyle(0x0a0f2a, 0.28); g.fillRoundedRect(-cw / 2 + 3 * DPR, -ch / 2 + 6 * DPR, cw, ch, 22 * DPR);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(-cw / 2 - 5 * DPR, -ch / 2 - 5 * DPR, cw + 10 * DPR, ch + 10 * DPR, 26 * DPR);
    g.fillStyle(PALE.cream, 1); g.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 22 * DPR);
    g.lineStyle(1.5 * DPR, 0xe3c9a2, 1); g.strokeRoundedRect(-cw / 2 + 8 * DPR, -ch / 2 + 8 * DPR, cw - 16 * DPR, ch - 16 * DPR, 16 * DPR);
    const items: Phaser.GameObjects.GameObject[] = [g, text(this, 0, -ch / 2 + 34 * DPR, 'Level ' + n, 26)];
    const got = Math.max(1, Save.data.levelStars[n] || 1);
    for (let i = 0; i < 3; i++) items.push(this.add.image((i - 1) * 40 * DPR, -44 * DPR, 'art', 'paw_white').setScale(1.0 * DPR / ART_SCALE).setTint(i < got ? 0xd7262e : 0xd8cfc4));
    const bone = Save.data.bones?.[n], hs = Save.data.hardStars?.[n] || 0;
    items.push(text(this, 0, 20 * DPR, (bone ? 'Golden bone found!' : 'Golden bone: still hidden') + (hs ? '   ·   Zero Chill Mode ' + hs + '/3' : ''), 12, bone ? '#b8860b' : '#8a7a6a'));
    items.push(text(this, 0, -6 * DPR, 'Best score ' + (Save.data.levelBest[n] || 0) + (Save.data.levelTime?.[n] ? '   ·   Best time ' + fmtTime(Save.data.levelTime[n]) : ''), 14, '#5a3a2a'));
    const bw = (cw / DPR - 56) / 2, by = ch / 2 - 40 * DPR;
    const cx = w / 2, cy = h / 2;
    let btns: Phaser.GameObjects.Container[] = [];
    const close = () => { this.card?.destroy(); dim.destroy(); btns.forEach((b) => b.destroy()); this.card = undefined; };
    btns = [
      button(this, cx - cw / 4 + 4 * DPR, cy + by, bw, 46, 'Play again', () => { close(); this.goPlay(n); }),
      button(this, cx + cw / 4 - 4 * DPR, cy + by, bw, 46, 'Close', close, 0xffffff),
      button(this, cx, cy + by - 54 * DPR, cw / DPR - 48, 40, 'Zero Chill Mode', () => { close(); sfx('tap'); this.scene.start('Game', { level: n, mode: 'hard' }); }, 0xf7b9a0),
    ];
    btns.forEach((b) => { b.setScrollFactor(0).setDepth(42).setAlpha(0); b.list.forEach((o: any) => o.setScrollFactor?.(0)); this.tweens.add({ targets: b, alpha: 1, duration: 220, delay: 80 }); });
    dim.setScrollFactor(0).setDepth(40);
    dim.on('pointerup', () => { if (this.time.now - opened > 250) close(); });
    const opened = this.time.now;
    this.card = this.add.container(cx, cy, items).setScrollFactor(0).setDepth(41).setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: this.card, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
  }

  private play(n: number) {
    sfx('tap');
    this.scene.start('Game', { level: n });
  }

  // ------------------------------------------------------------ sticker book (#42)
  private stickerButton(x: number, y: number) {
    const r = 22 * DPR, g = this.add.graphics({ x, y }).setScrollFactor(0).setDepth(20);
    g.fillStyle(0x0a0f2a, 0.25); g.fillCircle(2 * DPR, 4 * DPR, r);
    g.fillStyle(C.paper, 1); g.fillCircle(0, 0, r);
    const n = stickerCount(), shown = STICKERS.find(s => Save.data.stickers?.[s.id]) ?? STICKERS[0];
    const im = this.add.image(x, y, 'st_' + shown.id).setDisplaySize(r * 1.6, r * 1.6).setScrollFactor(0).setDepth(20);
    if (!n) im.setAlpha(0.6);
    const bx = x + r * 0.7, by = y + r * 0.7;
    this.add.circle(bx, by, 10 * DPR, C.red).setStrokeStyle(2 * DPR, C.paper).setScrollFactor(0).setDepth(20);
    text(this, bx, by, String(n), 11, '#FFFFFF').setScrollFactor(0).setDepth(20);
    const z = this.add.zone(x, y, r * 2.4, r * 2.4).setScrollFactor(0).setDepth(21).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => { if (this.dragDist < 12 * DPR) { sfx('tap'); this.scene.pause(); this.scene.launch('Stickers'); } });
  }

  // ------------------------------------------------------------ settings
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
