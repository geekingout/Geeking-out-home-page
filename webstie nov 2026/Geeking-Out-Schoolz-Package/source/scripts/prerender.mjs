import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist','client');
const {renderSite,heroMarkup,renderLanding,renderWebPage,PAGES,NOT_FOUND,contentData:content}=await import(path.join(root,'.render/entry-server.js'));
// Two shells (2026-12-09). The regular website — / and every content page — is
// plain HTML on index.html (no store code). The optional 3D studio is
// studio/index.html: /studio/ is its open floor, and each page also exists as a
// panel over it at /studio/<page>/, whose canonical is the regular page.
const webShell=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const storeShell=fs.readFileSync(path.join(dist,'studio','index.html'),'utf8');
const escapeAttribute=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const origin=process.env.SITE_ORIGIN||'https://geekingout.net';
const withHead=(shell,page,canonical,indexable)=>{
  let html=shell.replace(/<title>[\s\S]*?<\/title>/,`<title>${page.doc}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/,`$1${escapeAttribute(page.desc)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/,`$1${canonical}`)
    .replace(/(<meta property="og:title" content=")[^"]*/,`$1${escapeAttribute(page.doc)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/,`$1${escapeAttribute(page.desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/,`$1${canonical}`);
  if(process.env.INDEX_SITE==='true'&&indexable)html=html.replace('noindex, follow','index, follow');
  return html;
};
const write=(file,html)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html)};
const storeMarkup=pathname=>renderSite(pathname).replace(/(<div\b[^>]*\bid="hero-visual"[^>]*>)([\s\S]*?)(<\/div>)/,`$1${heroMarkup}$3`);
let documents=0;
for(const page of [...PAGES,NOT_FOUND]){
  const pathname=page.path==='/'?'/':`${page.path}/`;
  const canonical=origin+(page.canonical||pathname);
  const file=page.path==='/404'?path.join(dist,'404.html'):path.join(dist,page.path.slice(1),'index.html');
  if(page.path==='/studio'){write(file,withHead(storeShell,page,canonical,!page.noIndex).replace('<div id="app"></div>',`<div id="app">${storeMarkup('/studio/')}</div>`));documents++;continue}
  // The homepage's storefront photo is preloaded on the homepage only.
  let shell=page.path==='/'?webShell:webShell.replace(/\s*<link rel="preload" href="\/images\/landing\/[^>]*>/,'');
  const markup=page.path==='/'?renderLanding():renderWebPage(page.path==='/404'?'notFound':page.key);
  write(file,withHead(shell,page,canonical,!page.noIndex).replace('<div id="app"></div>',`<div id="app">${markup}</div>`));documents++;
  if(page.path==='/'||page.path==='/404'||page.studio===false)continue;
  // The same page as a panel inside the studio: never indexed, canonical to the page itself.
  write(path.join(dist,'studio',page.path.slice(1),'index.html'),withHead(storeShell,page,canonical,false).replace('<div id="app"></div>',`<div id="app">${storeMarkup(`/studio${pathname}`)}</div>`));documents++;
}
const publicPages=PAGES.filter(p=>!p.noIndex);
fs.writeFileSync(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicPages.map(p=>`<url><loc>${origin}${p.path==='/'?'/':p.path+'/'}</loc></url>`).join('\n')+'\n</urlset>\n');
fs.writeFileSync(path.join(dist,'robots.txt'),process.env.INDEX_SITE==='true'?`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
// llms.txt (2026-12-18): the site in one plain-text file for AI assistants, in the
// llmstxt.org shape. Every line is a page's own title and description from routes.ts,
// so it lists exactly what the sitemap lists and cannot drift from the pages.
{
  const name=page=>page.doc.split(' | ')[0].replace(/ Case Study: /,': ').trim();
  const line=page=>`- [${name(page)}](${origin}${page.path==='/'?'/':page.path+'/'}): ${page.desc}`;
  const group=(title,pages)=>pages.length?`## ${title}\n\n${pages.map(line).join('\n')}\n`:'';
  const listed=new Set(),take=test=>publicPages.filter(p=>p.path!=='/'&&!listed.has(p)&&test(p)&&listed.add(p));
  const services=take(p=>p.path==='/services'||p.path.startsWith('/services/')||p.path==='/education');
  const work=take(p=>p.path==='/products'||p.path.startsWith('/products/')||p.path==='/sunny');
  const contact=take(p=>p.path==='/contact'||p.path==='/connect');
  const optional=take(p=>p.path==='/arcade'||p.path==='/studio');
  const company=take(()=>true);
  const home=PAGES.find(p=>p.path==='/');
  fs.writeFileSync(path.join(dist,'llms.txt'),[
    '# Geeking Out',
    `> ${home.desc}`,
    `Geeking Out, LLC is a software and AI agency in New York City, founded in ${content.FOUNDED}. Email ${content.EMAIL}, phone ${content.PHONE_DISPLAY}. To start a project, use the form at ${origin}/contact/.`,
    group('Services',services),group('Products and case studies',work),group('Company',company),group('Contact',contact),group('Optional',optional),
  ].filter(Boolean).map(part=>part.trim()).join('\n\n')+'\n');
}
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
console.log(`Rendered ${documents} complete route documents (the website and the studio), sitemap, robots, llms.txt and Apache config.`);
