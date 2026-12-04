import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../backend/worker.mjs';

const request = (origin = 'https://example.com', body = { messages: [{ role: 'user', content: 'Tell me about your services.' }], mode: 'text' }) => new Request('https://example.com/api/concierge', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body),
});

test('actual bundled backend reports missing configuration without a provider call', async () => {
  const response = await worker.fetch(request(), {});
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'not_configured');
});

test('actual backend rejects cross-origin, wrong method and invalid conversations', async () => {
  assert.equal((await worker.fetch(request('https://other.example'), {})).status, 403);
  assert.equal((await worker.fetch(new Request('https://example.com/api/concierge'), {})).status, 405);
  assert.equal((await worker.fetch(request('https://example.com', { messages: [] }), {})).status, 400);
});

test('bundled company context reaches mocked Anthropic and returns safe local links', async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async (url, options) => {
    called = true;
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, 'claude-haiku-5-5');
    assert.ok(payload.system.includes('MUMU') && payload.system.includes('STAFFY'));
    return new Response(JSON.stringify({ content: [{ type: 'text', text: 'We build AI agents and custom software.' }] }), { status: 200 });
  };
  try {
    // The bundle captures its fetch dependency during initialization.
    const { default: freshWorker } = await import('../backend/worker.mjs?mocked-provider-test');
    const response = await freshWorker.fetch(request(), { ANTHROPIC_API_KEY: 'package-test-placeholder' });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.reply, 'We build AI agents and custom software.');
    assert.ok(result.links.length > 0 && result.links.every(link => link.href.startsWith('/') && !link.href.startsWith('//')));
    assert.ok(!JSON.stringify(result).includes('package-test-placeholder'));
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(called, true);
  } finally { globalThis.fetch = originalFetch; }
});
