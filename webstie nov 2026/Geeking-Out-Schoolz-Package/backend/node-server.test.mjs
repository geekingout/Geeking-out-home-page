import test from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, MAX_BODY_BYTES } from './node-server.mjs';

const PUBLIC = 'https://public.example.test';
const assetsWorker = { fetch: (request, env) => env.ASSETS.fetch(request) };

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'geeking-node-host-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const website = join(root, 'website'), backend = join(root, 'backend');
  await Promise.all([mkdir(join(website, 'services'), { recursive: true }), mkdir(join(website, 'assets'), { recursive: true }), mkdir(backend)]);
  await Promise.all([
    writeFile(join(website, 'index.html'), '<h1>Store home</h1>'),
    writeFile(join(website, 'services/index.html'), '<h1>Services deep page</h1>'),
    writeFile(join(website, '404.html'), '<h1>Custom not found</h1>'),
    writeFile(join(website, 'assets/app.js'), 'export const ready = true;'),
    writeFile(join(website, 'assets/app.css'), 'body{color:coral}'),
    writeFile(join(website, 'assets/person.glb'), Buffer.from([0x67, 0x6c, 0x54, 0x46])),
    writeFile(join(website, 'assets/sky.hdr'), '#?RADIANCE'),
    writeFile(join(website, 'assets/font.woff2'), 'test-font'),
    writeFile(join(website, '.env'), 'DO_NOT_SERVE=hidden'),
    writeFile(join(website, 'settings.env'), 'DO_NOT_SERVE=extension'),
    writeFile(join(website, 'private.unknown'), 'DO_NOT_SERVE=unknown'),
    writeFile(join(backend, 'worker.mjs'), 'DO_NOT_SERVE=server'),
    writeFile(join(backend, 'private.txt'), 'DO_NOT_SERVE=outside'),
  ]);
  await symlink(join(backend, 'private.txt'), join(website, 'escape.txt'));
  await symlink(backend, join(website, 'linked-backend'));
  return { root, website, backend };
}

async function listen(t, options = {}) {
  const server = createServer({ publicOrigin: PUBLIC, env: {}, worker: assetsWorker, ...options });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

function raw(base, path, { method = 'GET', headers = {}, chunks = [] } = {}) {
  return new Promise((resolve, reject) => {
    const request = httpRequest(base + '/', { path, method, headers }, response => {
      const data = []; response.on('data', chunk => data.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(data).toString() }));
      response.on('error', reject);
    });
    request.on('error', reject);
    for (const chunk of chunks) request.write(chunk);
    request.end();
  });
}

test('requires an explicit production origin and rejects unsafe configuration', () => {
  assert.throws(() => createServer({ env: { NODE_ENV: 'production' } }), /PUBLIC_ORIGIN is required/);
  for (const publicOrigin of ['file:///tmp', 'https://person:secret@example.test', 'https://example.test/a', 'https://example.test/?x=1', 'https://example.test/#hash']) {
    assert.throws(() => createServer({ publicOrigin, env: {} }), /PUBLIC_ORIGIN/);
  }
  assert.throws(() => createServer({ port: -1, env: {} }), /PORT/);
  const local = createServer({ env: {} });
  assert.equal(local.adapterConfig.publicOrigin, 'http://127.0.0.1:3000');
  assert.equal(local.adapterConfig.host, '127.0.0.1');
  assert.equal(local.adapterConfig.trustProxy, false);
  local.close();
  const explicitFalse = createServer({ env: { TRUST_PROXY: 'true' }, trustProxy: false });
  assert.equal(explicitFalse.adapterConfig.trustProxy, false); explicitFalse.close();
  const falseString = createServer({ env: {}, trustProxy: 'false' });
  assert.equal(falseString.adapterConfig.trustProxy, false); falseString.close();
});

