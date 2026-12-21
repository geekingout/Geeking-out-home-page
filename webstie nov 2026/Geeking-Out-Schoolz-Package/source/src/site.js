import './site.css';
import './product-shots.css';
import { productShot } from './product-shots.js';
import { renderGameShell, mountGameShell } from './game-shell.js';
import { panelFromURL } from './game-routes.js';
import { renderSpecialPanel, specialPanelMeta } from './store-panels.js';
import { renderConcierge, mountConcierge } from './concierge.js';
import { studioArtwork, studioDirectory, processArtwork, serviceGlyph } from './studio.js';
import { FOUNDED, PHONE_DISPLAY, PHONE_TEL, WHATSAPP, EMAIL, HOME_SERVICES, SERVICES, PRODUCTS, TEAM, QUOTES, PHILOSOPHY, PROCESS, FAQ, SOCIAL, TERMS, PRIVACY } from './content.ts';
import { validateContact, sendLead } from './lead.js';
import { mountServiceScreen } from './service-screen.js';
import { markSVG } from './brand.js';
import './panels-extra.css';

const e = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const rich = value => e(value).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const pad = value => String(value).padStart(2, '0');
const arrow = '<span aria-hidden="true">↗︎</span>';
const routePath = name => name === 'home' ? '/' : `/${name}/`;
const navItems = [['home','Home'],['services','Services'],['products','Our products'],['team','The team'],['process','How we work']];
export const siteRoutes = ['/', '/services/', '/products/', '/philosophy/', '/team/', '/process/', '/faq/', '/arcade/', '/contact/', '/terms/', '/privacy/', '/about/', '/testimonials/', '/connect/', '/concierge/'];

const eyebrow = (text, number = '') => `<div class="site-eyebrow">${number ? `<span class="section-number">${e(number)}</span>` : '<span class="site-dot" aria-hidden="true"></span>'}${e(text)}</div>`;
const sectionHead = (eyebrowText, heading, detail = '', number = '') => `<div class="section-heading"><div>${eyebrow(eyebrowText, number)}<h2>${heading}</h2></div>${detail ? `<p>${detail}</p>` : ''}</div>`;
const externalLinks = product => product.links.map(link => `<a href="${e(link.href)}" target="_blank" rel="noopener noreferrer" class="site-inline-link">${e(link.label)} ${arrow}</a>`).join('');

function header(path) {
  return `<a class="skip-content" href="#main-content">Skip to content</a><header class="site-header"><div class="site-header-inner"><a class="site-brand" href="/" aria-label="Geeking Out, home"><span class="site-brand-mark">${markSVG(28)}</span><span>GEEKING OUT<small>A LITTLE CURIOUS. A LOT CAPABLE.</small></span></a><nav class="desktop-nav" aria-label="Main navigation">${navItems.map(([key,label])=>`<a href="${routePath(key)}"${path===key?' aria-current="page"':''}>${label}</a>`).join('')}</nav><div class="site-header-actions"><button class="site-theme-toggle" id="site-theme-toggle" type="button" aria-label="Switch to daylight mode" title="Switch to daylight mode" aria-pressed="true"><span data-theme-icon aria-hidden="true">☾</span></button><a href="/contact/" class="site-button site-button-orange site-header-cta">Let’s talk ${arrow}</a><button class="site-menu-toggle" id="site-menu-toggle" aria-controls="site-mobile-nav" aria-expanded="false" aria-label="Open navigation"><span></span><span></span></button></div></div><nav id="site-mobile-nav" class="site-mobile-nav" aria-label="Mobile navigation" hidden>${[...navItems,['philosophy','Our philosophy'],['faq','Questions & answers'],['arcade','The arcade'],['contact','Start a project']].map(([key,label])=>`<a href="${routePath(key)}"${path===key?' aria-current="page"':''}>${label}${arrow}</a>`).join('')}</nav></header>`;
}

