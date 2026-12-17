import Phaser from 'phaser';
import { bakeAtlas } from '../art/atlas';
import { loadFelt } from '../art/felt';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.image('logo', '/shared/brand/logo-l2.webp');
    this.load.image('zeemo', '/shared/characters/zeemo-a004.webp');
    this.load.image('icon', '/shared/icons/icon-192.png');
    this.load.image('bg_wide', '/shared/backgrounds/diorama-wide.webp');
    this.load.image('bg_tall', '/shared/backgrounds/diorama-tall.webp');
    this.load.image('road_felt', '/shared/ui/road-felt.webp');
    this.load.spritesheet('zrun34', '/shared/ui/zeemo-run-34.webp', { frameWidth: 227, frameHeight: 200 });
    loadFelt(this.load);
    for (const c of ['dough', 'whole', 'bitten']) this.load.image('cookie_' + c, '/shared/ui/cookie-' + c + '.webp');
  }
  create() {
    const info = bakeAtlas(this);
    (window as any).__zeemo.atlas = info;
    this.scene.start('Home');
  }
}
