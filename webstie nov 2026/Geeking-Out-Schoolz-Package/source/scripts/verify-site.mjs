import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist','client');
const {PAGES,contentData:content}=await import(path.join(root,'.render/entry-server.js'));
const read=p=>fs.readFileSync(path.join(dist,p),'utf8');
const clean=text=>text.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&#039;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('*','').replace(/\s+/g,' ').trim();
for(const page of PAGES){
  const file=page.path==='/'?'index.html':`${page.path.slice(1)}/index.html`;
  const html=read(file);
  assert.ok(html.includes(`<title>${page.doc}</title>`),`${file}: route metadata`);
  assert.ok(clean(html).length>(page.path==='/'?200:600),`${file}: real rendered content`);
  if(page.path==='/')assert.ok(html.includes('data-tour-studio')&&!html.includes('id="world-shell"'),`${file}: the landing page, with the store behind its button`);
  else assert.ok(html.includes('id="world-shell"'),`${file}: destination remains inside the store`);
  for(const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)){
    const target=match[1];
    assert.ok(fs.existsSync(path.join(dist,target.endsWith('/')?target+'index.html':target)),`${file}: broken local asset/link ${target}`);
  }
}
const pages={services:clean(read('services/index.html')),products:clean(read('products/index.html')),team:clean(read('team/index.html')),faq:clean(read('faq/index.html')),philosophy:clean(read('philosophy/index.html')),process:clean(read('process/index.html'))};
// Read the exact original content through Vite's render bundle exports.
for(const service of content.SERVICES){assert.ok(pages.services.includes(clean(service.title)),service.title);assert.ok(pages.services.includes(clean(service.explanation)),`Full service copy: ${service.title}`)}
for(const product of content.PRODUCTS){assert.ok(pages.products.includes(product.name),product.name);assert.ok(pages.products.includes(clean(product.desc)),`Full product copy: ${product.name}`)}
for(const member of content.TEAM)assert.ok(pages.team.includes(member.name)&&pages.team.includes(member.role),member.name);
for(const faq of content.FAQ)assert.ok(pages.faq.includes(clean(faq.question))&&pages.faq.includes(clean(faq.answer)),faq.question);
for(const item of content.PHILOSOPHY)assert.ok(pages.philosophy.includes(clean(item.description)),item.title);
for(const phase of content.PROCESS)for(const step of phase.steps)assert.ok(pages.process.includes(clean(step)),step);
for(const quote of content.QUOTES)assert.ok(clean(read('testimonials/index.html')).includes(clean(quote.text)),`Testimonial: ${quote.name}`);
// The landing page (2026-12-09): plain HTML in front of the store. It carries the
// mockup's bands, loads no store code, and its one way in is "Tour the studio".
{
  const html=read('index.html'),text=clean(html);
  assert.ok(html.includes('href="/studio/" data-tour-studio'),'Landing: Tour the studio opens /studio/');
  assert.ok(!/three-[\w-]+\.js|walk-scene|site-main|game-shell/.test(html),'Landing loads no store code');
  assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,'Landing has exactly one h1');
  assert.ok(html.includes('href="#main"')&&html.includes('id="main"'),'Landing has a working skip link');
  for(const phrase of ['AI-powered','Human-engineered','Tour the studio','Products from our studio',`View all ${content.PRODUCTS.length} products`,'What we build','How we work','What are you working on?','Upper East Side, NYC · Est. 2007'])assert.ok(text.includes(phrase),`Landing copy: ${phrase}`);
}
assert.ok(!read('studio/index.html').includes('world-poster'),'No static hero poster appears before the live scene');
assert.ok(read('studio/index.html').includes('site-theme-toggle'),'Daylight and dark mode control is present');
assert.ok(read('store/index.html').includes("location.replace('/studio/')"), 'Old store URL redirects to the studio');
assert.ok(!read('studio/index.html').includes('href="/store/"'), 'No separate store links');
assert.ok(!read('studio/index.html').includes('Come on in'), 'No entry button');
assert.ok(read('studio/index.html').includes('world-stage'), '3D world is directly in the hero');
for(const id of ['services','products','about','philosophy','team','process','faq','contact'])assert.ok(!read('studio/index.html').includes(`id="${id}"`),`Home does not duplicate the ${id} page`);
for(const marker of ['product-tabs','service-list','team-grid','arcade-teaser'])assert.ok(!read('studio/index.html').includes(`class="${marker}"`),`Home does not duplicate ${marker}`);
assert.ok(!read('studio/index.html').includes('home-directory'),'No content directory below the 3D world');
assert.ok(!read('studio/index.html').includes('class="site-header"')&&!read('studio/index.html').includes('class="site-footer"'),'No conventional header/footer outside the game');
for(const key of ['menu','about','products','social'])assert.ok(read('studio/index.html').includes(`data-game-panel="${key}"`),`In-frame ${key} trigger`);
assert.ok(read('studio/index.html').includes('id="store-panel"'),'Content opens in the game dialog');
assert.ok(read('about/index.html').includes('Since 2007'),'About us is rendered in the store');
assert.ok(read('studio/index.html').includes('AI &amp; Software · New York City')&&!read('studio/index.html').includes('VIRTUAL STUDIO'),'Brand uses the AI & Software · New York City tagline (2026-11-14)');
assert.ok(read('index.html').includes('/brand/favicon.png'),'Original company favicon is present');
assert.ok(read('about/index.html').includes('/images/claude-partner-badge.png'),'Supplied partner badge is present');
assert.ok(read('about/index.html').includes('https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh'),'Partner badge links to the supplied credential');
for(const network of content.SOCIAL)assert.ok(read('connect/index.html').includes(network.href.replaceAll('&','&amp;')),`Social link: ${network.label}`);
assert.ok(read('arcade/index.html').includes('site-arcade'),'Arcade destination present');
// The accessible version carries every word of the store's content, works
// without the 3D engine, and is reachable from every store page.
{
  const html=read('accessible/index.html'),text=clean(html);
  assert.ok(!html.includes('world-shell')&&!/three-[\w-]+\.js/.test(html),'Accessible page loads no store shell or three.js');
  assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,'Accessible page has exactly one h1');
  assert.ok(html.includes('href="#main"')&&html.includes('id="main"'),'Accessible page has a working skip link');
  for(const service of content.SERVICES)assert.ok(text.includes(clean(service.title))&&text.includes(clean(service.explanation)),`Accessible: ${service.title}`);
  for(const product of content.PRODUCTS)assert.ok(text.includes(product.name)&&text.includes(clean(product.desc)),`Accessible: ${product.name}`);
  for(const member of content.TEAM)assert.ok(text.includes(member.name)&&text.includes(member.role),`Accessible: ${member.name}`);
  for(const faq of content.FAQ)assert.ok(text.includes(clean(faq.question))&&text.includes(clean(faq.answer)),`Accessible: ${faq.question}`);
  for(const quote of content.QUOTES)assert.ok(text.includes(clean(quote.text)),`Accessible testimonial: ${quote.name}`);
  for(const phase of content.PROCESS)for(const step of phase.steps)assert.ok(text.includes(clean(step)),`Accessible step: ${step}`);
  for(const id of ['contact-name','contact-email','contact-description'])assert.ok(html.includes(`<label for="${id}"`),`Accessible form label: ${id}`);
  for(const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)){const target=match[1];assert.ok(fs.existsSync(path.join(dist,target.endsWith('/')?target+'index.html':target)),`accessible: broken local link ${target}`)}
  // The landing page is itself plain HTML, so only the store's pages need the link.
  for(const page of PAGES.filter(p=>p.path!=='/')){const file=`${page.path.slice(1)}/index.html`;assert.ok(read(file).includes('href="/accessible/"'),`${file}: links to the accessible version`)}
}
console.log('Verified every route, local link/asset, all services/products/team/FAQ/process/philosophy/testimonials, fullscreen in-world destinations, and the accessible version.');
