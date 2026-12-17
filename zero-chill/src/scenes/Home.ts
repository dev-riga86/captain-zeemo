import Phaser from 'phaser';
import { autoCleanUpdates } from './cleanup';
import { DPR } from '../layout';
import { Save, TERMS_V } from '../core/save';
import { dioramaBackdrop } from '../ui';
import { unlockAudio, sfx } from '../audio/sfx';
import { showWelcome } from '../welcome';

// Animated splash (idea #25). No "tap to start": it plays 2-3 s and lands on Journey.
// First launch (or new terms): the welcome card slides up over it instead.
export class HomeScene extends Phaser.Scene {
  constructor() { super('Home'); }
  private leaving = false;
  create() {
    autoCleanUpdates(this);
    this.leaving = false;
    const { width: w, height: h } = this.scale;
    const portrait = h > w;
    const bg = dioramaBackdrop(this, w, h);
    const s0 = bg.scale;
    bg.setScale(s0 * 1.12).setAlpha(0);
    this.tweens.add({ targets: bg, scale: s0, alpha: 1, duration: 900, ease: 'Cubic.out' });
    const logo = this.add.image(w / 2, portrait ? h * 0.3 : h * 0.42, 'logo');
    const lw = portrait ? w * 0.92 : Math.min(w * 0.56, (h * 0.66) * (logo.width / logo.height));
    const ls = lw / logo.width;
    const ly = logo.y;
    logo.setScale(ls * 0.6).setY(-logo.height * ls).setAngle(-6);
    this.tweens.add({ targets: logo, y: ly, scale: ls, angle: 0, delay: 450, duration: 900, ease: 'Back.out' });
    this.time.delayedCall(1250, () => {
      sfx('chime');
      // felt sparkles pop around the logo
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, r = lw * 0.42;
        const st = this.add.star(w / 2 + Math.cos(a) * r, ly + Math.sin(a) * r * 0.55, 4, 4 * DPR, 11 * DPR, 0xffd75e).setStrokeStyle(2 * DPR, 0xfffaf0).setScale(0);
        this.tweens.add({ targets: st, scale: 1, angle: 90, duration: 380, delay: i * 40, ease: 'Back.out', yoyo: true, hold: 500 });
      }
      this.tweens.add({ targets: logo, y: ly - 6 * DPR, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 300 });
    });
    const needsWelcome = Save.data.termsV < TERMS_V;
    if (needsWelcome) {
      this.time.delayedCall(1900, () => showWelcome(() => { unlockAudio(); sfx('chime'); this.toJourney(); }));
    } else {
      this.time.delayedCall(2700, () => this.toJourney());
      // a tap skips the intro (and unlocks sound on the web)
      this.input.once('pointerdown', () => { unlockAudio(); this.toJourney(); });
    }
    this.scale.once('resize', () => { if (!this.leaving) this.scene.restart(); });
  }
  private toJourney() {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(280, 255, 250, 240);
    this.time.delayedCall(300, () => this.scene.start('Journey'));
  }
}
