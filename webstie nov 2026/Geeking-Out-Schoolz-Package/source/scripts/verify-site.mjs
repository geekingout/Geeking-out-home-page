import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist','client');
const {PAGES,SERVICE_ROUTES,CASE_ROUTES,contentData:content}=await import(path.join(root,'.render/entry-server.js'));
const read=p=>fs.readFileSync(path.join(dist,p),'utf8');
const clean=text=>text.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&#039;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('*','').replace(/\s+/g,' ').trim();
const localTargetsExist=(file,html)=>{for(const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)){const target=match[1];assert.ok(fs.existsSync(path.join(dist,target.endsWith('/')?target+'index.html':target)),`${file}: broken local asset/link ${target}`)}};
// The regular website (2026-12-09): / and every content page are plain HTML with no
// store code, one h1, a skip link and the shared header and footer. Each content
// page also exists inside the optional studio at /studio/<page>/, canonical to it.
for(const page of PAGES){
  const file=page.path==='/'?'index.html':`${page.path.slice(1)}/index.html`;
  const html=read(file);
  assert.ok(html.includes(`<title>${page.doc}</title>`),`${file}: route metadata`);
  assert.ok(clean(html).length>(page.path==='/'?200:600),`${file}: real rendered content`);
  localTargetsExist(file,html);
  if(page.path==='/studio'){assert.ok(html.includes('id="world-shell"'),'studio/index.html: the 3D store');continue}
  assert.ok(!html.includes('id="world-shell"')&&!/three-[\w-]+\.js|walk-scene|site-main|game-shell/.test(html),`${file}: a website page, with no store code`);
  assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,`${file}: exactly one h1`);
  assert.ok(html.includes('href="#main"')&&html.includes('id="main"'),`${file}: a working skip link`);
  assert.ok(html.includes('class="lp-wrap lp-header"')&&html.includes('class="lp-wrap lp-footer"'),`${file}: the shared header and footer`);
  assert.ok(html.includes('href="/studio/"'),`${file}: the footer offers the studio`);
  if(page.path==='/'||page.studio===false)continue;
  const studio=read(`studio/${page.path.slice(1)}/index.html`);
  assert.ok(studio.includes('id="world-shell"')&&studio.includes(`data-initial-panel="${page.key}"`),`studio${page.path}: the page as a panel in the studio`);
  assert.ok(studio.includes(`<link rel="canonical" href="https://geekingout.net${page.path}/"`)&&studio.includes('noindex, follow'),`studio${page.path}: canonical to the page itself, never indexed`);
  localTargetsExist(`studio${page.path}`,studio);
}
const pages={services:clean(read('services/index.html')),products:clean(read('products/index.html')),team:clean(read('team/index.html')),faq:clean(read('faq/index.html')),philosophy:clean(read('philosophy/index.html')),process:clean(read('process/index.html'))};
// Read the exact original content through Vite's render bundle exports.
// The services hub (2026-12-13): a card per service, each linking to its own page, which
// carries a lead form, an FAQ whose structured data matches what it shows, and a breadcrumb.
{
  const hub=read('services/index.html');
  for(const service of content.SERVICES)assert.ok(pages.services.includes(clean(service.title))&&pages.services.includes(clean(service.description)),`Services hub: ${service.title}`);
  const routes=SERVICE_ROUTES;
  assert.equal(routes.length,content.SERVICES.length,'A landing page for every service');
  for(const route of routes){
    const href=`/services/${route.slug}/`,file=`services/${route.slug}/index.html`,html=read(file),text=clean(html);
    assert.ok(hub.includes(`href="${href}"`),`Services hub links to ${href}`);
    assert.ok(read('index.html').includes(`href="${href}"`),`Homepage links to ${href}`);
    assert.ok(!fs.existsSync(path.join(dist,'studio',file)),`${file}: no studio copy`);
    assert.ok(html.includes(`<link rel="canonical" href="https://geekingout.net${href}"`),`${file}: canonical`);
    for(const id of ['site-contact-form','contact-name','contact-email','contact-description','contact-timeline'])assert.ok(html.includes(`id="${id}"`),`${file}: form field ${id}`);
    assert.ok(html.includes('name="interest"')&&html.includes('name="service"'),`${file}: service and interest fields`);
    assert.ok(html.includes('href="#start"')&&html.includes('id="start"'),`${file}: calls to action reach the form`);
    assert.ok(html.includes('aria-label="Breadcrumb"')&&html.includes('href="/services/"'),`${file}: breadcrumb`);
    assert.ok(/<svg class="sm"[^>]*role="img" aria-label="[^"]+"/.test(html),`${file}: described motion art`);
    const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
    const graph=blocks.flatMap(b=>b['@graph']||[b]);
    const faqLd=graph.find(n=>n['@type']==='FAQPage'),svc=graph.find(n=>n['@type']==='Service'),crumbs=graph.find(n=>n['@type']==='BreadcrumbList');
    assert.ok(faqLd&&svc&&crumbs,`${file}: Service, FAQPage and BreadcrumbList data`);
    assert.ok(faqLd.mainEntity.length>=3,`${file}: at least three questions`);
    for(const q of faqLd.mainEntity)assert.ok(text.includes(clean(q.name))&&text.includes(clean(q.acceptedAnswer.text)),`${file}: FAQ data matches the page: ${q.name}`);
    assert.equal(svc.url,`https://geekingout.net${href}`,`${file}: service url`);
    assert.ok(route.doc.length<=66&&route.desc.length<=175,`${route.slug}: title ${route.doc.length} and description ${route.desc.length} fit search results`);
  }
  for(const service of content.SERVICES)assert.ok(hub.includes(`id="${service.tag}"`),`Services hub keeps the #${service.tag} anchor`);
  // Game development (2026-12-21): our own games as playable samples, every picture shipped.
  const games=read('services/game-development/index.html');
  for(const href of ['/studio/','/products/studio/','/arcade/','https://kabonzo.com/','/products/kabonzo/','https://mumu.schoolz.me/','/products/mumu/'])assert.ok(games.includes(`href="${href}"`),`Games page links ${href}`);
  for(const src of games.matchAll(/class="sv-sample-shot"[^>]*><img src="([^"]+)"/g))assert.ok(fs.existsSync(path.join(dist,src[1])),`Games page sample picture ships: ${src[1]}`);
  assert.equal([...games.matchAll(/class="sv-sample"/g)].length,4,'Games page: four samples');
}
// Sunny's own page (2026-12-14): every Sunny link stays on this site, and the page carries
// the lead form and FAQ data that matches what it shows.
{
  const file='sunny/index.html',html=read(file),text=clean(html);
  assert.ok(read('index.html').includes('href="/sunny/"'),'Homepage: Meet Sunny opens /sunny/');
  assert.ok(read('index.html').includes('<a href="/products/agents/">Agents</a>'),'Main menu: Agents');
  assert.ok(read('products/agents/index.html').includes('<a href="/products/agents/" aria-current="page">Agents</a>'),'Main menu: Agents is current on its page');
  { const home=read('index.html'); assert.ok(home.includes('aria-labelledby="lp-agents-title"')&&home.includes('href="/products/agents/"')&&home.includes('href="/concierge/"'),'Homepage: the agents band names all three and opens their case study'); }
  assert.ok(read('services/ai-agents-automation/index.html').includes('href="/sunny/"'),'Agents page: Meet Sunny opens /sunny/');
  for(const page of PAGES){const f=page.path==='/'?'index.html':`${page.path.slice(1)}/index.html`;assert.ok(!read(f).includes('schoolz.me/sunny'),`${f}: Sunny links stay on this site`)}
  assert.ok(!fs.existsSync(path.join(dist,'studio',file)),`${file}: no studio copy`);
  assert.ok(html.includes('<link rel="canonical" href="https://geekingout.net/sunny/"'),`${file}: canonical`);
  for(const id of ['site-contact-form','contact-name','contact-email','contact-description'])assert.ok(html.includes(`id="${id}"`),`${file}: form field ${id}`);
  assert.ok(html.includes('name="interest"')&&html.includes('value="Sunny"'),`${file}: interest and service fields`);
  assert.ok(html.includes('href="#start"')&&html.includes('id="start"'),`${file}: calls to action reach the form`);
  assert.ok(/<svg class="sm"[^>]*role="img" aria-label="[^"]+"/.test(html),`${file}: described motion art`);
  const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const b=JSON.parse(m[1]);return b['@graph']||[b]});
  const faqLd=graph.find(n=>n['@type']==='FAQPage'),app=graph.find(n=>n['@type']==='SoftwareApplication');
  assert.ok(faqLd&&app&&graph.find(n=>n['@type']==='BreadcrumbList'),`${file}: SoftwareApplication, FAQPage and BreadcrumbList data`);
  for(const q of faqLd.mainEntity)assert.ok(text.includes(clean(q.name))&&text.includes(clean(q.acceptedAnswer.text)),`${file}: FAQ data matches the page: ${q.name}`);
  const route=PAGES.find(p=>p.key==='sunny');
  assert.ok(route.doc.length<=66&&route.desc.length<=175,`sunny: title ${route.doc.length} and description ${route.desc.length} fit search results`);
}
// A case study per product (2026-12-14): each products card's "Case study" button opens it,
// and each page carries a breadcrumb, the product's own links and structured data.
{
  const hub=read('products/index.html');
  // Plus one that is no product card: our own agents (2026-12-21), after the eight.
  const extra=CASE_ROUTES.filter(r=>!content.PRODUCTS.some(p=>p.name===r.name));
  assert.deepEqual(extra.map(r=>r.name),['AGENTS','3D STUDIO'],'A case study for every product, plus the agents and the 3D studio');
  const agentsCard={name:'AGENTS',links:[{href:'/concierge/'},{href:'/sunny/'}]},studioCard={name:'3D STUDIO',links:[{href:'/studio/'},{href:'/studio/?tour=1'}]};
  for(const product of [...content.PRODUCTS,agentsCard,studioCard]){
    const route=CASE_ROUTES.find(r=>r.name===product.name);
    assert.ok(route,`${product.name}: a case study route`);
    const href=`/products/${route.slug}/`,file=`products/${route.slug}/index.html`,html=read(file);
    assert.ok(hub.includes(`class="pg-chip pg-chip--solid" href="${href}"`),`Products page: Case study button for ${product.name}`);
    assert.ok(!fs.existsSync(path.join(dist,'studio',file)),`${file}: no studio copy`);
    assert.ok(html.includes(`<link rel="canonical" href="https://geekingout.net${href}"`),`${file}: canonical`);
    assert.ok(html.includes('aria-label="Breadcrumb"')&&html.includes('href="/products/"'),`${file}: breadcrumb`);
    for(const link of product.links)assert.ok(html.includes(`href="${link.href}"`),`${file}: links to ${link.href}`);
    for(const other of CASE_ROUTES.filter(r=>r!==route))assert.ok(html.includes(`href="/products/${other.slug}/"`),`${file}: links to the ${other.slug} case study`);
    const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const b=JSON.parse(m[1]);return b['@graph']||[b]});
    assert.ok(['WebPage','SoftwareApplication','BreadcrumbList'].every(t=>graph.some(n=>n['@type']===t)),`${file}: WebPage, SoftwareApplication and BreadcrumbList data`);
    assert.ok(route.doc.length<=66&&route.desc.length<=175,`${route.slug}: title ${route.doc.length} and description ${route.desc.length} fit search results`);
  }
  // The agents page: a profile per agent, all four live (2026-12-21).
  const agents=read('products/agents/index.html'),agentsText=agents.replace(/<[^>]+>/g,' ');
  for(const name of ['Olivia','Lucia','Sunny','Website assistant'])assert.ok(agents.includes(`>${name}</h3>`),`agents: a profile for ${name}`);
  assert.ok(!/in development|being built|What it will do/i.test(agentsText),'agents: all four read as live');
  assert.ok(agents.includes('class="sm"')&&agents.includes('role="img"'),'agents: the hero art, described');
  assert.ok(hub.includes('aria-labelledby="pg-agents-title"'),'Products page: the agents in a band of their own');
  // The 3D studio (2026-12-21): its own frames of the street, and the same rule about the business.
  const studio=read('products/studio/index.html'),studioText=studio.replace(/<[^>]+>/g,' ');
  assert.ok(studio.includes('src="/images/products/studio-desktop.webp"')&&fs.existsSync(path.join(dist,'images/products/studio-desktop.webp'))&&fs.existsSync(path.join(dist,'images/products/studio-mobile.webp')),'studio: its screenshots ship');
  assert.ok(hub.includes('id="prd-the-studio"'),'Products page: the studio beside the agents');
  for(const bad of [/olivia@/i,/\$\d/,/api key/i,/portal/i,/visitors? a (?:day|month)/i])assert.ok(!bad.test(studioText),`studio: says nothing matching ${bad}`);
  // It describes the engineering, never the business (Victor, 2026-12-21): no mailbox,
  // internal tool, price or account detail.
  for(const bad of [/olivia@/i,/olivia\+/i,/schoolz-hq/i,/web\.app/i,/\$\d/,/invoice #/i,/firestore/i,/api key/i,/portal/i])assert.ok(!bad.test(agentsText),`agents: says nothing matching ${bad}`);
}
for(const product of content.PRODUCTS){assert.ok(pages.products.includes(product.name),product.name);assert.ok(pages.products.includes(clean(product.desc)),`Full product copy: ${product.name}`)}
for(const member of content.TEAM)assert.ok(pages.team.includes(member.name)&&pages.team.includes(member.role),member.name);
for(const faq of content.FAQ)assert.ok(pages.faq.includes(clean(faq.question))&&pages.faq.includes(clean(faq.answer)),faq.question);
for(const item of content.PHILOSOPHY)assert.ok(pages.philosophy.includes(clean(item.description)),item.title);
for(const phase of content.PROCESS)for(const step of phase.steps)assert.ok(pages.process.includes(clean(step)),step);
for(const quote of content.QUOTES)assert.ok(clean(read('testimonials/index.html')).includes(clean(quote.text)),`Testimonial: ${quote.name}`);
// The homepage keeps the design's bands, and each links on to its page.
{
  const html=read('index.html'),text=clean(html);
  assert.ok(html.includes('href="/studio/" data-tour-studio'),'Homepage: Tour Gohattan opens /studio/');
  for(const phrase of ['AI-powered','Human-engineered','Tour Gohattan','Gohattan','Products from our studio',`View all ${content.PRODUCTS.length} products`,'What we build','How we work','What are you working on?','Upper East Side, NYC · Est. 2007'])assert.ok(text.includes(phrase),`Homepage copy: ${phrase}`);
  for(const href of ['/products/','/services/','/process/','/contact/','/about/','/team/'])assert.ok(html.includes(`href="${href}"`),`Homepage links to ${href}`);
  for(const service of content.SERVICES)assert.ok(read('services/index.html').includes(`id="${service.tag}"`),`Services page anchor #${service.tag}`);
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
assert.ok(read('about/index.html').includes('Since 2007')&&read('studio/about/index.html').includes('Since 2007'),'About us is rendered on the website and in the studio');
assert.ok(read('studio/index.html').includes('AI &amp; Software · New York City')&&!read('studio/index.html').includes('VIRTUAL STUDIO'),'Brand uses the AI & Software · New York City tagline (2026-11-14)');
assert.ok(read('index.html').includes('/brand/favicon.png'),'Original company favicon is present');
assert.ok(read('about/index.html').includes('/images/claude-partner-badge.png'),'Supplied partner badge is present');
assert.ok(read('about/index.html').includes('https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh'),'Partner badge links to the supplied credential');
for(const network of content.SOCIAL)assert.ok(read('connect/index.html').includes(network.href.replaceAll('&','&amp;')),`Social link: ${network.label}`);
assert.ok(read('arcade/index.html').includes('site-arcade'),'Arcade destination present');
// The old accessible version redirects home: the website is the plain version now.
assert.ok(read('accessible/index.html').includes("location.replace('/')"),'Accessible URL redirects to the homepage');
for(const id of ['contact-name','contact-email','contact-description'])assert.ok(read('contact/index.html').includes(`<label for="${id}"`),`Contact form label: ${id}`);
assert.ok(read('concierge/index.html').includes('data-concierge'),'The guide is on its page');
assert.ok(!read('studio/index.html').includes('href="/accessible/"'),'The studio links to the website, not the old accessible page');
// Education's page (2026-12-18): reachable from every page's footer, with the lead form and
// structured data that matches what it shows. Its facts about our own products are the case
// studies', so each product it names links to its case study.
{
  const file='education/index.html',html=read(file),text=clean(html);
  assert.ok(read('index.html').includes('href="/education/"'),'Every page links to /education/ from the footer');
  assert.ok(!fs.existsSync(path.join(dist,'studio',file)),`${file}: no studio copy`);
  assert.ok(html.includes('<link rel="canonical" href="https://geekingout.net/education/"'),`${file}: canonical`);
  for(const id of ['site-contact-form','contact-name','contact-email','contact-description'])assert.ok(html.includes(`id="${id}"`),`${file}: form field ${id}`);
  assert.ok(html.includes('name="interest"')&&html.includes('value="Education"'),`${file}: interest and service fields`);
  assert.ok(html.includes('href="#start"')&&html.includes('id="start"'),`${file}: calls to action reach the form`);
  for(const slug of ['schoolz','kabonzo','mumu'])assert.ok(html.includes(`href="/products/${slug}/"`),`${file}: links the ${slug} case study`);
  const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const b=JSON.parse(m[1]);return b['@graph']||[b]});
  const faqLd=graph.find(n=>n['@type']==='FAQPage'),svc=graph.find(n=>n['@type']==='Service');
  assert.ok(faqLd&&svc&&graph.find(n=>n['@type']==='BreadcrumbList'),`${file}: Service, FAQPage and BreadcrumbList data`);
  assert.equal(svc.url,'https://geekingout.net/education/',`${file}: service url`);
  for(const q of faqLd.mainEntity)assert.ok(text.includes(clean(q.name))&&text.includes(clean(q.acceptedAnswer.text)),`${file}: FAQ data matches the page: ${q.name}`);
  const route=PAGES.find(p=>p.key==='education');
  assert.ok(route.doc.length<=66&&route.desc.length<=175,`education: title ${route.doc.length} and description ${route.desc.length} fit search results`);
}
// Search and AI answer engines (2026-12-18): the FAQ page's structured data is the page's
// own questions, the company block names a logo that exists and only profiles the site
// links to, and llms.txt lists every page the sitemap does.
{
  const ld=file=>[...read(file).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const b=JSON.parse(m[1]);return b['@graph']||[b]});
  const faqLd=ld('faq/index.html').find(n=>n['@type']==='FAQPage');
  assert.ok(faqLd&&ld('faq/index.html').find(n=>n['@type']==='BreadcrumbList'),'faq/index.html: FAQPage and BreadcrumbList data');
  assert.equal(faqLd.mainEntity.length,content.FAQ.length,'faq/index.html: a data entry for every question');
  for(const q of faqLd.mainEntity)assert.ok(pages.faq.includes(clean(q.name))&&pages.faq.includes(clean(q.acceptedAnswer.text)),`faq/index.html: FAQ data matches the page: ${q.name}`);
  for(const file of ['index.html','studio/index.html']){
    const org=ld(file).find(n=>n['@type']==='Organization');
    assert.ok(org&&org.description&&org.sameAs.length>=3,`${file}: the company block has a description and profiles`);
    assert.ok(fs.existsSync(path.join(dist,new URL(org.logo).pathname)),`${file}: the company logo file exists`);
    for(const profile of org.sameAs)assert.ok(content.SOCIAL.some(link=>link.href===profile),`${file}: ${profile} is a profile the site links to`);
  }
  const llms=read('llms.txt');
  assert.ok(llms.startsWith('# Geeking Out\n\n> '),'llms.txt: a title and a summary');
  for(const page of PAGES.filter(p=>!p.noIndex&&p.path!=='/'))assert.ok(llms.includes(`](https://geekingout.net${page.path}/): ${page.desc}`),`llms.txt lists ${page.path}/ with its description`);
  for(const page of PAGES.filter(p=>p.noIndex))assert.ok(!llms.includes(`${page.path}/)`),`llms.txt leaves out ${page.path}/`);
}
console.log('Verified every page of the website and its studio panel, local links and assets, and all services/products/team/FAQ/process/philosophy/testimonials copy.');
