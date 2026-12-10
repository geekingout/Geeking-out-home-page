import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist','client');
const {renderSite,heroMarkup,renderAccessible,renderLanding,PAGES,NOT_FOUND}=await import(path.join(root,'.render/entry-server.js'));
// Two shells (2026-12-09): / is the plain landing page (index.html, no store code);
// /studio/ and every content route are the 3D store (studio/index.html).
const landingShell=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const shell=fs.readFileSync(path.join(dist,'studio','index.html'),'utf8');
const escapeAttribute=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const origin=process.env.SITE_ORIGIN||'https://geekingout.net';
for(const page of [...PAGES,NOT_FOUND]){
  const pathname=page.path==='/'?'/':`${page.path}/`;
  const canonical=origin+(page.canonical||pathname);
  const landing=page.path==='/';
  let html=(landing?landingShell:shell).replace(/<title>[\s\S]*?<\/title>/,`<title>${page.doc}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/,`$1${escapeAttribute(page.desc)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/,`$1${canonical}`)
    .replace(/(<meta property="og:title" content=")[^"]*/,`$1${escapeAttribute(page.doc)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/,`$1${escapeAttribute(page.desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/,`$1${canonical}`);
  if(process.env.INDEX_SITE==='true'&&!page.noIndex)html=html.replace('noindex, follow','index, follow');
  let markup=landing?renderLanding():renderSite(pathname);
  if(!landing)markup=markup.replace(/(<div\b[^>]*\bid="hero-visual"[^>]*>)([\s\S]*?)(<\/div>)/,`$1${heroMarkup}$3`);
  html=html.replace('<div id="app"></div>',`<div id="app">${markup}</div>`);
  const file=page.path==='/404'?path.join(dist,'404.html'):path.join(dist,page.path.slice(1),'index.html');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html);
}
// The accessible version is its own document (no store shell, no three.js):
// its full content is written in at build time so it works without scripts.
{
  const file=path.join(dist,'accessible','index.html');
  let html=fs.readFileSync(file,'utf8').replace('<div id="a11y-root"></div>',renderAccessible());
  if(process.env.INDEX_SITE==='true')html=html.replace('noindex, follow','index, follow');
  html=html.replace('https://geekingout.net/accessible/',`${origin}/accessible/`).replace('https://geekingout.net/accessible/',`${origin}/accessible/`);
  fs.writeFileSync(file,html);
}
const publicPages=[...PAGES.filter(p=>!p.noIndex),{path:'/accessible'}];
fs.writeFileSync(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicPages.map(p=>`<url><loc>${origin}${p.path==='/'?'/':p.path+'/'}</loc></url>`).join('\n')+'\n</urlset>\n');
fs.writeFileSync(path.join(dist,'robots.txt'),process.env.INDEX_SITE==='true'?`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(dist,'.htaccess'),`ErrorDocument 404 /404.html
<IfModule mod_headers.c>
<FilesMatch \"\\.html$\">
Header set Cache-Control \"no-cache\"
</FilesMatch>
<FilesMatch \"[-.][A-Za-z0-9_-]{8,}\\.(js|css)$\">
Header set Cache-Control \"public, max-age=31536000, immutable\"
</FilesMatch>
</IfModule>
`);
console.log(`Rendered ${PAGES.length+1} complete route documents, sitemap, robots and Apache config.`);
