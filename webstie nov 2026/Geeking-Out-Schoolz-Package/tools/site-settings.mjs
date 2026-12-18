import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const alwaysNoIndex = new Set(['store/index.html', 'accessible/index.html', 'concierge/index.html', 'terms/index.html', 'privacy/index.html', '404.html']);
// studio/<page>/ documents repeat a regular page as a panel over the 3D scene. Their
// canonical names that page, so they are never indexed or listed in the sitemap.
const neverIndexed = relative => alwaysNoIndex.has(relative) || /^studio\/[^/]+\//.test(relative);
export function parseOrigin(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Use a complete domain origin, e.g. https://geekingout.net, without a subdirectory.');
  }
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Public deployments require HTTPS. HTTP is supported only for local testing.');
  }
  return url.origin;
}

// What a visitor reads on a page, as a fingerprint: the <main> element (the whole
// document when there is none) with the build's hashed file names taken out. The head
// is left out on purpose: that is where a domain change, the launch switch and a
// rebuild's new script names land, and none of those is an edit to the page.
const fingerprint = html => createHash('sha256').update(
  (html.match(/<main\b[\s\S]*<\/main>/)?.[0] ?? html).replace(/-[A-Za-z0-9_-]{8}\.(js|css)\b/g, '.$1'),
).digest('hex').slice(0, 16);

/**
 * `today` is the date a changed page is stamped with in the sitemap (tests pass one).
 * site-lastmod.json, beside site-config.json and tracked in git, remembers each
 * indexed page's fingerprint and the day it last changed: a page keeps its date until
 * its content changes. That is what <lastmod> is for; a sitemap that says every page
 * changed on every build gets its dates ignored.
 */
export async function configureSite(packageRoot, value, indexSite = false, today = new Date().toISOString().slice(0, 10)) {
  const origin = parseOrigin(value);
  const root = path.join(packageRoot, 'website');
  const readJson = async file => { try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return null; } };
  const previousOrigin = (await readJson(path.join(packageRoot, 'site-config.json')))?.origin;
  const lastmodFile = path.join(packageRoot, 'site-lastmod.json');
  const known = (await readJson(lastmodFile)) ?? {};
  const lastmod = {};
  const walk = async directory => {
    const files = [];
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) files.push(...await walk(full));
      else if (entry.name.endsWith('.html')) files.push(full);
    }
    return files;
  };
  const indexedPaths = [];
  for (const file of await walk(root)) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    let html = await fs.readFile(file, 'utf8');
    const rewriteURL = old => new URL(new URL(old, origin).pathname, origin).href;
    html = html.replace(/(<link rel="canonical" href=")([^"]+)(")/g, (_, before, url, after) => before + rewriteURL(url) + after)
      .replace(/(<meta property="og:url" content=")([^"]+)(")/g, (_, before, url, after) => before + rewriteURL(url) + after)
      .replace(/(<meta property="og:image" content=")([^"]+)(")/g, (_, before, url, after) => before + rewriteURL(url) + after)
      .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, before, data, after) => {
        const object = JSON.parse(data); object.url = origin + '/'; if (typeof object.logo === 'string') object.logo = rewriteURL(object.logo); return before + JSON.stringify(object) + after;
      });
    const allowIndex = indexSite && !neverIndexed(relative);
    html = html.replace(/(<meta name="robots" content=")[^"]*(")/, `$1${allowIndex ? 'index, follow' : 'noindex, follow'}$2`);
    if (!neverIndexed(relative)) {
      const route = relative === 'index.html' ? '/' : '/' + relative.replace(/index\.html$/, '');
      indexedPaths.push(route);
      const hash = fingerprint(html);
      lastmod[route] = known[route]?.hash === hash ? known[route] : { hash, lastmod: today };
    }
    await fs.writeFile(file, html);
  }
  indexedPaths.sort();
  await fs.writeFile(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + indexedPaths.map(route => `<url><loc>${origin}${route}</loc><lastmod>${lastmod[route].lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  await fs.writeFile(path.join(root, 'robots.txt'), indexSite ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
  await fs.writeFile(lastmodFile, JSON.stringify(Object.fromEntries(indexedPaths.map(route => [route, lastmod[route]])), null, 2) + '\n');
  // llms.txt is written by the build with the origin it was built for: follow a domain change.
  const llms = path.join(root, 'llms.txt');
  if (previousOrigin && previousOrigin !== origin) {
    try { await fs.writeFile(llms, (await fs.readFile(llms, 'utf8')).replaceAll(previousOrigin, origin)); } catch { /* no llms.txt in this build */ }
  }
  await fs.writeFile(path.join(packageRoot, 'site-config.json'), JSON.stringify({ origin, indexSite: !!indexSite }, null, 2) + '\n');
  return { origin, indexSite: !!indexSite, pages: indexedPaths.length };
}
