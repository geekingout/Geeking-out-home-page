#!/usr/bin/env node
/**
 * Zero-dependency Node 22+ adapter for the bundled Worker and ../website.
 * Run: PUBLIC_ORIGIN=https://example.com node backend/node-server.mjs
 * ANTHROPIC_API_KEY and optional ANTHROPIC_MODEL stay server-side.
 *
 * Defaults: BIND_HOST=127.0.0.1, PORT=3000, API_ONLY=false, TRUST_PROXY=false.
 * PUBLIC_ORIGIN is mandatory when NODE_ENV=production. A development-only
 * http://127.0.0.1:PORT origin is otherwise used. Configure the public HTTPS
 * origin when a reverse proxy terminates TLS; incoming Host/Forwarded values
 * never determine the Worker's origin.
 *
 * WARNING: TRUST_PROXY=true accepts the FIRST X-Forwarded-For IP. Enable it
 * only behind a trusted reverse proxy that overwrites this header, and prevent
 * direct untrusted access to this listener. Otherwise leave it false.
 * API_ONLY=true exposes only /api/concierge for a CMS reverse proxy.
 * Keep all secrets/configuration outside website/; dotfiles and unknown file
 * types are additionally blocked. No request, conversation, or key is logged.
 */
import { createServer as createHTTPServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { isIP } from 'node:net';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

export const MAX_BODY_BYTES = 32 * 1024;
const DEFAULT_STATIC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../website');
const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream', '.hdr': 'image/vnd.radiance',
  '.exr': 'image/aces', '.wasm': 'application/wasm', '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
});
const HOP_HEADERS = new Set(['connection', 'keep-alive', 'proxy-authenticate',
  'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade']);
