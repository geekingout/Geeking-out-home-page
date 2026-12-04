import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export async function packageFiles(root) {
  const files = [];
  const excluded = new Set(['node_modules', '.git', '.openai', '.wrangler', '.sites-local', '.render', '.DS_Store', 'dist']);
  const walk = async directory => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      if (excluded.has(entry.name) || entry.name.endsWith('.log') || (entry.name.startsWith('.env') && entry.name !== '.env.example')) continue;
      const full = path.join(directory, entry.name);
      const relative = path.relative(root, full).split(path.sep).join('/');
      if (['PACKAGE-MANIFEST.json', 'SHA256SUMS.txt'].includes(relative)) continue;
      if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink: ${relative}`);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) files.push(relative);
    }
  };
  await walk(root);
  return files.sort();
}
export async function refreshManifest(root) {
  const files = [];
  for (const name of await packageFiles(root)) {
    const bytes = await fs.readFile(path.join(root, name));
    files.push({ path: name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const config = JSON.parse(await fs.readFile(path.join(root, 'site-config.json'), 'utf8'));
  const manifest = {
    name: 'Geeking Out — Schoolz hosting package',
    generatedAt: new Date().toISOString(),
    sourceRevision: 'ff194291f0f0340d5e79bbec631f2acff0cb6f32',
    origin: config.origin,
    searchIndexingEnabled: config.indexSite,
    frontend: 'website/',
    backend: { node: 'backend/node-server.mjs', cloudflare: 'backend/wrangler.jsonc', model: 'claude-haiku-5-5', api: '/api/concierge' },
    secretsIncluded: false,
    files,
  };
  await fs.writeFile(path.join(root, 'PACKAGE-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
  await fs.writeFile(path.join(root, 'SHA256SUMS.txt'), files.map(file => `${file.sha256}  ${file.path}`).join('\n') + '\n');
  console.log(`Manifest refreshed: ${files.length} files, ${files.reduce((sum, file) => sum + file.bytes, 0)} bytes; private files excluded.`);
  return manifest;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await refreshManifest(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
}