function hero() {
  return `<section id="home" class="hero hero-world"><div class="hero-copy">${eyebrow(`Est. ${FOUNDED} · Upper East Side, NYC`)}<h1>AI-powered.<br><span>Human-engineered.</span></h1><p>We build automations, AI agents, and custom software for businesses in New York and beyond — connected to the tools your team already uses.</p><div class="hero-footnote"><span class="site-dot" aria-hidden="true"></span> REAL PEOPLE. GOOD IDEAS. THINGS THAT WORK.</div></div><div id="hero-visual" class="hero-visual" aria-label="Explore Geeking Out’s NYC-inspired 3D store"></div></section><div class="hero-stats" aria-label="Geeking Out in numbers"><div><strong>2007</strong><span>founded in NYC</span></div><div><strong>500<span>+</span></strong><span>websites launched</span></div><div><strong>100<span>+</span></strong><span>web apps built</span></div><div><strong>60<span>+</span></strong><span>mobile apps shipped</span></div><div><strong>3M<span>+</span></strong><span>active users across our apps</span></div></div>`;
}

function servicesSection(isPage = false) {
  const aside=`<div class="services-aside visual-aside"><figure class="service-screen" aria-hidden="true"><span class="service-screen-bezel"><canvas width="1024" height="600"></canvas></span><span class="service-screen-stand"></span></figure><p>From the repetitive task to the next big thing. This is where the pieces come together.</p><div class="service-topics">${HOME_SERVICES.map(s=>`<span>${e(s.name)}</span>`).join('')}</div><a class="site-inline-link" href="/contact/">Find your starting point ${arrow}</a></div>`;
  return `<section class="site-section services-section visual-services" id="services">${isPage?'':sectionHead('What we do', 'A little less friction.<br>A lot more <em>possible.</em>', 'Your one-stop-shop for everything AI & software.', '01')}<div class="services-layout">${aside}<div class="service-list">${SERVICES.map((service,index)=>`<details class="service-row"><summary>${serviceGlyph(index)}<span class="service-num">${pad(index+1)}</span><div><h3>${e(service.title)}</h3><p>${e(service.description)}</p></div><span class="details-plus" aria-hidden="true">+</span></summary><div class="service-expanded"><p>${rich(service.explanation)}</p><a class="site-inline-link" data-service="${e(service.title)}" href="/contact/">Discuss this service ${arrow}</a></div></details>`).join('')}</div></div></section>`;
}

// Real screenshots in CSS-drawn device frames. The desktop shot scrolls inside the laptop
// screen; --shot-shift is how far (as % of the image's own height) it travels so its foot
// lands on the screen's foot. The screen is 16:10, so its height is 0.625 of its width.
function productLive(p, index, shot) {
  const [w, h] = shot.desktopSize;
  const shift = Math.max(0, (1 - (0.625 * w) / h) * 100).toFixed(2);
  const phone = shot.mobile ? `<div class="product-phone"><div class="product-phone-screen"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="${e(p.name)} website on a phone" loading="lazy" decoding="async"></div></div>` : '';
  return `<div class="product-art product-art-${index} product-art--live${shot.mobile ? '' : ' product-art--no-phone'}" style="--product-accent:${e(p.color)};--shot-shift:-${shift}%"><div class="product-art-top"><span>${e(p.category)}</span><span aria-hidden="true">↗︎</span></div><div class="product-devices"><div class="product-laptop"><div class="product-laptop-screen"><div class="product-browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${e(p.domain)}</span></div><div class="product-laptop-view"><img class="product-scroll" src="${e(shot.desktop)}" width="${w}" height="${h}" alt="${e(p.name)} website on a laptop" loading="lazy" decoding="async"></div></div><div class="product-laptop-base" aria-hidden="true"></div></div>${phone}</div><div class="product-art-bottom"><span class="product-live-dot" aria-hidden="true"></span>${e(p.domain)}<span>LIVE SITE</span></div></div>`;
}

