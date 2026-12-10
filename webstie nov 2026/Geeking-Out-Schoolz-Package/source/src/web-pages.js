// Every page of the regular website except the homepage (2026-12-09), in the
// "Homepage — warm tonal" style. Copy comes from content.ts verbatim; the page
// headings reuse the lines the store's panels carried. Rendered to static HTML at
// build time; web-main.js adds the menu, the contact form, the guide and the arcade.
import { FOUNDED, PHONE_DISPLAY, PHONE_TEL, WHATSAPP, EMAIL, SERVICES, PRODUCTS, TEAM, QUOTES, PHILOSOPHY, PROCESS, FAQ, SOCIAL, TERMS, PRIVACY } from './content.ts';
import { productShot } from './product-shots.js';
import { renderConcierge } from './concierge.js';
import { e, pad, newTab, mark, icon, dots, siteHeader, siteFooter, pageHead, ctaBand } from './web-chrome.js';

const external = (href, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}</a>`;
const more = (href, label) => `<a class="lp-more" href="${href}">${label}${icon.out()}</a>`;
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ── Services ───────────────────────────────────────────────
function services() {
  return `<section class="lp-section" aria-label="Our services"><div class="lp-wrap">
<div class="lp-note pg-note"><span aria-hidden="true"></span><p>Not sure where to start? Start with a 2–4 week AI audit to find where automation will pay off. <a href="#strategy">The AI Audit &amp; Strategy Sprint</a></p></div>
<div class="pg-services">${SERVICES.map((s, i) => `<article class="pg-service" id="${e(s.tag)}" aria-labelledby="svc-${e(s.tag)}"><span class="lp-num">${pad(i + 1)}</span><div class="pg-service-name"><h2 id="svc-${e(s.tag)}">${e(s.title)}</h2><p>${e(s.description)}</p></div><div class="pg-service-body"><p>${e(s.explanation).replace(/\*([^*]+)\*/g, '<em>$1</em>')}</p><a class="lp-more" href="/contact/?service=${encodeURIComponent(s.title)}">Discuss this service${icon.out()}</a></div></article>`).join('')}</div>
</div></section>`;
}

// ── Products ───────────────────────────────────────────────
const TINTS = ['#F3DBC4', '#E7DDC8', '#4A3A2E'];
function productArt(p, i) {
  const shot = productShot(p.name);
  if (!shot) return '';
  const phone = shot.mobile ? `<div class="pg-shot-phone"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="" loading="lazy" decoding="async"></div>` : '';
  return `<div class="pg-product-art" style="--tint:${TINTS[i % TINTS.length]}"><div class="pg-shot"><div class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(p.domain)}</b></div><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="The ${e(p.name)} website" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></div>${phone}</div>`;
}
function products() {
  return `<section class="lp-section" aria-label="Our products"><div class="lp-wrap"><div class="pg-products">${PRODUCTS.map((p, i) => `<article class="pg-product" id="${slug(p.name)}" aria-labelledby="prd-${i}">${productArt(p, i)}<div class="pg-product-copy"><div class="pg-product-top"><span class="lp-label">${e(p.category)}</span><span class="lp-num">${pad(i + 1)} / ${pad(PRODUCTS.length)}</span></div><h2 id="prd-${i}">${e(p.name)}</h2><p class="pg-product-outcome">${e(p.outcome)}</p><p>${e(p.desc)}</p><div class="pg-links">${p.links.map(link => external(link.href, `${e(link.label)}${icon.out(14)}`, 'pg-chip')).join('')}</div></div></article>`).join('')}</div></div></section>`;
}

// ── About ──────────────────────────────────────────────────
function about() {
  const years = Math.max(0, new Date().getFullYear() - FOUNDED);
  const facts = [[String(FOUNDED), 'Founded in New York City'], [`${years}+`, 'Years building and supporting production software'], ['500+', 'Websites launched'], ['100+', 'Web applications built'], ['60+', 'Mobile apps shipped'], [String(PRODUCTS.length), 'Products of our own and ideas in development'], ['3M+', 'Active users across our apps'], ['20+', 'Industries served']];
  return `<section class="lp-section" aria-label="Our story"><div class="lp-wrap pg-split">
