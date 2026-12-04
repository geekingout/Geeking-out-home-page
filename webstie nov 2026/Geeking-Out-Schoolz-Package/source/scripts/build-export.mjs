import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { configureSite } from '../../tools/site-settings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.resolve(root, '..');
const config = JSON.parse(await fs.readFile(path.join(packageRoot, 'site-config.json'), 'utf8'));
const env = { ...process.env, SITE_ORIGIN: config.origin, INDEX_SITE: String(config.indexSite) };
const run = args => {
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Build step failed (${result.status}).`);
};
const vite = path.join(root, 'node_modules/vite/bin/vite.js');
await fs.rm(path.join(root, 'dist'), { recursive: true, force: true });
run([vite, 'build']);
run([vite, 'build', '--config', 'vite.prerender.config.js']);
run(['scripts/prerender.mjs']);
run(['scripts/verify-site.mjs']);
run([vite, 'build', '--config', 'vite.worker.config.js']);
await fs.rm(path.join(packageRoot, 'website'), { recursive: true, force: true });
await fs.cp(path.join(root, 'dist/client'), path.join(packageRoot, 'website'), { recursive: true });
await fs.copyFile(path.join(root, 'dist/server/index.js'), path.join(packageRoot, 'backend/worker.mjs'));
await configureSite(packageRoot, config.origin, config.indexSite);
run(['../tools/refresh-manifest.mjs']);
console.log('Updated ../website and ../backend/worker.mjs. Deploy both after content changes.');