test('serves real directory indexes, common 3D/web MIME types, HEAD and custom 404', async t => {
  const { website } = await fixture(t), { base } = await listen(t, { staticRoot: website });
  assert.match(await (await fetch(base + '/')).text(), /Store home/);
  for (const path of ['/services', '/services/', '/services/?theme=dark']) {
    const response = await fetch(base + path); assert.equal(response.status, 200); assert.match(await response.text(), /Services deep page/);
  }
  for (const [name, type] of [['app.js', 'text/javascript'], ['app.css', 'text/css'], ['person.glb', 'model/gltf-binary'], ['sky.hdr', 'image/vnd.radiance'], ['font.woff2', 'font/woff2']]) {
    const response = await fetch(base + '/assets/' + name);
    assert.equal(response.status, 200); assert.ok(response.headers.get('content-type').startsWith(type), name);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff'); await response.arrayBuffer();
  }
  const head = await fetch(base + '/services/', { method: 'HEAD' });
  assert.equal(head.status, 200); assert.equal(await head.text(), '');
  assert.equal(Number(head.headers.get('content-length')), Buffer.byteLength('<h1>Services deep page</h1>'));
  const missing = await fetch(base + '/does-not-exist/');
  assert.equal(missing.status, 404); assert.match(await missing.text(), /Custom not found/);
  const missingHead = await fetch(base + '/does-not-exist/', { method: 'HEAD' });
  assert.equal(missingHead.status, 404); assert.equal(await missingHead.text(), '');
  const post = await fetch(base + '/services/', { method: 'POST', body: 'ignored' });
  assert.equal(post.status, 405); assert.equal(post.headers.get('allow'), 'GET, HEAD'); await post.text();
});

test('isolates private files, traversal variants, malformed paths and child symlinks', async t => {
  const { website } = await fixture(t), { base } = await listen(t, { staticRoot: website });
  for (const path of ['/.env', '/settings.env', '/private.unknown', '/backend/worker.mjs', '/escape.txt', '/linked-backend/private.txt', '/../backend/private.txt', '/%2e%2e/backend/private.txt', '/..%2fbackend/private.txt', '/%2e%2e%5cbackend/private.txt', '/%00.env', '/%', '//evil.test/.env']) {
    const response = await raw(base, path);
    assert.equal(response.status, 404, path); assert.ok(!response.body.includes('DO_NOT_SERVE'), path);
  }
});

