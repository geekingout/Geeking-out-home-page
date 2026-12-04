import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from '../backend/node-server.mjs';

test('packaged Node host serves real files and delegates chat to the actual bundle', async () => {
  const server = createServer({ port: 0, publicOrigin: 'https://company.example', env: { NODE_ENV: 'production' } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const local = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(local + '/products/');
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes('MUMU') && html.includes('STAFFY'));
    const model = await fetch(local + '/models/staff-real-preston.glb', { method: 'HEAD' });
    assert.equal(model.status, 200);
    assert.equal(model.headers.get('Content-Type'), 'model/gltf-binary');
    const response = await fetch(local + '/api/concierge', {
      method: 'POST', headers: { Origin: 'https://company.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'What do you build?' }] }),
    });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, 'not_configured');
    assert.equal((await fetch(local + '/backend/.env')).status, 404);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
