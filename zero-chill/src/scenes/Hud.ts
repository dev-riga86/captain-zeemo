import Phaser from 'phaser';
import { autoCleanUpdates } from './cleanup';
import { DPR, computeLayout } from '../layout';
import { TUNE } from '../core/tune';
import { Save, fmtTime } from '../core/save';
import { ART_SCALE, PANT_FRAMES } from '../art/atlas';
import { FELT, IDLE_SEQ, hasFelt } from '../art/felt';
import { button, text, outlined, C } from '../ui';
import { voice, chimeStep, tick as sfxTick } from '../audio/sfx';
import type { GameScene } from './Game';
import type { StickerDef } from '../core/stickers';

const QUIPS = ['Strategic. Retreat.', 'That was a test.', 'All part of the plan.', 'I meant to do that.', 'The floor started it.', 'Tactical nap. Brb.'];
const WIN_QUIPS = ['Another day. Another victory.', 'House secured. Treats, please.', 'Captain on duty. Always.'];

export class HudScene extends Phaser.Scene {
  private game0!: GameScene;
  private g!: Phaser.GameObjects.Graphics;
  private paws: Phaser.GameObjects.Image[] = [];
  private score!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private capeTag!: Phaser.GameObjects.Text;
  private capeIcon!: Phaser.GameObjects.Image;
  private fpsText!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];
  private banner?: Phaser.GameObjects.Container; private bannerT = 0;
  private overlay?: Phaser.GameObjects.Container;
  private fps = 60;
  private bannerData?: { title: string; sub: string };
  constructor() { super('Hud'); }
  init(data: { banner?: { title: string; sub: string } }) { this.bannerData = data.banner; }

  create() {
    autoCleanUpdates(this);
    this.game0 = this.scene.get('Game') as GameScene;
    this.g = this.add.graphics();
    this.paws = [0, 1, 2].map(() => this.add.image(0, 0, 'art', 'paw_red').setScale(DPR / ART_SCALE));
    this.score = outlined(this, 0, 0, '0', 22, '#ffffff');
    this.capeTag = outlined(this, 0, 0, '', 13, '#ffffff').setVisible(false);
    this.clock = outlined(this, 0, 0, '0:00.0', 15, '#ffffff').setOrigin(0, 0.5);
    this.capeIcon = this.add.image(0, 0, 'art', 'cape').setScale(0.8 * DPR / ART_SCALE).setVisible(false).setDepth(2);
    this.fpsText = text(this, 0, 0, '', 11, '#1E2A5A').setOrigin(1, 0.5).setVisible(/[?&]fps/.test(location.search));
    this.labels = ['', '', 'JUMP', 'WOOF', 'SLIDE'].map((s, i) => text(this, 0, 0, s, 16, i === 3 ? '#2a7de1' : i === 4 ? '#3f9b4a' : '#1E2A5A'));
    const pause = button(this, 0, 0, 44, 38, 'II', () => this.game0.togglePause(), C.paper);
    pause.setName('pause');
    this.layout();
    if (this.bannerData) this.showBanner(this.bannerData.title, this.bannerData.sub);
    this.game0.events.on('pause-changed', (p: boolean) => (p ? this.showOverlay('paused') : this.hideOverlay()), this);
    this.game0.events.on('ended', (k: 'clear' | 'over') => this.showOverlay(k), this);
    this.game0.events.on('finale', (d: { paws: number; score: number }) => this.finale(d), this);
    this.events.once('shutdown', () => { this.game0.events.off('pause-changed', undefined, this); this.game0.events.off('ended', undefined, this); this.game0.events.off('finale', undefined, this); });
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private layout() {
    const l = computeLayout(this.scale.width, this.scale.height);
    const y = l.sy + 30 * DPR, x = l.sx + 14 * DPR;
    this.paws.forEach((p, i) => p.setPosition(x + 16 * DPR + i * 34 * DPR, y));
    this.score.setPosition(l.sx + l.sw / 2, y);
    this.clock.setPosition(l.sx + l.sw / 2 + 74 * DPR, y);
    this.capeTag.setPosition(x + 160 * DPR, y);
    this.capeIcon.setPosition(x + 150 * DPR, y);
    const pause = this.children.getByName('pause') as Phaser.GameObjects.Container;
    pause?.setPosition(l.sx + l.sw - 34 * DPR, y);
    this.fpsText.setPosition(l.sx + l.sw - 66 * DPR, y + 26 * DPR);
  }

  private showBanner(title: string, sub: string) {
    const { width: w, height: h } = this.scale;
    const bw = Math.min(w - 30 * DPR, 440 * DPR), bh = (sub ? 76 : 52) * DPR;
    const g = this.add.graphics();
    g.fillStyle(0x0a0f2a, 0.25); g.fillRoundedRect(-bw / 2 + 2 * DPR, 4 * DPR, bw, bh, 14 * DPR);
    g.fillStyle(C.paper, 1); g.fillRoundedRect(-bw / 2 - 4 * DPR, -4 * DPR, bw + 8 * DPR, bh + 8 * DPR, 18 * DPR);
    g.fillStyle(C.yellow, 1); g.fillRoundedRect(-bw / 2, 0, bw, bh, 14 * DPR);
    const items: Phaser.GameObjects.GameObject[] = [g, text(this, 0, 26 * DPR, title, 20)];
    if (sub) items.push(text(this, 0, 55 * DPR, sub, 15, '#d7262e'));
    this.banner = this.add.container(w / 2, h * 0.2, items);
    this.bannerT = 2.6;
  }

  // ------------------------------------------------------------ Zero Chill Finale (screen space)
  private confetti(x: number, y: number, n: number, spread = 1) {
    const cols = [0xb9e2c8, 0xf7b9a0, 0xffe08a, 0xc8b6e6, 0xa9d4f5, 0xd7262e];
    for (let i = 0; i < n; i++) {
      const paw = i % 3 === 0;
      const o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject & { setAlpha: (a: number) => unknown } = paw
        ? this.add.image(x, y, 'art', 'paw_white').setScale(0.5 * DPR / ART_SCALE).setTint(cols[i % cols.length])
        : this.add.rectangle(x, y, 7 * DPR, 11 * DPR, cols[i % cols.length]).setAngle(Math.random() * 180);
      (o as any).setDepth?.(30);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6 * spread, v = (180 + Math.random() * 260) * DPR;
      const vx = Math.cos(a) * v, vy = Math.sin(a) * v;
      let t = 0; const life = 1.1 + Math.random() * 0.6;
      const step = (_: number, d: number) => {
        const dt = d / 1000; t += dt;
        o.x += vx * dt * (1 - t / life * 0.6); o.y += (vy + 520 * DPR * t) * dt; o.rotation += dt * 6;
        o.setAlpha(Math.max(0, 1 - Math.max(0, t - life * 0.6) / (life * 0.4)));
        if (t >= life) { this.events.off('update', step); o.destroy(); }
      };
      this.events.on('update', step);
    }
  }

  private finale(d: { paws: number; score: number }) {
    const { width: w, height: h } = this.scale;
    if (this.banner) { this.banner.destroy(); this.banner = undefined; }
    // Zoomies Bonus: each paw left pops off the HUD into paw confetti, with a rising chime and +100
    for (let i = 0; i < d.paws; i++) {
      this.time.delayedCall(350 + i * 300, () => {
        const src = this.paws[i]; if (!src) return;
        const ghost = this.add.image(src.x, src.y, 'art', 'paw_red').setScale(src.scale).setDepth(31);
        const tx = w * (0.38 + i * 0.12), ty = h * 0.42;
        this.tweens.add({ targets: ghost, x: tx, y: ty, scale: src.scale * 2.2, duration: 260, ease: 'Back.out', onComplete: () => {
          chimeStep(i, 'pop'); this.confetti(tx, ty, 14, 0.9);
          const plus = outlined(this, tx, ty - 30 * DPR, '+100', 20, '#FFE08A').setDepth(32);
          this.tweens.add({ targets: plus, y: plus.y - 40 * DPR, alpha: 0, duration: 800, onComplete: () => plus.destroy() });
          ghost.destroy();
        } });
      });
    }
    // ZERO CHILL! felt banner bounces in with Zeemo's voice
    const tBanner = 450 + d.paws * 300 + 250;
    this.time.delayedCall(tBanner, () => {
      const bw = Math.min(w * 0.8, 420 * DPR), bh = 74 * DPR;
      const g = this.add.graphics();
      // ribbon tails
      g.fillStyle(0xa81d24, 1);
      g.fillTriangle(-bw / 2 - 34 * DPR, -bh * 0.1, -bw / 2 + 6 * DPR, -bh * 0.1, -bw / 2 - 14 * DPR, bh * 0.25);
      g.fillTriangle(-bw / 2 - 34 * DPR, bh * 0.6, -bw / 2 + 6 * DPR, bh * 0.6, -bw / 2 - 14 * DPR, bh * 0.25);
      g.fillTriangle(bw / 2 + 34 * DPR, -bh * 0.1, bw / 2 - 6 * DPR, -bh * 0.1, bw / 2 + 14 * DPR, bh * 0.25);
      g.fillTriangle(bw / 2 + 34 * DPR, bh * 0.6, bw / 2 - 6 * DPR, bh * 0.6, bw / 2 + 14 * DPR, bh * 0.25);
      g.fillStyle(0x0a0f2a, 0.25); g.fillRoundedRect(-bw / 2 + 3 * DPR, -bh / 2 + 6 * DPR, bw, bh, 18 * DPR);
      g.fillStyle(C.paper, 1); g.fillRoundedRect(-bw / 2 - 5 * DPR, -bh / 2 - 5 * DPR, bw + 10 * DPR, bh + 10 * DPR, 22 * DPR);
      g.fillStyle(C.red, 1); g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 18 * DPR);
      g.lineStyle(2 * DPR, 0xfff3df, 0.9);
      for (let x = -bw / 2 + 14 * DPR; x < bw / 2 - 14 * DPR; x += 14 * DPR) { g.lineBetween(x, -bh / 2 + 7 * DPR, x + 7 * DPR, -bh / 2 + 7 * DPR); g.lineBetween(x, bh / 2 - 7 * DPR, x + 7 * DPR, bh / 2 - 7 * DPR); }
      const t = outlined(this, 0, 2 * DPR, 'ZERO CHILL!', 40, '#FFF3DC');
      const ban = this.add.container(w / 2, h * 0.3, [g, t]).setDepth(33).setScale(0.2).setAngle(-8);
      this.tweens.add({ targets: ban, scale: 1, angle: -3, duration: 520, ease: 'Back.out' });
      this.tweens.add({ targets: ban, y: ban.y - 6 * DPR, duration: 600, yoyo: true, repeat: 2, ease: 'Sine.inOut', delay: 520 });
      voice('zerochill', 6); chimeStep(4, 'pop');
      this.confetti(w * 0.25, h * 0.35, 18, 0.8); this.confetti(w * 0.75, h * 0.35, 18, 0.8);
      this.time.delayedCall(1700, () => { this.tweens.add({ targets: ban, alpha: 0, scale: 0.8, duration: 250, onComplete: () => ban.destroy() }); this.game0.events.emit('ended', 'clear', d.score); });
    });
  }

  private hideOverlay() { this.overlay?.destroy(); this.overlay = undefined; }
  /** "NEW STICKER!" pop over the results card, one per sticker; it then flies off toward the sticker book. */
  private stickerToast(list: StickerDef[]) {
    const s = list.shift(); if (!s || !this.textures.exists('st_' + s.id)) return;
    // beside the results card (right of it) so LEVEL CLEAR, the paws and Zeemo stay visible
    const { width: w, height: h } = this.scale, pw = Math.min(380 * DPR, w - 40 * DPR), side = (w - pw) / 2;
    const k = Phaser.Math.Clamp((side - 16 * DPR) / (170 * DPR), 0.55, 1);
    const x = side > 120 * DPR ? w - side / 2 : w / 2, y = side > 120 * DPR ? h * 0.5 : h * 0.2;
    const glow = this.add.circle(0, 0, 62 * DPR * k, 0xfff3b0, 1);
    const im = this.add.image(0, 0, 'st_' + s.id).setDisplaySize(100 * DPR * k, 100 * DPR * k);
    const t1 = outlined(this, 0, -78 * DPR * k, 'NEW STICKER!', 17 * k, '#FFE08A');
    const t2 = outlined(this, 0, 74 * DPR * k, s.title, 14 * k, '#FFF3DC');
    const c = this.add.container(x, y, [glow, im, t1, t2]).setDepth(80).setScale(0.2).setAlpha(0);
    chimeStep(2, 'stamp'); this.confetti(x, y, 14, 0.8);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 380, ease: 'Back.out' });
    this.tweens.add({ targets: glow, scale: 1.12, duration: 500, yoyo: true, repeat: 3, ease: 'Sine.inOut' });
    this.time.delayedCall(2300, () => this.tweens.add({ targets: c, scale: 0.15, alpha: 0, x: w - 60 * DPR, y: 40 * DPR, duration: 420, ease: 'Cubic.in', onComplete: () => { c.destroy(); this.stickerToast(list); } }));
  }

  private showOverlay(kind: 'paused' | 'clear' | 'over') {
    this.hideOverlay();
    const { width: w, height: h } = this.scale, G = this.game0;
    const dim = this.add.rectangle(0, 0, w, h, 0x141a3a, 0.55).setOrigin(0).setInteractive();
    const pw = Math.min(380 * DPR, w - 40 * DPR), ph = Math.min(300 * DPR, h - 30 * DPR), px = w / 2, py = h / 2;
    const card = this.add.graphics();
    card.fillStyle(0x0a0f2a, 0.3); card.fillRoundedRect(px - pw / 2 + 3 * DPR, py - ph / 2 + 6 * DPR, pw, ph, 20 * DPR);
    card.fillStyle(C.paper, 1); card.fillRoundedRect(px - pw / 2 - 5 * DPR, py - ph / 2 - 5 * DPR, pw + 10 * DPR, ph + 10 * DPR, 24 * DPR);
    card.fillStyle(0xfff3df, 1); card.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 20 * DPR);
    const items: Phaser.GameObjects.GameObject[] = [dim, card];
    if (kind !== 'paused' && G.newStickers.length) { const list = G.newStickers.slice(); G.newStickers = []; this.time.delayedCall(kind === 'clear' ? 2400 : 900, () => this.stickerToast(list)); }
    const top = py - ph / 2, bw = (pw / DPR - 60) / 2, by = py + ph / 2 - 40 * DPR;
    const z = this.add.sprite(px, top + 178 * DPR * (ph / (300 * DPR)), 'art', 'z_idle_0').setScale(1.6 * DPR / ART_SCALE);
    const felt = hasFelt(this);
    let t = 0; const tick = (_: number, d: number) => { t += d / 1000; if (!z.active) return;
      if (felt) z.setFrame(IDLE_SEQ[Math.floor(t * 5) % IDLE_SEQ.length]);
      else z.setFrame('z_idle_' + (Math.floor((t * 9) / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES)); };
    this.events.on('update', tick); z.once('destroy', () => this.events.off('update', tick));
    const toJourney = () => { this.scene.stop('Game'); this.scene.start('Journey'); };
    if (kind === 'paused') {
      items.push(text(this, px, top + 46 * DPR, 'Paused', 30), z);
      items.push(button(this, px - pw / 2 + 20 * DPR + (bw * DPR) / 2, by, bw, 48, 'Resume', () => G.togglePause()));
      items.push(button(this, px + pw / 2 - 20 * DPR - (bw * DPR) / 2, by, bw, 48, 'Journey', toJourney, C.paper));
    } else {
      const win = kind === 'clear', n = G.sim.L.n, L = G.sim.L, mode = L.mode, D = Save.data;
      const modeBest = mode === 'story' ? D.levelBest[n] || 0 : mode === 'hard' ? D.hardBest?.[n] || 0 : mode === 'daily' ? D.dailyBest?.[L.seed] || 0 : D.best;
      const head = mode === 'endless' ? (win ? 'YOU MADE IT!' : 'RUN OVER!') : mode === 'daily' ? (win ? 'DAILY DONE!' : 'SO CLOSE!') : win ? 'LEVEL CLEAR!' : 'GAME OVER';
      const quip = (win ? WIN_QUIPS : QUIPS)[Math.floor(Math.random() * (win ? WIN_QUIPS.length : QUIPS.length))];
      items.push(text(this, px, top + 40 * DPR, head, 30, win || mode === 'endless' ? '#2a7de1' : '#d7262e'));
      items.push(text(this, px, top + 78 * DPR, '"' + quip + '"', 16, '#5a3a2a'), z);
      const scoreT = text(this, px, by - 46 * DPR, 'Score 0   ·   Best ' + modeBest, 15);
      items.push(scoreT);
      const modeLine = mode === 'endless' ? 'Distance ' + G.distance + ' m   ·   Best ' + (D.endlessBest || 0) + ' m'
        : mode === 'daily' ? (win ? 'Daily streak: ' + (D.dailyStreak || 1) + (D.dailyStreak === 1 ? ' day' : ' days') + '   ·   new level tomorrow!' : 'Try again, it is the same level all day')
        : mode === 'hard' ? 'Zero Chill Mode   ·   Time ' + fmtTime(G.runTime) : '';
      if (modeLine && !win) items.push(text(this, px, by - 70 * DPR, modeLine, 13, '#5a3a2a'));
      if (win) {
        // 3 paw slots; earned paws stamp in one by one, then the score counts up
        const earned = Math.max(1, G.sim.P.paws), py0 = top + 112 * DPR * (ph / (300 * DPR));
        z.y += 16 * DPR; z.setScale(1.0 * DPR / ART_SCALE);
        for (let i = 0; i < 3; i++) {
          const x = px + (i - 1) * 46 * DPR, slot = this.add.image(x, py0, 'art', 'paw_empty').setScale(1.15 * DPR / ART_SCALE).setTint(0xb7a58f);
          items.push(slot);
          if (i < earned) this.time.delayedCall(350 + i * 380, () => {
            const p = this.add.image(x, py0, 'art', 'paw_red').setScale(3 * DPR / ART_SCALE).setAlpha(0).setDepth(40);
            this.overlay?.add(p);
            this.tweens.add({ targets: p, scale: 1.25 * DPR / ART_SCALE, alpha: 1, duration: 220, ease: 'Back.in', onComplete: () => {
              chimeStep(i, 'stamp'); this.cameras.main.shake(90, 0.004); this.confetti(x, py0, 8, 0.7);
              if (i === 2) voice('yesss', 6);
            } });
          });
        }
        const bt = Save.data.levelTime?.[n] || G.runTime, newT = mode === 'story' && (!G.prevTime || G.runTime < G.prevTime);
        const timeT = text(this, px, by - 70 * DPR, modeLine || 'Time ' + fmtTime(G.runTime) + '   ·   Best ' + fmtTime(bt) + (G.speedBonus ? '   ·   +' + G.speedBonus + ' speed' : ''), 13, '#5a3a2a');
        items.push(timeT);
        const total = G.sim.score, best = Math.max(modeBest, total), isNew = total > G.prevBest;
        const c = { v: 0 }; let lastTick = 0;
        this.tweens.add({ targets: c, v: total, delay: 450 + earned * 380, duration: 900, ease: 'Cubic.out', onUpdate: () => {
          scoreT.setText('Score ' + Math.round(c.v) + '   ·   Best ' + best);
          if (this.time.now - lastTick > 60) { lastTick = this.time.now; sfxTick(); }
        }, onComplete: () => {
          if (isNew) { const nb = outlined(this, px + pw / 2 - 46 * DPR, top + 14 * DPR, 'NEW BEST!', 14, '#FFE08A').setAngle(10).setScale(0.3); this.overlay?.add(nb); this.tweens.add({ targets: nb, scale: 1, duration: 300, ease: 'Back.out' }); }
          if (newT && G.prevTime) { const nt = outlined(this, px - pw / 2 + 58 * DPR, top + 14 * DPR, 'NEW BEST TIME!', 13, '#B9E2C8').setAngle(-10).setScale(0.3); this.overlay?.add(nt); this.tweens.add({ targets: nt, scale: 1, duration: 300, ease: 'Back.out', delay: 150 }); }
        } });
      } else scoreT.setText('Score ' + G.sim.score + '   ·   Best ' + Math.max(modeBest, G.sim.score));
      const next = win && mode === 'story';
      const again = () => { this.scene.stop(); G.scene.restart({ level: next ? n + 1 : n, mode, seed: L.seed }); };
      items.push(button(this, px - pw / 2 + 20 * DPR + (bw * DPR) / 2, by, bw, 48, next ? 'Next level' : 'Play again', again));
      items.push(button(this, px + pw / 2 - 20 * DPR - (bw * DPR) / 2, by, bw, 48, 'Journey', toJourney, C.paper));
    }
    if (felt) {
      // felt Zeemo fills his cell, so size him to the free space between the text rows
      const k = ph / (300 * DPR), hh = (kind === 'clear' ? 56 : kind === 'paused' ? 120 : 84) * DPR * k;
      z.setTexture(FELT.idle.key, 0).setOrigin(0.5, FELT.idle.oy).setScale(hh / 256).setY(top + (kind === 'paused' ? 200 : 186) * DPR * k);
    }
    this.overlay = this.add.container(0, 0, items);
  }

  update(_: number, deltaMs: number) {
    const G = this.game0; if (!G.sim) return;
    const P = G.sim.P, dt = deltaMs / 1000;
    if (deltaMs > 0) this.fps += (1000 / deltaMs - this.fps) * 0.05;
    this.fpsText.setText(Math.round(this.fps) + ' fps');
    this.paws.forEach((p, i) => p.setFrame(i < P.paws ? 'paw_red' : 'paw_empty'));
    this.score.setText(String(G.sim.score));
    if (!G.ended) this.clock.setText(G.sim.L.mode === 'endless' ? Math.max(0, Math.round((P.x - G.sim.L.spawn.x) / 48)) + ' m' : fmtTime(G.sim.L.age));

    if (this.banner) { this.bannerT -= dt; this.banner.setAlpha(Math.min(1, this.bannerT / 0.4)); if (this.bannerT <= 0) { this.banner.destroy(); this.banner = undefined; } }
    // on-screen controls
    const g = this.g; g.clear();
    { const cx = this.clock.x - 12 * DPR, cy = this.clock.y + 1 * DPR, r = 8 * DPR;
      g.fillStyle(0xfffaf0, 1); g.fillCircle(cx, cy, r); g.lineStyle(2.5 * DPR, 0x1e2a5a, 1); g.strokeCircle(cx, cy, r);
      g.fillStyle(0x1e2a5a, 1); g.fillRect(cx - 2 * DPR, cy - r - 4 * DPR, 4 * DPR, 4 * DPR);
      const a = (G.sim.L.age % 60) / 60 * Math.PI * 2 - Math.PI / 2; g.lineStyle(2 * DPR, 0xd7262e, 1); g.lineBetween(cx, cy, cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7); }
    // Hero Mode countdown ring around the cape icon (last 3 s flash)
    const hero = P.heroT > 0;
    this.capeIcon.setVisible(hero && !(P.heroT < 3 && Math.floor(P.heroT * 6) % 2 === 0));
    this.capeTag.setVisible(hero).setText(hero ? String(Math.ceil(P.heroT)) : '');
    if (hero) {
      const cx = this.capeIcon.x, cy = this.capeIcon.y, r = 22 * DPR, k = P.heroT / TUNE.heroTime;
      g.fillStyle(0xfffaf0, 0.85); g.fillCircle(cx, cy, r + 3 * DPR);
      g.lineStyle(5 * DPR, P.heroT < 3 ? 0xe3262f : 0xffc93c, 1); g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2, false); g.strokePath();
      this.capeTag.setPosition(cx + r + 14 * DPR, cy);
    }
    const show = !G.paused && !G.ended;
    const l = computeLayout(this.scale.width, this.scale.height);
    this.labels.forEach(t => t.setVisible(show));
    if (!show) return;
    l.buttons.forEach((b, i) => {
      const pressed = (G.touch as any)[b.id] || (G.input0 as any)[b.id];
      g.fillStyle(0x0a0f2a, 0.12); g.fillCircle(b.x + 1.5 * DPR, b.y + 3 * DPR, b.r);
      g.fillStyle(C.paper, pressed ? 0.8 : 0.5); g.fillCircle(b.x, b.y, b.r + 3 * DPR);
      g.fillStyle(pressed ? C.yellow : 0xffffff, pressed ? 0.85 : 0.5); g.fillCircle(b.x, b.y, b.r);
      const lab = this.labels[i];
      lab.setPosition(b.x, b.y);
      if (b.id === 'left' || b.id === 'right') {
        const d = b.id === 'left' ? -1 : 1, k = b.r * 0.38;
        g.fillStyle(C.navy, 1); g.fillTriangle(b.x + d * k, b.y, b.x - d * k * 0.7, b.y - k, b.x - d * k * 0.7, b.y + k);
      } else {
        lab.setFontSize(Math.round(b.r * (b.id === 'jump' ? 0.34 : b.id === 'slide' ? 0.32 : 0.36)) + 'px');
        if (b.id === 'bark' && P.barkCd > 0) {
          const k = P.barkCd / TUNE.barkCooldown;
          g.fillStyle(0x281e3c, 0.45); g.slice(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2, false); g.fillPath();
        }
      }
    });
  }
}