function productArt(index) {
  const p=PRODUCTS[index];
  const shot=productShot(p.name);
  if(shot) return productLive(p, index, shot);
  const previews=[
    `<div class="agent-orbit"><span class="orbit-ring orbit-ring-one"></span><span class="orbit-ring orbit-ring-two"></span><span class="orbit-node node-one">CRM</span><span class="orbit-node node-two">SLACK</span><span class="orbit-node node-three">DATA</span><span class="orbit-node node-four">AGENTS</span><strong>c/</strong></div>`,
    `<div class="mini-app schoolz-preview"><div class="mini-app-bar"><span>SCHOOLZ</span><i></i><i></i><i></i></div><div class="schoolz-layout"><div class="schoolz-sidebar"><b>S</b><span>Overview</span><span>School website</span><span>Mobile app</span><span>Content</span></div><div class="schoolz-main"><span class="mini-overline">YOUR SCHOOL, CONNECTED.</span><strong>A good day<br>to learn.</strong><div class="schoolz-tiles"><span>Website<br><b>↗︎</b></span><span>Mobile<br><b>↗︎</b></span><span>CMS<br><b>↗︎</b></span></div><i></i><i></i><i></i></div></div></div>`,
    `<div class="mini-app loomino-preview"><div class="mini-app-bar"><span>LOOMINO.AI</span><i></i><i></i><i></i></div><div class="loomino-main"><span class="mini-overline">YOUR WORDS. YOUR WEBSITE.</span><div class="loomino-request"><span>→</span>Update the homepage headline.</div><div class="loomino-page"><span>YOUR NEXT<br><em>BIG THING.</em></span><i></i><i></i><b>Let’s make it happen ↗︎</b></div><div class="loomino-done"><span>✓</span> Ready to review</div></div></div>`,
    `<div class="audio-preview"><span class="audio-title">STAFFY.IO · ON THE APP STORE</span><strong>Make music.<br>Together.</strong><div class="audio-wave" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--bar:${22+Math.round(Math.abs(Math.sin(i*.71))*65)}%"></i>`).join('')}</div><div class="audio-player"><span>♫</span><div><b>Projects, takes & shared ideas</b><small>MUSIC COLLABORATION · NOW ON iOS</small></div><span>↗︎</span></div></div>`,
    `<div class="kabonzo-preview"><div class="kabonzo-top"><strong>KABONZO</strong><span>LET’S PLAY.</span></div><div class="quiz-screen"><span class="mini-overline">A CLASSROOM FULL OF POSSIBILITY</span><strong>Make every<br>lesson a game.</strong><div class="quiz-answers"><span><i>◆</i> Discover</span><span><i>●</i> Learn</span><span><i>▲</i> Play</span><span><i>■</i> Repeat</span></div></div></div>`,
    `<div class="ues-preview"><div class="ues-map" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><b>GO</b><span>●</span><em>●</em></div><div class="ues-phone"><span>UESDAD</span><strong>Your people.<br>Your neighborhood.</strong><div><i>↔</i> Connect & trade</div><div><i>⌖</i> Discover local perks</div><div><i>✓</i> A vetted community</div></div></div>`,
    `<div class="mini-app dog-preview"><div class="mini-app-bar"><span>DOG KITCHEN</span><i></i><i></i><i></i></div><div class="dog-main"><span class="mini-overline">THE INFRASTRUCTURE FOR YOUR NEXT IDEA</span><strong>Less searching.<br>More shipping.</strong><div class="dog-resources"><span><i>⌘</i>Resources</span><span><i>▥</i>Data</span><span><i>✳</i>Intelligence</span></div><div class="dog-search">Explore your building blocks <span>↗︎</span></div></div></div>`,
    `<div class="mini-app dog-preview" style="background:#242832;color:#f6dccb;border-color:#59616e"><div class="mini-app-bar" style="border-color:#59616e"><span>MUMU</span><i></i><i></i><i></i></div><div class="dog-main"><span class="mini-overline" style="color:#c6cbd2">LITTLE DISCOVERIES. EVERY DAY.</span><strong>Words. Music.<br>A world of color.</strong><div class="dog-resources"><span style="background:#343b47;color:#f6dccb"><i style="color:#ff5a1f">Aa</i>Words</span><span style="background:#343b47;color:#f6dccb"><i style="color:#ff5a1f">♫</i>Music</span><span style="background:#343b47;color:#f6dccb"><i style="color:#ff5a1f">✎</i>Drawing</span></div><div class="dog-search" style="border-color:#59616e;color:#c6cbd2">Learn a little. Play a lot. <span>↗︎</span></div></div></div>`,
  ];
  return `<div class="product-art product-art-${index}"${index===7?' style="background:#303744;color:#f6dccb"':''} aria-label="${e(p.name)} illustrative product view"><div class="product-art-top"><span>${e(p.category)}</span><span aria-hidden="true">↗︎</span></div>${previews[index]}<div class="product-art-bottom">${e(p.domain)}<span>ILLUSTRATIVE PRODUCT VIEW</span></div></div>`;
}

function productsSection(isPage = false) {
  return `<section class="site-section products-section" id="products">${isPage?'':sectionHead('Made here. Out in the world.', 'We build things.<br><em>And stand behind them.</em>', 'A showcase of excellence. We build scalable, agentic, and beautiful software that powers businesses.', '02')}<div class="product-tabs" role="tablist" aria-label="Explore our ${PRODUCTS.length} products">${PRODUCTS.map((p,i)=>`<button class="product-tab${i===0?' is-active':''}" role="tab" id="product-tab-${i}" aria-controls="product-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?'0':'-1'}" data-product="${i}"><span>${pad(i+1)}</span>${e(p.name)}</button>`).join('')}</div><div class="product-panels">${PRODUCTS.map((p,i)=>`<article class="product-panel" id="product-panel-${i}" role="tabpanel" aria-labelledby="product-tab-${i}"${i===0?'':' hidden'}>${productArt(i)}<div class="product-story"><span class="site-eyebrow"><span class="site-dot" aria-hidden="true"></span>${e(p.category)}</span><h3>${e(p.name)}</h3><p class="product-outcome">${e(p.outcome)}</p><p class="product-desc">${e(p.desc)}</p><div class="product-links">${externalLinks(p)}</div><div class="product-counter"><span>${pad(i+1)} / ${pad(PRODUCTS.length)}</span><span>AN IDEA, MADE REAL.</span></div></div></article>`).join('')}</div></section>`;
}

function aboutSection() {
  return `<section class="site-section about-section studio-about" id="about">${studioArtwork('studio')}<div class="about-copy">${eyebrow('Since 2007')}<h2>Let’s build something<br>people <em>love to use.</em></h2><p>Since 2007, Geeking Out has helped businesses turn ambitious ideas into reliable, scalable digital products.</p><p>Our in-house team brings strategy, design, engineering, data, and AI together under one roof. Whether you need a high-performing website, a secure web platform, a mobile app, or intelligent agents that streamline your operations, you’ll work directly with the people building it.</p><p>From the first idea to launch—and every improvement that follows—we’re here to help you move faster, reduce complexity, and create technology that delivers real results.</p><a href="/philosophy/" class="site-inline-link">How we think ${arrow}</a><div class="about-facts"><div><strong>19<span>+</span></strong><p>Years building and supporting<br>production software</p></div><div><strong>${PRODUCTS.length}</strong><p>Products of our own<br>and ideas taking shape</p></div><div><strong>20<span>+</span></strong><p>Industries served</p></div></div></div></section>`;
}

function philosophySection(isPage = false) {
  return `<section class="site-section philosophy-section" id="philosophy">${isPage?'':sectionHead('How we think', 'Good work starts<br>with <em>good questions.</em>', '', '03')}<div class="philosophy-grid">${PHILOSOPHY.map(p=>`<article><span class="philosophy-number">${e(p.number)}</span><h3>${e(p.title)}</h3><p>${e(p.description)}</p></article>`).join('')}</div></section>`;
}

function teamSection(isPage = false) {
  return `<section class="site-section team-section" id="team">${isPage?'':sectionHead('The people behind the possibilities', 'Friendly faces.<br><em>Expert minds.</em>', 'We’re easy to work with. Meet the in-house engineers, product, marketing and accounts team behind Geeking Out.','04')}<div class="team-cards">${TEAM.map((person,index)=>`<article class="team-card" style="--person:${e(person.color)};--person-ink:${e(person.ink)}"><div class="team-card-portrait">${person.photo?`<img src="${e(person.photo)}" alt="${e(person.name)}" width="480" height="600" loading="lazy" decoding="async">`:`<span aria-hidden="true">${e(person.name.slice(0,1))}</span>`}<i aria-hidden="true">${pad(index+1)}</i></div><div class="team-card-copy"><h3>${e(person.name)}</h3><p>${e(person.role)}</p>${person.bio?`<p class="team-card-bio">${e(person.bio)}</p>`:''}${person.linkedin?`<a href="${e(person.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗︎</span><span class="visually-hidden"> for ${e(person.name)}</span></a>`:''}</div></article>`).join('')}</div></section>`;
}

function processSection(isPage = false) {
  return `<section class="site-section process-section" id="process">${isPage?'':sectionHead('How it happens', 'From “what if”<br>to <em>“there it is.”</em>', 'A clear process. A team you can reach. Progress you can see.','05')}${processArtwork()}<div class="process-grid">${PROCESS.map((phase,i)=>`<article class="process-phase"><span class="phase-letter" aria-hidden="true">${e(phase.letter)}</span><div>${eyebrow(`Phase ${phase.letter}`)}<h3>${i===0?'Discovery &<br>Strategy':'Development &<br>Delivery'}</h3><ol>${phase.steps.map((s,j)=>`<li><span>${pad(j+1)}</span>${e(s)}</li>`).join('')}</ol></div></article>`).join('')}</div><div class="process-end"><span class="site-dot" aria-hidden="true"></span><p>Not sure what is worth building? Start with an <a href="/services/" class="site-inline-link">AI Audit & Strategy Sprint ${arrow}</a></p></div></section>`;
}

function testimonialsSection() {
  const start=6;
  return `<section class="site-section testimonial-section" id="testimonials"><div class="testimonial-heading">${eyebrow('Receipts, not promises')}<h2>Good people.<br><em>Good words.</em></h2><div class="quote-controls"><button class="quote-arrow" id="quote-prev" aria-label="Previous testimonial">←</button><span id="quote-count">${pad(start+1)} / ${pad(QUOTES.length)}</span><button class="quote-arrow" id="quote-next" aria-label="Next testimonial">→</button></div></div><div class="testimonials" aria-live="polite">${QUOTES.map((q,i)=>`<figure class="testimonial" data-quote="${i}"${i===start?'':' hidden'}><span class="quote-mark" aria-hidden="true">“</span><blockquote>${e(q.text)}</blockquote><figcaption><strong>${e(q.name)}</strong><span>${e(q.org)}</span></figcaption></figure>`).join('')}</div></section>`;
}

function faqSection(isPage = false) {
  return `<section class="site-section faq-section" id="faq">${isPage?'':sectionHead('Before you ask', 'A few things<br>you might be <em>wondering.</em>', 'Answers to what we get asked most. If yours isn’t here, ask us directly.','06')}<div class="faq-list">${FAQ.map((item,index)=>`<details class="faq-item"><summary><span>${pad(index+1)}</span><h3>${e(item.question)}</h3><span class="details-plus" aria-hidden="true">+</span></summary><div><p>${rich(item.answer)}</p></div></details>`).join('')}</div></section>`;
}

function arcadeSection(isPage = false) {
  return isPage ? `<section class="site-section arcade-page"><div id="site-arcade"></div><noscript><p>The arcade games need JavaScript. Explore our <a href="/products/">products</a> or <a href="/contact/">start a project</a>.</p></noscript></section>` : `<section class="site-section arcade-teaser"><div>${eyebrow('A little off the clock')}<h2>Good ideas need<br><em>a little play.</em></h2><p>Breakout, Snake, Asteroids, and Invaders. Four classics, rebuilt from scratch. Take a minute. We’ll be here.</p><a href="/arcade/" class="site-button site-button-ink">Visit the arcade <span aria-hidden="true">→</span></a></div><a href="/arcade/" class="arcade-sign" aria-label="Play the Geeking Out arcade"><div class="arcade-marquee">GEEKING OUT<br><strong>ARCADE</strong></div><div class="arcade-screen" aria-hidden="true"><div class="arcade-bricks">${Array.from({length:24},(_,i)=>`<i style="--brick:${i%4}"></i>`).join('')}</div><span class="arcade-ball"></span><span class="arcade-paddle"></span><small>INSERT CURIOSITY</small></div><div class="arcade-console"><i></i><span></span><span></span></div></a></section>`;
}

// One form, two doors: the "Start a project" page and the Connect page. The
// dialog holds one panel at a time, so the fixed ids never meet twice.
const contactForm=()=>`<form id="site-contact-form" novalidate><div class="contact-field-pair"><div class="contact-field"><label for="contact-name">Your name <span>*</span></label><input id="contact-name" name="name" autocomplete="name" maxlength="120" required aria-describedby="contact-name-error"><span id="contact-name-error" class="field-error"></span></div><div class="contact-field"><label for="contact-email">Email address <span>*</span></label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required aria-describedby="contact-email-error"><span id="contact-email-error" class="field-error"></span></div></div><div class="contact-field"><label for="contact-organization">Organization <small>Optional</small></label><input id="contact-organization" name="organization" autocomplete="organization" maxlength="200"></div><div class="contact-field"><label for="contact-description">What are you working on? <span>*</span></label><textarea id="contact-description" name="description" rows="6" maxlength="5000" placeholder="An idea, a workflow that needs fixing, or something you wish existed…" required aria-describedby="contact-description-error"></textarea><span id="contact-description-error" class="field-error"></span></div><div class="contact-honeypot" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div><p class="contact-privacy">Your details stay yours. Read our <a href="/privacy/">privacy policy</a>.</p><div id="contact-status" class="contact-status" aria-live="polite"></div><button type="submit" id="contact-submit" class="site-button site-button-orange">Launch project ${arrow}</button></form>`;

function contactSection(isPage = false) {
  if(!isPage)return `<section class="contact-banner" id="contact"><div>${eyebrow('The front counter')}<h2>Got a “what if”?<br><em>Let’s make it happen.</em></h2><p>Tell us what you’re working on. We’ll help you identify the smartest path forward—whether you’re launching something new, modernizing an existing product, or exploring what AI can do for your business.</p><a class="site-button site-button-ink" href="/contact/">Let’s talk about your project ${arrow}</a></div><span class="contact-banner-mark" aria-hidden="true">g/</span></section>`;
  return `<section class="site-section contact-section"><div class="contact-context">${eyebrow('What happens next')}<ol><li><span>01</span><div><h2>We read it.</h2><p>A person, the same day.</p></div></li><li><span>02</span><div><h2>We reply.</h2><p>With questions if we have them, a rough shape if we don’t.</p></div></li><li><span>03</span><div><h2>We talk.</h2><p>A short call to find the smartest path forward.</p></div></li></ol><div class="contact-direct"><p>Prefer a conversation?</p><a href="mailto:${EMAIL}">${EMAIL} ${arrow}</a><a href="${PHONE_TEL}">${PHONE_DISPLAY} ${arrow}</a><a href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Say hello on WhatsApp ${arrow}</a><span>UPPER EAST SIDE · NEW YORK CITY</span></div></div><div class="contact-form-area">${contactForm()}</div></section>`;
}

const pageIntros={
  services:['What we do','Your next big thing.<br><em>Our kind of thing.</em>','Your one-stop-shop for everything AI & software.'],
  products:[`${PRODUCTS.length} products of our own`,'Ideas take shape.<br><em>Explore the work.</em>','Discover our own software, from products you can use today to new ideas in development.'],
  philosophy:['How we think','Solve the right<br><em>problem.</em>','Curiosity first. Clear communication throughout. Technology that earns its place.'],
  team:['Who you work with','Friendly faces.<br><em>Expert minds.</em>','We’re easy to work with. Meet the people behind Geeking Out.'],
  process:['How a project runs','A clear path<br>from <em>idea to launch.</em>','Specifications, prototypes, estimates, development, deployment, and the work that comes after.'],
  faq:['Before you ask · 10 answers','Any<br><em>questions?</em>','Answers to what we get asked most. If yours isn’t here, ask us directly.'],
  arcade:['Off the clock · 4 games','The<br><em>arcade.</em>','Take a quick break with Breakout, Snake, Asteroids, and Invaders. Choose a game and play with your keyboard or the touch controls.'],
  concierge:['A friendly hand','Ask Olivia',''],
  contact:['The front counter','Start your<br><em>project.</em>','Describe your idea, and we’ll get in touch.'],
  terms:['The details','Terms of<br><em>service.</em>','The terms for using geekingout.net.'],
  privacy:['Your information','Privacy<br><em>policy.</em>','How we collect, use, and protect your information.'],
  '404':['Looks like a wrong turn','This door<br><em>doesn’t open.</em>','The page you’re looking for isn’t here. Let’s head back to the shop.'],
};
function pageIntro(path){const intro=pageIntros[path]||pageIntros['404'];return `<section class="site-page-intro"><div>${eyebrow(intro[0])}<h1>${intro[1]}</h1></div><div><p>${intro[2]}</p>${path==='contact'?`<a class="site-inline-link" href="mailto:${EMAIL}">${EMAIL} ${arrow}</a>`:path==='404'?'<a class="site-button site-button-orange" href="/">Back to home →</a>':''}</div><span class="intro-mark" aria-hidden="true">${markSVG(90)}</span></section>`}

function footer(){return `<footer class="site-footer"><div class="footer-top"><a class="site-brand" href="/" aria-label="Geeking Out, home"><span class="site-brand-mark">${markSVG(28)}</span><span>GEEKING OUT<small>DIGITAL AGENCY · EST. 2007</small></span></a><div class="footer-contact"><span>MADE ON THE UPPER EAST SIDE, NYC.<br>BUILT FOR WHEREVER YOU ARE.</span><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${PHONE_TEL}">${PHONE_DISPLAY}</a><a href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">WhatsApp ${arrow}</a></div><nav aria-label="Footer navigation"><span>EXPLORE</span>${[['home','Home'],['services','Services'],['products','Products'],['philosophy','Philosophy'],['team','Team'],['process','Process'],['faq','FAQ'],['arcade','Arcade'],['contact','Start a project']].map(([key,label])=>`<a href="${routePath(key)}">${label}</a>`).join('')}</nav><nav class="footer-social" aria-label="Social links"><span>ELSEWHERE</span>${SOCIAL.filter(s=>s.label!=='WhatsApp').map(s=>`<a href="${e(s.href)}" target="_blank" rel="noopener noreferrer">${e(s.label)} ${arrow}</a>`).join('')}</nav></div><div class="footer-wordmark" aria-hidden="true">GEEKING OUT<span>®</span></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} Geeking Out, LLC. Made with curiosity in NYC.</span><div><a href="/terms/">Terms of service</a><a href="/privacy/">Privacy policy</a><button id="site-back-top">Back to top ↑</button></div></div><div class="site-asset-credits">3D people: <a href="https://github.com/aws-samples/amazon-sumerian-hosts" target="_blank" rel="noopener noreferrer">Amazon Sumerian Hosts</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · <a href="/models/STAFF-ASSET-LICENSE.txt" target="_blank" rel="noopener noreferrer">Model credits & modifications</a></div></footer>`}

const connectForm=()=>`<section class="store-panel store-connect-form" aria-labelledby="connect-form-title">${eyebrow('Or write to us here')}<h2 id="connect-form-title">Tell us what you’re working on.</h2><p>A person reads it the same day.</p><div class="contact-form-area">${contactForm()}</div></section>`;

export function renderPanelDefinition(key){
  if(key==='concierge')return {title:'Ask Olivia',kicker:'A FRIENDLY HAND',desc:'',html:renderConcierge()};
  if(specialPanelMeta[key])return {...specialPanelMeta[key],desc:'',html:renderSpecialPanel(key)+(key==='social'?connectForm():'')};
  const sections={services:()=>servicesSection(true),products:()=>productsSection(true),philosophy:()=>aboutSection()+philosophySection(true),team:()=>teamSection(true),process:()=>processSection(true),faq:()=>faqSection(true),arcade:()=>arcadeSection(true),contact:()=>contactSection(true),terms:()=>`<article class="site-section legal-copy">${e(TERMS)}</article>`,privacy:()=>`<article class="site-section legal-copy">${e(PRIVACY)}</article>`};
  const names={services:'Services',products:'Our products',philosophy:'How we think',team:'The team',process:'From idea to launch',faq:'A few good questions',arcade:'The arcade',contact:'Start a project',terms:'Terms of service',privacy:'Privacy policy'};
  const intro=pageIntros[key]||pageIntros['404'];
  return {title:names[key]||'A different door.',kicker:intro[0],desc:intro[2],html:sections[key]?.()||'<section class="site-section"><p>That destination is not in this store.</p><a class="site-button site-button-orange" href="/studio/">Back to the store →</a></section>'};
}

export function renderSite(pathname='/'){
  return renderGameShell(panelFromURL(pathname),renderPanelDefinition);
}

function initProductTabs(){
  const tabs=[...document.querySelectorAll('[data-product]')];
  const choose=index=>{tabs.forEach((tab,i)=>{const active=i===index;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;document.getElementById(`product-panel-${i}`).hidden=!active});};
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>choose(index));
    tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();choose(next);tabs[next].focus();tabs[next].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})});
  });
}

