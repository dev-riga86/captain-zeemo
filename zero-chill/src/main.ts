import Phaser from 'phaser';
import { DPR } from './layout';
import { BootScene } from './scenes/Boot';
import { HomeScene } from './scenes/Home';
import { JourneyScene } from './scenes/Journey';
import { GameScene } from './scenes/Game';
import { HudScene } from './scenes/Hud';
import { StickersScene } from './scenes/Stickers';

const size = () => ({ w: Math.round(window.innerWidth * DPR), h: Math.round(window.innerHeight * DPR) });

async function start() {
  try { await document.fonts.load('700 20px Fredoka'); } catch { /* fall back to system font */ }
  const s = size();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1E2A5A',
    width: s.w, height: s.h,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / DPR },
    input: { activePointers: 4 },
    render: { antialias: true, roundPixels: false },
    fps: { target: 60 },
    scene: [BootScene, HomeScene, JourneyScene, GameScene, HudScene, StickersScene],
  });
  const onResize = () => { const n = size(); game.scale.resize(n.w, n.h); game.scale.setZoom(1 / DPR); };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 200));
  (window as any).__zeemo = { game };
  document.getElementById('boot')?.remove();
}
// If something breaks, show the error on screen so a tester can screenshot it.
function showError(msg: string) {
  let el = document.getElementById('crash');
  if (!el) { el = document.createElement('div'); el.id = 'crash'; el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#fff3df;color:#1e2a5a;border:3px solid #1e2a5a;border-radius:12px;padding:8px 10px;font:12px system-ui,sans-serif;white-space:pre-wrap;max-height:40vh;overflow:auto'; document.body.appendChild(el); }
  el.textContent = 'Oops, something broke. Please screenshot this:\n' + msg.slice(0, 600);
}
window.addEventListener('error', e => showError(String(e.message) + (e.error?.stack ? '\n' + e.error.stack : '')));
window.addEventListener('unhandledrejection', e => showError('Promise: ' + String(e.reason?.stack || e.reason)));
start();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
