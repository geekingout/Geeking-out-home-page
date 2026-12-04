import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configureSite } from './site-settings.mjs';
import { refreshManifest } from './refresh-manifest.mjs';

const args = process.argv.slice(2);
if (!args[0] || args.some((arg, i) => i > 0 && !['--index', '--noindex'].includes(arg)) || (args.includes('--index') && args.includes('--noindex'))) {
  console.error('Usage: node tools/configure-domain.mjs https://YOUR-DOMAIN --index|--noindex');
  process.exitCode = 1;
} else {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    console.log(await configureSite(root, args[0], args.includes('--index')));
    await refreshManifest(root);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
