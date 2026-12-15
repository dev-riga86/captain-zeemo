import { defineConfig, type Plugin } from 'vite';
import { resolve, join, normalize } from 'node:path';
import { cpSync, existsSync, readFileSync, statSync } from 'node:fs';

// Shared, web-ready assets live at the repo root (../assets) so future Captain Zeemo games can reuse them.
// They are served at /shared/... in dev and copied to dist/shared/ in the build.
const SHARED = resolve(__dirname, '../assets');
const TYPES: Record<string, string> = { '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.txt': 'text/plain' };
function sharedAssets(): Plugin {
  let outDir = 'dist';
  return {
    name: 'zeemo-shared-assets',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    configureServer(server) {
      server.middlewares.use('/shared', (req, res, next) => {
        const file = normalize(join(SHARED, decodeURIComponent((req.url || '').split('?')[0])));
        if (!file.startsWith(SHARED) || !existsSync(file) || !statSync(file).isFile()) return next();
        const ext = file.slice(file.lastIndexOf('.'));
        res.setHeader('Content-Type', TYPES[ext] || 'application/octet-stream');
        res.end(readFileSync(file));
      });
    },
    closeBundle() { cpSync(SHARED, join(outDir, 'shared'), { recursive: true }); },
  };
}

export default defineConfig({
  plugins: [sharedAssets()],
  build: { chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  server: { host: true },
});
