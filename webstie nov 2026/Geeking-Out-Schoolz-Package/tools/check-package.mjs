import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { packageFiles } from './refresh-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await fs.readFile(path.join(root, 'PACKAGE-MANIFEST.json'), 'utf8'));
const actual = await packageFiles(root);
assert.ok(JSON.stringify(actual) === JSON.stringify(manifest.files.map(file => file.path)), 'Manifest file list differs; rerun node tools/refresh-manifest.mjs after intentional edits.');
for (const file of manifest.files) {
  const bytes = await fs.readFile(path.join(root, file.path));
  assert.equal(bytes.length, file.bytes, `${file.path}: size mismatch`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, `${file.path}: checksum mismatch`);
  assert.ok(!/(^|\/)(\.git|\.openai|\.wrangler|\.sites-local|node_modules)(\/|$)/.test(file.path), `Private/runtime directory: ${file.path}`);
  assert.ok(!/(^|\/)\.env(?!\.example$)/.test(file.path), `Private environment file: ${file.path}`);
  if (/\.(html|js|mjs|ts|json|svg|md|txt|css|jsonc)$/.test(file.path)) {
    const text = bytes.toString('utf8');
    assert.ok(!text.includes(['app', 'gprj_'].join('')) && !text.includes(['chatgpt', 'site'].join('.')), `${file.path}: former hosting identity`);
    assert.ok(!/sk-ant-[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text), `${file.path}: credential-like content`);
  }
}
const website = path.join(root, 'website');
const htmlFiles = manifest.files.filter(file => file.path.startsWith('website/') && file.path.endsWith('.html'));
for (const file of htmlFiles) {
  const html = await fs.readFile(path.join(root, file.path), 'utf8');
  for (const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) {
    const target = match[1];
    await fs.access(path.join(website, target.endsWith('/') ? target + 'index.html' : target));
  }
}
for (const file of ['backend/worker.mjs', 'backend/node-server.mjs', 'backend/wrangler.jsonc', 'backend/.env.example', 'website/models/STAFF-ASSET-LICENSE.txt']) await fs.access(path.join(root, file));
const products = await fs.readFile(path.join(website, 'products/index.html'), 'utf8');
assert.ok(products.includes('MUMU') && products.includes('STAFFY'), 'Required products included');
assert.ok(!(await fs.readFile(path.join(website, 'testimonials/index.html'), 'utf8')).includes('Aerial Best'), 'Removed testimonial absent');
console.log(`Verified ${manifest.files.length} checksums, ${htmlFiles.length} page documents, local asset/link paths, portable backend and package hygiene.`);
console.log('Private environment files and installed dependencies are excluded from this manifest; never upload them as public files.');
