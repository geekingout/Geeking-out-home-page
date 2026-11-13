import { parseOrigin } from './site-settings.mjs';

if (!process.argv[2]) {
  console.error('Usage: npm run check:chat -- https://YOUR-DOMAIN');
  console.error('Sends one real Claude question. Configure the server secret first.');
  process.exitCode = 1;
} else {
  try {
    const origin = parseOrigin(process.argv[2]);
    const response = await fetch(origin + '/api/concierge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Briefly, what services does Geeking Out offer?' }], mode: 'text' }),
      signal: AbortSignal.timeout(30000),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || typeof body?.reply !== 'string' || !body.reply.trim()) {
      throw new Error(`Chat check failed: HTTP ${response.status}, code ${body?.error?.code || 'unexpected_response'}. See HOSTING.md.`);
    }
    console.log(`Claude chat is working at ${origin}: HTTP ${response.status}; model ${body.model}; ${body.reply.length} reply characters.`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