<img class="pg-photo" src="/images/landing/storefront-960.webp" width="960" height="540" alt="The Geeking Out studio storefront at dusk on the Upper East Side" loading="lazy" decoding="async">
<div class="pg-prose"><span class="lp-label">Upper East Side · New York City</span><p>Our in-house team brings strategy, design, engineering, data, and AI together under one roof. Whether you need a high-performing website, a secure web platform, a mobile app, or intelligent agents that streamline your operations, you’ll work directly with the people building it.</p><p>From the first idea to launch—and every improvement that follows—we’re here to help you move faster, reduce complexity, and create technology that delivers real results.</p><div class="pg-inline-links">${more('/team/', 'Meet the team')}${more('/process/', 'How we work')}${more('/philosophy/', 'How we think')}</div></div>
</div></section>
<section class="lp-section" aria-labelledby="about-numbers"><div class="lp-wrap"><div class="lp-panel pg-facts-panel"><div class="lp-heading"><span class="lp-label">Since ${FOUNDED}</span><h2 id="about-numbers">By the numbers</h2></div><dl class="pg-facts">${facts.map(([value, label]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl></div></div></section>
<section class="lp-section" aria-label="Partnership and studio"><div class="lp-wrap pg-pair">
<a class="pg-card pg-badge" href="https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh" target="_blank" rel="noopener noreferrer"><img src="/images/claude-partner-badge.png" alt="Claude Code Partner badge" width="180" height="180" loading="lazy" decoding="async"><span><span class="lp-label">Our partnerships</span><strong>Claude Code Partner</strong><span class="pg-card-link">View the badge on Credly${icon.out()}</span>${newTab}</span></a>
<a class="pg-card pg-studio-card" href="/studio/"><span class="lp-label">The 3D studio</span><strong>Tour the studio</strong><span>Walk through the Geeking Out studio in 3D: our services, products, team, arcade and a guide who answers questions.</span><span class="pg-card-link">Tour the studio${icon.right}</span></a>
</div><p class="lp-wrap pg-aside">Based in New York. Building for businesses in New York and beyond.</p></section>`;
}

// ── Philosophy ─────────────────────────────────────────────
function philosophy() {
  return `<section class="lp-section" aria-label="What we believe"><div class="lp-wrap"><div class="lp-steps pg-three">${PHILOSOPHY.map(p => `<div class="lp-step"><span aria-hidden="true">${e(p.number)}</span><h2>${e(p.title)}</h2><p>${e(p.description)}</p></div>`).join('')}</div><div class="pg-inline-links pg-after">${more('/process/', 'How a project runs')}${more('/about/', 'Our story')}</div></div></section>`;
}

// ── Team ───────────────────────────────────────────────────
const PORTRAITS = ['#ECE2D0', '#F3DBC4', '#2B211A', '#E7DDC8', '#F6C9A7'];
function team() {
  return `<section class="lp-section" aria-label="The team"><div class="lp-wrap"><ul class="pg-team">${TEAM.map((person, i) => {
    const bg = PORTRAITS[i % PORTRAITS.length], dark = bg === '#2B211A';
    return `<li class="pg-person"><div class="pg-portrait" style="--bg:${bg};--fg:${dark ? '#F5EEE2' : '#2B211A'}" aria-hidden="true">${person.photo ? `<img src="${e(person.photo)}" alt="" width="480" height="600" loading="lazy" decoding="async">` : `<span>${e(person.name.slice(0, 1))}</span>`}<i>${pad(i + 1)}</i></div><h2>${e(person.name)}</h2><p>${e(person.role)}</p>${person.bio ? `<p class="pg-bio">${e(person.bio)}</p>` : ''}${person.linkedin ? `<a class="lp-more" href="${e(person.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn<span class="lp-sr"> for ${e(person.name)} (opens in a new tab)</span>${icon.out()}</a>` : ''}</li>`;
  }).join('')}</ul></div></section>`;
}

// ── Process ────────────────────────────────────────────────
const ARROW = '<svg class="lp-step-arrow" aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" fill="none"><path d="M4 56C28 14 52 66 78 40c8-8 16-10 26-8" stroke="#F26A1B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 9"></path><path d="M98 22l10 10-12 7" stroke="#D9500F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
function process() {
  const phases = [['Discovery & strategy', 'Define the scope, prototype the idea and agree on a timeline.'], ['Development', 'Build, test, launch and monitor the software.']];
  const card = (phase, i) => `<div class="lp-step pg-phase"><span aria-hidden="true">${pad(i + 1)}</span><p class="lp-label">${e(phase.phase.split(' – ')[0])}</p><h2>${e(phases[i][0])}</h2><p>${e(phases[i][1])}</p><ol>${phase.steps.map((step, j) => `<li><span class="lp-num">${pad(j + 1)}</span>${e(step)}</li>`).join('')}</ol></div>`;
  return `<section class="lp-section" aria-label="The two phases of a project"><div class="lp-wrap"><div class="lp-steps">${card(PROCESS[0], 0)}${ARROW}${card(PROCESS[1], 1)}</div>
<div class="lp-note pg-note pg-after"><span aria-hidden="true"></span><p>Not sure what is worth building? Start with an <a href="/services/#strategy">AI Audit &amp; Strategy Sprint</a>.</p></div></div></section>`;
}

// ── Questions & answers ────────────────────────────────────
function faq() {
  return `<section class="lp-section" aria-label="Questions and answers"><div class="lp-wrap pg-narrow"><div class="pg-faq">${FAQ.map((item, i) => `<details><summary><span class="lp-num">${pad(i + 1)}</span><h2>${e(item.question)}</h2><span class="pg-plus" aria-hidden="true"></span></summary><p>${e(item.answer)}</p></details>`).join('')}</div><p class="pg-aside">Still wondering? <a href="/concierge/">Ask our guide</a> or email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></div></section>`;
}

// ── Client feedback ────────────────────────────────────────
function testimonials() {
  return `<section class="lp-section" aria-label="What our clients say"><div class="lp-wrap"><div class="pg-quotes">${QUOTES.map(q => `<figure class="pg-quote"><span class="pg-quote-mark" aria-hidden="true">“</span><blockquote><p>${e(q.text)}</p></blockquote><figcaption><strong>${e(q.name)}</strong><span>${e(q.org)}</span></figcaption></figure>`).join('')}</div></div></section>`;
}

// ── Stay connected ─────────────────────────────────────────
function connect() {
  const networks = SOCIAL.filter(n => !['PayPal', 'Stripe', 'WhatsApp'].includes(n.label));
  const payments = SOCIAL.filter(n => ['PayPal', 'Stripe'].includes(n.label));
  const monograms = { 'X (Twitter)': 'X', Facebook: 'f', GitHub: 'gh', LinkedIn: 'in', Discord: 'd/', YouTube: '▶' };
  const channel = (href, label, value, ext) => `<a class="pg-card pg-channel" href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="lp-label">${label}</span><strong>${e(value)}</strong>${ext ? newTab : ''}${icon.out(20, '#A83A08')}</a>`;
  return `<section class="lp-section" aria-labelledby="connect-direct"><div class="lp-wrap"><h2 class="lp-sr" id="connect-direct">Talk to us directly</h2><div class="pg-channels">${channel(`mailto:${EMAIL}`, 'Email the team', EMAIL)}${channel(PHONE_TEL, 'Give us a call', PHONE_DISPLAY)}${channel(WHATSAPP, 'Say hello on WhatsApp', '646-883-4335', true)}</div></div></section>
<section class="lp-section" aria-labelledby="connect-social"><div class="lp-wrap"><div class="lp-panel"><div class="lp-panel-side"><div class="lp-heading"><span class="lp-label">Elsewhere</span><h2 id="connect-social">Find us online</h2></div><p class="pg-aside pg-pay">Paying an invoice? ${payments.map(n => external(n.href, e(n.label))).join(' · ')}</p></div><ul class="lp-rows">${networks.map(n => `<li>${external(n.href, `<span class="pg-mono-badge" aria-hidden="true">${e(monograms[n.label] || n.label.slice(0, 2))}</span><span class="lp-row-name">${e(n.label)}</span>${icon.out(20, '#A83A08')}`)}</li>`).join('')}</ul></div></div></section>`;
}

// ── Start a project ────────────────────────────────────────
// The fields keep the store's ids and names, so lead.js validates them the same way.
export const contactForm = () => `<form id="site-contact-form" class="pg-form" novalidate><div class="pg-field-pair"><div class="pg-field"><label for="contact-name">Your name <span aria-hidden="true">*</span></label><input id="contact-name" name="name" autocomplete="name" maxlength="120" required aria-describedby="contact-name-error"><span id="contact-name-error" class="pg-error"></span></div><div class="pg-field"><label for="contact-email">Email address <span aria-hidden="true">*</span></label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required aria-describedby="contact-email-error"><span id="contact-email-error" class="pg-error"></span></div></div><div class="pg-field"><label for="contact-organization">Organization <small>Optional</small></label><input id="contact-organization" name="organization" autocomplete="organization" maxlength="200"></div><div class="pg-field"><label for="contact-description">What are you working on? <span aria-hidden="true">*</span></label><textarea id="contact-description" name="description" rows="7" maxlength="5000" placeholder="An idea, a workflow that needs fixing, or something you wish existed…" required aria-describedby="contact-description-error"></textarea><span id="contact-description-error" class="pg-error"></span></div><div class="pg-honeypot" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div><p class="pg-small">Fields marked * are required. Your details stay yours. Read our <a href="/privacy/">privacy policy</a>.</p><div id="contact-status" class="pg-status" aria-live="polite"></div><button type="submit" id="contact-submit" class="lp-btn">Launch project${icon.out(18)}</button></form>`;
function contact() {
  const steps = [['We read it.', 'A person, the same day.'], ['We reply.', 'With questions if we have them, a rough shape if we don’t.'], ['We talk.', 'A short call to find the smartest path forward.']];
  return `<section class="lp-section" aria-label="Start a project"><div class="lp-wrap pg-contact">
<div class="pg-contact-side"><h2 class="lp-label">What happens next</h2><ol class="pg-next">${steps.map(([title, text], i) => `<li><span class="lp-num">${pad(i + 1)}</span><div><strong>${title}</strong><p>${text}</p></div></li>`).join('')}</ol><div class="pg-direct"><p>Prefer a conversation?</p><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${PHONE_TEL}">${e(PHONE_DISPLAY)}</a>${external(WHATSAPP, 'Say hello on WhatsApp')}</div></div>
<div class="pg-card pg-form-card">${contactForm()}</div>
</div></section>`;
}

// ── Ask our guide ──────────────────────────────────────────
function concierge() {
  return `<section class="lp-section" aria-label="Ask our guide"><div class="lp-wrap pg-narrow"><div class="pg-card pg-guide">${renderConcierge()}</div><p class="pg-aside">Rather talk to a person? <a href="/contact/">Start a project</a> or call <a href="${PHONE_TEL}">646-883-4335</a>.</p></div></section>`;
}

// ── Arcade ─────────────────────────────────────────────────
function arcade() {
  return `<section class="lp-section" aria-label="Arcade games"><div class="lp-wrap"><div class="pg-card pg-arcade"><div id="site-arcade"></div><noscript><p>The arcade games need JavaScript. Explore our <a href="/products/">products</a> or <a href="/contact/">start a project</a>.</p></noscript></div></div></section>`;
}

// ── Terms and privacy ──────────────────────────────────────
// Legal copy is plain text: short numbered lines are headings, "- " lines are list
// items, blank lines separate paragraphs.
function legalText(text) {
  return text.trim().split(/\n\s*\n/).map(block => {
    const out = [];
    let list = [];
    const flush = () => { if (list.length) { out.push(`<ul>${list.map(item => `<li>${e(item)}</li>`).join('')}</ul>`); list = []; } };
    for (const line of block.split('\n').map(l => l.trim()).filter(Boolean)) {
      if (line.startsWith('- ')) { list.push(line.slice(2)); continue; }
      flush();
      out.push(/^\d+\.\s/.test(line) && line.length < 60 ? `<h2>${e(line)}</h2>` : `<p>${e(line)}</p>`);
    }
    flush();
    return out.join('');
  }).join('');
}
const legal = text => `<section class="lp-section"><div class="lp-wrap pg-narrow"><article class="pg-legal">${legalText(text)}</article></div></section>`;

// ── Not found ──────────────────────────────────────────────
function notFound() {
  const links = [['/services/', 'Services'], ['/products/', 'Products'], ['/about/', 'About us'], ['/contact/', 'Start a project']];
  return `<section class="lp-section" aria-label="Places to go"><div class="lp-wrap"><ul class="lp-rows pg-rows-plain">${links.map(([href, label], i) => `<li><a href="${href}"><span class="lp-num">${pad(i + 1)}</span><span class="lp-row-name">${label}</span>${icon.out(20, '#A83A08')}</a></li>`).join('')}</ul></div></section>`;
}

/**
 * Each page: its heading band, its body, and whether the orange call to action
 * closes it. Keys are routes.ts PAGES keys ('social' is /connect/).
 */
const PAGES_WEB = {
  services: { label: 'Services', title: 'Your next big thing.<br>Our kind of thing.', lead: 'Your one-stop-shop for everything AI & software.', body: services },
  products: { label: `${PRODUCTS.length} products of our own`, title: 'Ideas take shape.<br>Explore the work.', lead: 'Discover our own software, from products you can use today to new ideas in development.', body: products },
  about: { label: `Our story · Since ${FOUNDED}`, title: 'Let’s build something<br>people love to use.', lead: 'Since 2007, Geeking Out has helped businesses turn ambitious ideas into reliable, scalable digital products.', body: about },
  philosophy: { label: 'Our philosophy', title: 'Good work starts<br>with good questions.', lead: 'Curiosity first. Clear communication throughout. Technology that earns its place.', body: philosophy },
  team: { label: 'The team', title: 'Friendly faces.<br>Expert minds.', lead: 'We’re easy to work with. Meet the in-house engineers, product, marketing and accounts team behind Geeking Out.', body: team },
  process: { label: 'How we work', title: 'A clear path<br>from idea to launch.', lead: 'Specifications, prototypes, estimates, development, deployment, and the work that comes after.', body: process },
  faq: { label: `Questions & answers · ${FAQ.length} answers`, title: 'Any questions?', lead: 'Answers to what we get asked most. If yours isn’t here, ask us directly.', body: faq },
  testimonials: { label: 'Client feedback', title: 'Good people.<br>Good words.', lead: 'Read what our clients say about working with the Geeking Out team.', body: testimonials },
  social: { label: 'Stay connected', title: 'Stay connected.', lead: 'A question, an idea, or just a hello. Here’s where to find us.', body: connect },
  contact: { label: 'The front counter', title: 'Start your project.', lead: 'Describe your idea, and we’ll get in touch.', body: contact, cta: false },
  concierge: { label: 'A friendly hand', title: 'Ask our guide.', lead: 'Our guide answers questions about services, pricing and timelines, any time of day.', body: concierge, cta: false },
  arcade: { label: 'Off the clock · 4 games', title: 'The arcade.', lead: 'Take a quick break with Breakout, Snake, Asteroids, and Invaders. Choose a game and play with your keyboard or the touch controls.', body: arcade },
  terms: { label: 'The details', title: 'Terms of service.', lead: 'The terms for using geekingout.net.', body: () => legal(TERMS), cta: false },
  privacy: { label: 'Your information', title: 'Privacy policy.', lead: 'How we collect, use, and protect your information.', body: () => legal(PRIVACY), cta: false },
  notFound: { label: 'Looks like a wrong turn', title: 'This door doesn’t open.', lead: 'The page you’re looking for isn’t here. One of these might be what you were after.', body: notFound, extra: `<div class="pg-head-actions"><a class="lp-btn" href="/">Back to home${icon.right}</a></div>` },
};

export const WEB_PAGE_KEYS = Object.keys(PAGES_WEB);

/** The whole body markup for a page of the regular website. */
export function renderWebPage(key) {
  const page = PAGES_WEB[key] || PAGES_WEB.notFound;
  return `${siteHeader(key)}
<main id="main" data-page="${e(key)}">
${pageHead(page)}
${page.body()}
${page.cta === false ? '' : ctaBand()}
</main>
${siteFooter()}`;
}

export { dots, mark };