const INTERNAL_HEADERS = new Set(['host', 'cf-connecting-ip', 'forwarded',
  'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'content-length']);
const apiPath = pathname => /^\/api\/concierge\/?$/.test(pathname);
const inside = (root, path) => { const part = relative(root, path); return part === '' || (!isAbsolute(part) && part !== '..' && !part.startsWith(`..${sep}`)); };
const message = (status, text, headers = {}) => new Response(text + '\n', { status, headers: {
  'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff', ...headers,
} });

function publicOrigin(value, env, port) {
  if (!value) {
    if (env.NODE_ENV === 'production') throw new Error('PUBLIC_ORIGIN is required in production.');
    value = `http://127.0.0.1:${port}`;
  }
  let url; try { url = new URL(value); } catch { throw new Error('PUBLIC_ORIGIN must be an absolute HTTP(S) origin.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) throw new Error('PUBLIC_ORIGIN must contain only an HTTP(S) origin, with no credentials, path, query, or fragment.');
  return url.origin;
}

// Validate BEFORE WHATWG URL normalization can erase dot segments. The returned
// URL is always rebuilt on the configured origin, never the request's Host.
function requestURL(target, origin) {
  if (!target?.startsWith('/') || target.startsWith('//') || /[\\\x00-\x20#]/.test(target)) return null;
  let path; try { path = decodeURIComponent(target.split('?')[0]); } catch { return null; }
  if (/[\\\x00-\x1f\x7f]/.test(path) || path.split('/').some(part => part === '.' || part === '..')) return null;
  const parsed = new URL(target, origin);
  return parsed.origin === origin ? parsed : null;
}

function requestHeaders(request, trustProxy) {
  const blocked = new Set([...HOP_HEADERS, ...INTERNAL_HEADERS]);
  for (const token of String(request.headers.connection || '').split(',')) blocked.add(token.trim().toLowerCase());
  const headers = new Headers();
  for (let i = 0; i < request.rawHeaders.length; i += 2) {
    const name = request.rawHeaders[i];
    if (!blocked.has(name.toLowerCase())) headers.append(name, request.rawHeaders[i + 1]);
  }
  const forwarded = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const peer = trustProxy && isIP(forwarded) ? forwarded : request.socket.remoteAddress || 'unknown';
  headers.set('CF-Connecting-IP', peer);
  return headers;
}

class BodyTooLarge extends Error {}
async function readBody(request, signal) {
  if (Number(request.headers['content-length']) > MAX_BODY_BYTES) throw new BodyTooLarge();
  return new Promise((resolveBody, reject) => {
    let size = 0; const chunks = [];
    const cleanup = () => {
      request.off('data', data); request.off('end', end); request.off('error', error);
      signal.removeEventListener('abort', aborted);
    };
    const error = cause => { cleanup(); reject(cause); };
    const aborted = () => error(new DOMException('Request aborted', 'AbortError'));
    const data = chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { request.pause(); error(new BodyTooLarge()); return; }
      chunks.push(chunk);
    };
    const end = () => { cleanup(); resolveBody(size ? Buffer.concat(chunks, size) : undefined); };
    if (signal.aborted) { aborted(); return; }
    request.on('data', data); request.once('end', end); request.once('error', error);
    signal.addEventListener('abort', aborted, { once: true });
  });
}

function staticAssets(staticRoot) {
  // Resolving a symlinked deployment root is fine; escaping it through a child
  // symlink is not. Cache only the root, never individual file metadata.
  let rootPromise;
  const getRoot = () => rootPromise ||= realpath(staticRoot).catch(() => null);
  async function fileAt(root, candidate) {
    if (!inside(root, candidate)) return null;
    try {
      const actual = await realpath(candidate);
      if (!inside(root, actual)) return null;
      const info = await stat(actual);
      return info.isFile() && MIME[extname(actual).toLowerCase()] ? { actual, info } : null;
    } catch { return null; }
  }
  const responseFor = (file, request, status = 200) => new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file.actual, { signal: request.signal })), {
    status, headers: {
      'Content-Type': MIME[extname(file.actual).toLowerCase()],
      'Content-Length': String(file.info.size), 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': status === 404 ? 'no-store' : extname(file.actual) === '.html' ? 'no-cache' : 'public, max-age=3600',
    },
  });
  return { async fetch(request) {
    if (!['GET', 'HEAD'].includes(request.method)) return message(405, 'Method not allowed.', { Allow: 'GET, HEAD' });
    const root = await getRoot(); if (!root) return message(404, 'Not found.');
    let pathname; try { pathname = decodeURIComponent(new URL(request.url).pathname); } catch { return message(404, 'Not found.'); }
    const parts = pathname.split('/');
    // Unknown extensions, hidden files and .env-style names are never public.
    if (parts.some(part => part.startsWith('.') || /\.env(?:\.|$)/i.test(part)) || /[\\\x00]/.test(pathname)) return message(404, 'Not found.');
    const candidate = resolve(root, '.' + pathname);
    let file = await fileAt(root, candidate);
    if (!file) file = await fileAt(root, resolve(candidate, 'index.html'));
    if (file) return responseFor(file, request);
    const notFound = await fileAt(root, resolve(root, '404.html'));
    return notFound ? responseFor(notFound, request, 404) : message(404, 'Not found.');
  } };
}

async function relayResponse(response, request, outgoing) {
  if (!(response instanceof Response)) throw new TypeError('Worker did not return a Response.');
  outgoing.statusCode = response.status;
  const connectionTokens = String(response.headers.get('connection') || '').split(',').map(value => value.trim().toLowerCase());
  for (const [name, value] of response.headers) {
    if (!HOP_HEADERS.has(name.toLowerCase()) && !connectionTokens.includes(name.toLowerCase()) && name !== 'set-cookie') outgoing.setHeader(name, value);
  }
  const cookies = response.headers.getSetCookie?.();
  if (cookies?.length) outgoing.setHeader('set-cookie', cookies);
  if (request.method === 'HEAD' || !response.body) { await response.body?.cancel(); outgoing.end(); return; }
  await pipeline(Readable.fromWeb(response.body), outgoing);
}

/** Returns an unstarted native http.Server. Tests/deployers call .listen(). */
export function createServer(options = {}) {
  const env = options.env || process.env;
  const host = options.host ?? env.BIND_HOST ?? '127.0.0.1';
  const port = Number(options.port ?? env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer from 0 to 65535.');
  const origin = publicOrigin(options.publicOrigin ?? env.PUBLIC_ORIGIN, env, port);
  const trustProxy = options.trustProxy === undefined ? env.TRUST_PROXY === 'true' : options.trustProxy === true;
  const apiOnly = options.apiOnly === undefined ? env.API_ONLY === 'true' : options.apiOnly === true;
  const assets = staticAssets(resolve(options.staticRoot || DEFAULT_STATIC_ROOT));
  const workerEnv = { ASSETS: assets, ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY, ANTHROPIC_MODEL: env.ANTHROPIC_MODEL };
  let workerPromise;
  const getWorker = () => workerPromise ||= options.worker ? Promise.resolve(options.worker) : import('./worker.mjs').then(module => module.default);
  const server = createHTTPServer(async (incoming, outgoing) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const disconnected = () => { if (!outgoing.writableFinished) abort(); };
    incoming.once('aborted', abort); outgoing.once('close', disconnected);
    try {
      const url = requestURL(incoming.url, origin);
      if (!url) { await relayResponse(message(404, 'Not found.'), incoming, outgoing); return; }
      if (apiOnly && !apiPath(url.pathname)) { await relayResponse(message(404, 'Not found.'), incoming, outgoing); return; }
      // Do not consume a non-API upload or forward it to any service.
      if (!apiPath(url.pathname) && !['GET', 'HEAD'].includes(incoming.method)) {
        await relayResponse(message(405, 'Method not allowed.', { Allow: 'GET, HEAD' }), incoming, outgoing); return;
      }
      const hasBody = incoming.headers['transfer-encoding'] || Number(incoming.headers['content-length']) > 0;
      const bytes = hasBody || !['GET', 'HEAD'].includes(incoming.method) ? await readBody(incoming, controller.signal) : undefined;
      const body = ['GET', 'HEAD'].includes(incoming.method) ? undefined : bytes;
      if (controller.signal.aborted) return;
      const request = new Request(url, { method: incoming.method, headers: requestHeaders(incoming, trustProxy), body, signal: controller.signal });
      const worker = await getWorker();
      const response = await worker.fetch(request, workerEnv, { waitUntil(promise) { Promise.resolve(promise).catch(() => {}); } });
      if (!controller.signal.aborted) await relayResponse(response, incoming, outgoing);
      else await response.body?.cancel();
    } catch (error) {
      if (error instanceof BodyTooLarge && !outgoing.headersSent && !outgoing.destroyed) {
        outgoing.setHeader('Connection', 'close');
        outgoing.once('finish', () => incoming.destroy());
        await relayResponse(message(413, 'Request body exceeds the 32 KB limit.'), incoming, outgoing).catch(() => {});
      } else if (!controller.signal.aborted && !outgoing.headersSent && !outgoing.destroyed) {
        await relayResponse(message(500, 'The server could not finish that request.'), incoming, outgoing).catch(() => outgoing.destroy());
      } else if (!outgoing.writableFinished) outgoing.destroy();
    } finally {
      incoming.off('aborted', abort); outgoing.off('close', disconnected);
    }
  });
  server.requestTimeout = 30000; server.headersTimeout = 15000;
  server.keepAliveTimeout = 5000; server.maxHeadersCount = 100;
  Object.defineProperty(server, 'adapterConfig', { value: Object.freeze({ host, port, publicOrigin: origin, trustProxy, apiOnly }) });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const server = createServer();
    server.once('error', () => { console.error('Unable to start the HTTP listener. Check BIND_HOST and PORT.'); process.exitCode = 1; });
    const { host, port } = server.adapterConfig;
    server.listen(port, host, () => console.log(`Geeking Out host listening on ${host}:${server.address().port}.`));
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { server.close(); server.closeIdleConnections(); setTimeout(() => process.exit(0), 10000).unref(); });
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
