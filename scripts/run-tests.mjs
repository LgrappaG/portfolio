import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testsDir = path.join(rootDir, 'tests');
const outDir = path.join(rootDir, '.test-dist');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const testFiles = fs
  .readdirSync(testsDir)
  .filter((name) => name.endsWith('.test.ts'))
  .map((name) => path.join(testsDir, name));

if (testFiles.length === 0) {
  console.error('No test files found in tests/.');
  process.exit(1);
}

await build({
  entryPoints: testFiles,
  outdir: outDir,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  alias: {
    '@': path.join(rootDir, 'src'),
  },
  outExtension: { '.js': '.mjs' },
});

const builtTests = fs
  .readdirSync(outDir)
  .filter((name) => name.endsWith('.test.mjs'))
  .map((name) => path.join(outDir, name));

const result = spawnSync(process.execPath, ['--test', ...builtTests], {
  stdio: 'inherit',
});

fs.rmSync(outDir, { recursive: true, force: true });
process.exit(result.status ?? 1);