test('pins public origin, preserves Origin rejection, forwards only backend settings and replaces spoofed IP', async t => {
  let calls = 0, seen;
  const worker = { async fetch(request, env) {
    seen = request;
    assert.deepEqual(Object.keys(env).sort(), ['ANTHROPIC_API_KEY', 'ANTHROPIC_MODEL', 'ASSETS']);
    assert.equal(env.ANTHROPIC_API_KEY, 'dummy-test-key'); assert.equal(env.ANTHROPIC_MODEL, 'dummy-test-model');
    assert.equal(new URL(request.url).origin, PUBLIC);
    if (request.headers.get('origin') !== PUBLIC) return new Response('Origin rejected', { status: 403 });
    calls++; return Response.json({ body: await request.json(), peer: request.headers.get('CF-Connecting-IP') });
  } };
  const { base } = await listen(t, { worker, env: { ANTHROPIC_API_KEY: 'dummy-test-key', ANTHROPIC_MODEL: 'dummy-test-model', PRIVATE_SETTING: 'never-forward' } });
  const headers = { 'Content-Type': 'application/json', Origin: 'https://attacker.test', Host: 'attacker.test', 'CF-Connecting-IP': '1.2.3.4', 'X-Forwarded-For': '5.6.7.8' };
  const rejected = await fetch(base + '/api/concierge', { method: 'POST', headers, body: '{"messages":[]}' });
  assert.equal(rejected.status, 403); assert.equal(calls, 0); await rejected.text();
  headers.Origin = PUBLIC;
  const accepted = await fetch(base + '/api/concierge?lang=en', { method: 'POST', headers, body: '{"question":"Hello"}' });
  assert.equal(accepted.status, 200); const answer = await accepted.json(); assert.deepEqual(answer.body, { question: 'Hello' });
  assert.ok(['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(answer.peer));
  assert.equal(seen.url, PUBLIC + '/api/concierge?lang=en');
  assert.equal(seen.headers.get('x-forwarded-for'), null); assert.equal(calls, 1);
});

test('uses first valid forwarded IP only when explicitly configured to trust a proxy', async t => {
  const worker = { fetch: request => Response.json({ peer: request.headers.get('CF-Connecting-IP') }) };
  const { base } = await listen(t, { worker, trustProxy: true });
  const response = await fetch(base + '/api/concierge', { method: 'POST', headers: { 'X-Forwarded-For': '203.0.113.7, 198.51.100.8', 'CF-Connecting-IP': '9.9.9.9' }, body: 'hello' });
  assert.equal((await response.json()).peer, '203.0.113.7');
  const invalid = await fetch(base + '/api/concierge', { method: 'POST', headers: { 'X-Forwarded-For': 'untrusted-text, 203.0.113.7' }, body: 'hello' });
  assert.ok(['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes((await invalid.json()).peer));
});

test('caps declared and chunked request bytes before calling the Worker', async t => {
  let calls = 0;
  const { base } = await listen(t, { worker: { fetch() { calls++; return new Response('accepted'); } } });
  const large = await fetch(base + '/api/concierge', { method: 'POST', body: 'x'.repeat(MAX_BODY_BYTES + 1) });
  assert.equal(large.status, 413); assert.match(await large.text(), /32 KB/);
  const chunked = await raw(base, '/api/concierge', { method: 'POST', headers: { 'Transfer-Encoding': 'chunked' }, chunks: Array.from({ length: 4 }, () => 'x'.repeat(10000)) });
  assert.equal(chunked.status, 413); assert.equal(calls, 0);
  const small = await fetch(base + '/api/concierge', { method: 'POST', body: 'valid small request' });
  assert.equal(small.status, 200); await small.text(); assert.equal(calls, 1);
});

test('API_ONLY exposes the concierge endpoint but never the bundled website', async t => {
  const { website } = await fixture(t); let calls = 0;
  const { base } = await listen(t, { staticRoot: website, apiOnly: true, worker: { fetch() { calls++; return Response.json({ reply: 'Hello' }); } } });
  for (const path of ['/', '/services/', '/assets/app.js', '/api/concierge/other']) {
    const response = await fetch(base + path); assert.equal(response.status, 404); await response.text();
  }
  assert.equal(calls, 0);
  const response = await fetch(base + '/api/concierge', { method: 'POST', body: '{}' });
  assert.equal(response.status, 200); assert.equal((await response.json()).reply, 'Hello'); assert.equal(calls, 1);
});

test('relays client disconnect as an AbortSignal to a pending Worker', { timeout: 5000 }, async t => {
  let observed, aborted;
  const called = new Promise(resolve => { observed = resolve; });
  const cancelled = new Promise(resolve => { aborted = resolve; });
  const worker = { async fetch(request) {
    observed();
    await new Promise(resolve => request.signal.addEventListener('abort', () => { aborted(request.signal.aborted); resolve(); }, { once: true }));
    return new Response('cancelled');
  } };
  const { base } = await listen(t, { worker });
  const controller = new AbortController();
  const pending = fetch(base + '/api/concierge', { method: 'POST', body: '{}', signal: controller.signal }).catch(error => error);
  await called; controller.abort();
  assert.equal(await cancelled, true); assert.equal((await pending).name, 'AbortError');
});

test('sanitizes internal failures rather than returning keys or private error text', async t => {
  const { base } = await listen(t, { worker: { fetch() { throw new Error('PRIVATE_INTERNAL_DETAIL'); } } });
  const response = await fetch(base + '/api/concierge', { method: 'POST', body: '{}' });
  assert.equal(response.status, 500); assert.equal(await response.text(), 'The server could not finish that request.\n');
});