function initQuotes(){
  const quotes=[...document.querySelectorAll('[data-quote]')];if(!quotes.length)return;let index=6;
  const change=amount=>{quotes[index].hidden=true;index=(index+amount+quotes.length)%quotes.length;quotes[index].hidden=false;document.getElementById('quote-count').textContent=`${pad(index+1)} / ${pad(quotes.length)}`};
  document.getElementById('quote-prev')?.addEventListener('click',()=>change(-1));document.getElementById('quote-next')?.addEventListener('click',()=>change(1));
}

// Lead sending lives in lead.js so the website can share it without
// loading the store shell; re-exported here for the build's entry-server.
export { LEAD_ENDPOINT, LEAD_FORM_ID, validateContact, sendLead } from './lead.js';

function initContact(){
  const form=document.getElementById('site-contact-form');if(!form)return;
  const openedAt=Date.now();const submissionId=crypto.randomUUID?.()||`${openedAt.toString(36)}-${Math.random().toString(36).slice(2)}`;let sending=false;
  try{const service=sessionStorage.getItem('geeking-out-service');if(service){form.elements.description.value=`I’d like to discuss ${service}. `;sessionStorage.removeItem('geeking-out-service')}}catch{}
  const status=document.getElementById('contact-status'),button=document.getElementById('contact-submit');
  const showErrors=errors=>{for(const field of ['name','email','description']){const input=form.elements[field],message=document.getElementById(`contact-${field}-error`);input.setAttribute('aria-invalid',String(!!errors[field]));message.textContent=errors[field]||'';}};
  for(const field of ['name','email','description'])form.elements[field].addEventListener('input',()=>{form.elements[field].removeAttribute('aria-invalid');document.getElementById(`contact-${field}-error`).textContent=''});
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(sending)return;
    const data=Object.fromEntries(new FormData(form));const errors=validateContact(data);showErrors(errors);
    if(Object.keys(errors).length){status.textContent='Please check the highlighted fields.';status.setAttribute('role','alert');form.elements[Object.keys(errors)[0]].focus();return}
    sending=true;button.disabled=true;button.textContent='Sending…';status.textContent='';status.removeAttribute('role');
    try{
      const result=await sendLead({source:'Contact Form',name:data.name.trim(),email:data.email.trim(),organization:data.organization.trim(),description:data.description.trim(),submissionId,elapsedMs:Date.now()-openedAt,website:data.website});
      if(result.ok){form.innerHTML=`<div class="contact-success" role="status"><span class="contact-success-check" aria-hidden="true">✓</span>${eyebrow('Received')}<h2>You’re all set.</h2><p>Thanks ${e(data.name.trim().split(' ')[0])} — we’ve got your project details and we’ll be in touch shortly.</p><a class="site-button site-button-ink" href="/">Back to home ${arrow}</a></div>`;return}
      if(result.code==='validation'&&result.fields){const fields={...result.fields};if(fields.projectDescription)fields.description=fields.projectDescription;showErrors(fields)}
      throw new Error(result.error||'We couldn’t save your message just now. Your details are still here, so check your connection and try again.');
    }catch(error){status.setAttribute('role','alert');status.innerHTML=`${e(error.name==='AbortError'?'The request took too long. Your details are still here; please try again.':error.message||'We couldn’t save your message just now.')} You can also email <a href="mailto:${EMAIL}">${EMAIL}</a>.`;button.innerHTML=`Try again ${arrow}`;}
    finally{sending=false;button.disabled=false;}
  });
}

