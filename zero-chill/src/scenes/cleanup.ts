import Phaser from 'phaser';
/** Call first in create(): any 'update'/'postupdate' listener the scene adds after this is removed when the scene shuts down,
 *  so per-frame code never touches sprites of a scene that has already closed. Phaser's own listeners are kept. */
export function autoCleanUpdates(scene: Phaser.Scene) {
  for (const ev of ['update', 'postupdate']) {
    const keep = new Set(scene.events.listeners(ev));
    scene.events.once('shutdown', () => {
      for (const fn of scene.events.listeners(ev)) if (!keep.has(fn)) scene.events.off(ev, fn as any);
    });
  }
}
