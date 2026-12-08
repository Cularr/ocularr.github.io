import { readFileSync, rmSync, writeFileSync } from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { build } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, '.prerender');
const indexPath = path.join(root, 'index.html');

await build({
  configFile: path.join(root, 'vite.config.ts'),
  logLevel: 'warn',
  build: {
    ssr: 'prerender.tsx',
    outDir,
    emptyOutDir: true,
  },
});

Object.assign(global, {
  window: global,
  location: { hash: '' },
  matchMedia: () => ({ matches: true }),
  document: { documentElement: { getAttribute: () => null } },
});

Object.defineProperty(global, 'navigator', {
  value: { userAgent: '', maxTouchPoints: 0 },
  configurable: true,
});

const { default: render } = await import(
  pathToFileURL(path.join(outDir, 'prerender.js')).href
);

const html = readFileSync(indexPath, 'utf8');
const placeholder = '<div id="root"></div>';

if (!html.includes(placeholder)) {
  throw new Error('index.html has no empty root to fill');
}

writeFileSync(
  indexPath,
  html.replace(placeholder, `<div id="root">${render()}</div>`)
);

rmSync(outDir, { recursive: true, force: true });

console.log('Prerendered index.html');