function bindPanelFeatures(host){
  initProductTabs();initContact();
  const destroyServiceScreen=mountServiceScreen(host);
  let disposed=false,destroyArcade=()=>{};
  const destroyConcierge=mountConcierge(host);
  const arcade=host.querySelector('#site-arcade');
  // A deploy renames the arcade chunk and removes the old file, so a page
  // opened before the deploy can't fetch it. Reload once to pick up the new
  // build; the session flag stops a genuinely broken chunk from looping.
  if(arcade)import('./arcade.js').then(({mountArcade})=>{try{sessionStorage.removeItem('go-arcade-reloaded')}catch{}if(!disposed&&arcade.isConnected)destroyArcade=mountArcade(arcade)}).catch(()=>{let reloaded=false;try{reloaded=sessionStorage.getItem('go-arcade-reloaded')==='1';if(!reloaded)sessionStorage.setItem('go-arcade-reloaded','1')}catch{reloaded=true}if(!reloaded){location.reload();return}if(!disposed)arcade.innerHTML='<p>The arcade could not open. Explore our <a href="/products/">products</a> or <a href="/contact/">start a project</a>.</p>'});
  return()=>{disposed=true;destroyArcade();destroyConcierge();destroyServiceScreen()};
}
export function mountSite(){
  const app=document.getElementById('app');if(!app)return;
  if(!app.children.length)app.innerHTML=renderSite(location.pathname);
  app.dataset.path=location.pathname;
  mountGameShell({renderPanel:renderPanelDefinition,bindFeatures:bindPanelFeatures});
  return app;
}
