import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const indexHtml = path.join(distDir, 'index.html');
const fallbackHtml = path.join(distDir, '404.html');
const nojekyll = path.join(distDir, '.nojekyll');

if (!fs.existsSync(indexHtml)) {
  console.error('Missing dist/index.html after Vite build.');
  process.exit(1);
}

fs.copyFileSync(indexHtml, fallbackHtml);
fs.writeFileSync(nojekyll, '');
console.log('Created dist/404.html and dist/.nojekyll for GitHub Pages SPA routing.');
