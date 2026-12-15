import Phaser from 'phaser';
import { DPR, computeLayout } from '../layout';
import { TUNE } from '../core/tune';
import { Save } from '../core/save';
import { ART_SCALE, PANT_FRAMES } from '../art/atlas';
import { button, text, outlined, C } from '../ui';
import type { GameScene } from './Game';

const QUIPS = ['Strategic. Retreat.', 'That was a test.', 'All part of the plan.', 'I meant to do that.', 'The floor started it.', 'Tactical nap. Brb.'];
const WIN_QUIPS = ['Another day. Another victory.', 'House secured. Treats, please.', 'Captain on duty. Always.'];

export class HudScene extends Phaser.Scene {
  private game0!: GameScene;
  private g!: Phaser.GameObjects.Graphics;
  private paws: Phaser.GameObjects.Image[] = [];
  private score!: Phaser.GameObjects.Text;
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
    this.game0 = this.scene.get('Game') as GameScene;
    this.g = this.add.graphics();
    this.paws = [0, 1, 2].map(() => this.add.image(0, 0, 'art', 'paw_red').setScale(DPR / ART_SCALE));
    this.score = outlined(this, 0, 0, '0', 22, '#ffffff');
    this.capeTag = outlined(this, 0, 0, '', 13, '#ffffff').setVisible(false);
    this.capeIcon = this.add.image(0, 0, 'art', 'cape').setScale(0.8 * DPR / ART_SCALE).setVisible(false).setDepth(2);
    this.fpsText = text(this, 0, 0, '', 11, '#1E2A5A').setOrigin(1, 0.5).setVisible(/[?&]fps/.test(location.search));
    this.labels = ['', '', 'JUMP', 'WOOF'].map((s, i) => text(this, 0, 0, s, 16, i === 3 ? '#2a7de1' : '#1E2A5A'));
    const pause = button(this, 0, 0, 44, 38, 'II', () => this.game0.togglePause(), C.paper);
    pause.setName('pause');
    this.layout();
    if (this.bannerData) this.showBanner(this.bannerData.title, this.bannerData.sub);
    this.game0.events.on('pause-changed', (p: boolean) => (p ? this.showOverlay('paused') : this.hideOverlay()), this);
    this.game0.events.on('ended', (k: 'clear' | 'over') => this.showOverlay(k), this);
    this.events.once('shutdown', () => { this.game0.events.off('pause-changed', undefined, this); this.game0.events.off('ended', undefined, this); });
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private layout() {
    const l = computeLayout(this.scale.width, this.scale.height);
    const y = l.sy + 30 * DPR, x = l.sx + 14 * DPR;
    this.paws.forEach((p, i) => p.setPosition(x + 16 * DPR + i * 34 * DPR, y));
    this.score.setPosition(l.sx + l.sw / 2, y);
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

  private hideOverlay() { this.overlay?.destroy(); this.overlay = undefined; }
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
    const top = py - ph / 2, bw = (pw / DPR - 60) / 2, by = py + ph / 2 - 40 * DPR;
    const z = this.add.sprite(px, top + 178 * DPR * (ph / (300 * DPR)), 'art', 'z_idle_0').setScale(1.6 * DPR / ART_SCALE);
    let t = 0; const tick = (_: number, d: number) => { t += d / 1000; if (z.active) z.setFrame('z_idle_' + (Math.floor((t * 9) / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES)); };
    this.events.on('update', tick); z.once('destroy', () => this.events.off('update', tick));
    const toJourney = () => { this.scene.stop('Game'); this.scene.start('Journey'); };
    if (kind === 'paused') {
      items.push(text(this, px, top + 46 * DPR, 'Paused', 30), z);
      items.push(button(this, px - pw / 2 + 20 * DPR + (bw * DPR) / 2, by, bw, 48, 'Resume', () => G.togglePause()));
      items.push(button(this, px + pw / 2 - 20 * DPR - (bw * DPR) / 2, by, bw, 48, 'Journey', toJourney, C.paper));
    } else {
      const win = kind === 'clear', n = G.sim.L.n;
      const quip = (win ? WIN_QUIPS : QUIPS)[Math.floor(Math.random() * (win ? WIN_QUIPS.length : QUIPS.length))];
      items.push(text(this, px, top + 40 * DPR, win ? 'LEVEL CLEAR!' : 'GAME OVER', 30, win ? '#2a7de1' : '#d7262e'));
      items.push(text(this, px, top + 78 * DPR, '"' + quip + '"', 16, '#5a3a2a'), z);
      items.push(text(this, px, by - 46 * DPR, 'Score ' + G.sim.score + '   ·   Best ' + Save.data.best, 15));
      const again = () => { this.scene.stop(); G.scene.restart({ level: win ? n + 1 : n }); };
      items.push(button(this, px - pw / 2 + 20 * DPR + (bw * DPR) / 2, by, bw, 48, win ? 'Next level' : 'Play again', again));
      items.push(button(this, px + pw / 2 - 20 * DPR - (bw * DPR) / 2, by, bw, 48, 'Journey', toJourney, C.paper));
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

    if (this.banner) { this.bannerT -= dt; this.banner.setAlpha(Math.min(1, this.bannerT / 0.4)); if (this.bannerT <= 0) { this.banner.destroy(); this.banner = undefined; } }
    // on-screen controls
    const g = this.g; g.clear();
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
        lab.setFontSize(Math.round(b.r * (b.id === 'jump' ? 0.34 : 0.36)) + 'px');
        if (b.id === 'bark' && P.barkCd > 0) {
          const k = P.barkCd / TUNE.barkCooldown;
          g.fillStyle(0x281e3c, 0.45); g.slice(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2, false); g.fillPath();
        }
      }
    });
  }
}
