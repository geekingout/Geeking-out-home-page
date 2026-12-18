import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { configureSite, parseOrigin } from './site-settings.mjs';

test('deployment origin requires an HTTPS root, with local HTTP permitted', () => {
  assert.equal(parseOrigin('https://example.com/'), 'https://example.com');
  assert.equal(parseOrigin('http://127.0.0.1:3000'), 'http://127.0.0.1:3000');
  for (const input of ['https://example.com/store/', 'http://example.com', 'https://user:pass@example.com', 'https://example.com/?a=b']) assert.throws(() => parseOrigin(input));
});

test('launch/staging toggles update metadata without indexing chat/legal/404', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'geeking-site-settings-'));
  const html = '<meta name="robots" content="noindex, follow"><link rel="canonical" href="https://old.example/services/"><meta property="og:url" content="https://old.example/services/"><meta property="og:image" content="https://old.example/images/social-store.jpg"><script type="application/ld+json">{"@type":"Organization","url":"https://old.example/"}</script>';
  try {
    for (const file of ['index.html', 'services/index.html', 'studio/index.html', 'studio/services/index.html', 'accessible/index.html', 'concierge/index.html', 'terms/index.html', '404.html']) {
      await fs.mkdir(path.dirname(path.join(root, 'website', file)), { recursive: true });
      await fs.writeFile(path.join(root, 'website', file), html);
    }
    await configureSite(root, 'https://new.example', true);
    const page = await fs.readFile(path.join(root, 'website/services/index.html'), 'utf8');
    assert.ok(page.includes('index, follow'));
    assert.ok(page.includes('https://new.example/services/'));
    assert.ok(page.includes('https://new.example/images/social-store.jpg'));
    assert.ok(!page.includes('old.example'));
    for (const file of ['studio/services/index.html', 'accessible/index.html', 'concierge/index.html', 'terms/index.html', '404.html']) assert.ok((await fs.readFile(path.join(root, 'website', file), 'utf8')).includes('noindex, follow'));
    const sitemap = await fs.readFile(path.join(root, 'website/sitemap.xml'), 'utf8');
    assert.ok(!sitemap.includes('concierge') && !sitemap.includes('terms') && !sitemap.includes('404'));
    assert.ok(sitemap.includes('/studio/</loc>') && !sitemap.includes('/studio/services/') && !sitemap.includes('accessible'));
    assert.ok((await fs.readFile(path.join(root, 'website/studio/index.html'), 'utf8')).includes('index, follow'));
    assert.ok((await fs.readFile(path.join(root, 'website/robots.txt'), 'utf8')).includes('Allow: /'));
    await configureSite(root, 'https://staging.example', false);
    assert.ok((await fs.readFile(path.join(root, 'website/services/index.html'), 'utf8')).includes('noindex, follow'));
    assert.ok((await fs.readFile(path.join(root, 'website/robots.txt'), 'utf8')).includes('Disallow: /'));
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('the sitemap dates a page by when its content last changed, not by when it was built', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'geeking-site-lastmod-'));
  const page = body => `<meta name="robots" content="noindex, follow"><link rel="canonical" href="https://old.example/"><script src="/assets/web-main-AbCd1234.js"></script><main>${body}<a href="https://one.example/services/">Services</a></main>`;
  const write = async (file, body) => { await fs.mkdir(path.dirname(path.join(root, 'website', file)), { recursive: true }); await fs.writeFile(path.join(root, 'website', file), page(body)); };
  const dates = async () => Object.fromEntries([...(await fs.readFile(path.join(root, 'website/sitemap.xml'), 'utf8')).matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map(m => [m[1], m[2]]));
  try {
    await write('index.html', 'Home'); await write('services/index.html', 'Services'); await write('terms/index.html', 'Terms');
    await fs.writeFile(path.join(root, 'website/llms.txt'), '- [Services](https://one.example/services/)\n');
    await configureSite(root, 'https://one.example', true, '2026-01-01');
    assert.deepEqual(await dates(), { '/': '2026-01-01', '/services/': '2026-01-01' });
    // A rebuild with a new asset hash and a new domain is not an edit; a changed page is.
    await fs.writeFile(path.join(root, 'website/index.html'), page('Home').replace('AbCd1234', 'ZyXw9876'));
    await write('services/index.html', 'Services, and a new one');
    await configureSite(root, 'https://two.example', true, '2026-02-02');
    assert.deepEqual(await dates(), { '/': '2026-01-01', '/services/': '2026-02-02' });
    assert.equal(await fs.readFile(path.join(root, 'website/llms.txt'), 'utf8'), '- [Services](https://two.example/services/)\n');
    const kept = JSON.parse(await fs.readFile(path.join(root, 'site-lastmod.json'), 'utf8'));
    assert.deepEqual(Object.keys(kept), ['/', '/services/']);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
