// The landing page at / (2026-12-09): a plain, fast page in front of the 3D store.
// Visitors used to arrive straight in the WebGL scene; now they land here, and
// "Tour the studio" is what launches the store at /studio/. This page loads no
// three.js and none of the store's CSS. Layout, copy and the illustrated product
// cards follow Victor's "Homepage — warm tonal" design canvas.
import { EMAIL, PHONE_TEL, PRODUCTS } from './content.ts';

const siteOf = name => PRODUCTS.find(p => p.name === name)?.links[0]?.href || '/products/';
const newTab = '<span class="lp-sr"> (opens in a new tab)</span>';

// The g● mark: a G and an orange O.
const mark = (w, h, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 68 36" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="#2B211A"></path><circle cx="50" cy="18" r="12" stroke="#F26A1B"></circle></svg>`;
const icon = {
  out: (s = 16, stroke = 'currentColor') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12L12 4M6 4h6v6"></path></svg>`,
  right: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h12M10 4l5 5-5 5"></path></svg>',
  down: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5"></path></svg>',
};

const seal = `<svg class="lp-seal" aria-hidden="true" width="168" height="168" viewBox="0 0 168 168"><circle cx="84" cy="84" r="83" fill="#FBF6EC" stroke="rgba(43,33,26,.18)"></circle><path id="lp-seal-path" d="M84 84m-64 0a64 64 0 1 1 128 0a64 64 0 1 1 -128 0" fill="none"></path><text font-family="'JetBrains Mono', ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="1.6" fill="#2B211A"><textPath href="#lp-seal-path">GEEKING OUT · UPPER EAST SIDE, NYC · EST. 2007 ·</textPath></text><circle cx="84" cy="84" r="46" fill="none" stroke="rgba(43,33,26,.18)" stroke-dasharray="2 5"></circle><g transform="translate(46.6 64.2) scale(1.1)" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="#2B211A"></path><circle cx="50" cy="18" r="12" stroke="#F26A1B"></circle></g></svg>`;

const pin = (href, label, where) => `<a class="lp-pin lp-pin--${where}" href="${href}"><span aria-hidden="true"></span>${label}</a>`;

// Three of the eight, drawn as small illustrations of each product's own screen.
const schoolzArt = `<div class="lp-art lp-art--schoolz" role="img" aria-label="Schoolz website preview"><div class="lp-browser"><div class="lp-browser-bar"><i></i><i></i><i></i><b>Schoolz</b></div><div class="lp-browser-body"><div class="lp-browser-head">Level up your school's <span>digital presence.</span></div><div class="lp-bars"><i></i><i></i><i></i><i></i></div></div></div></div>`;
const uesdadArt = `<div class="lp-art lp-art--uesdad" role="img" aria-label="UESDAD app preview"><div class="lp-phone"><div class="lp-phone-screen"><div class="lp-phone-top">UESDAD</div><div class="lp-phone-feed"><p>Does anyone know a solid pediatrician taking new patients near 86th &amp; Lex? Just moved back from Brooklyn.</p><hr><div class="lp-phone-post"><i></i><b>Michael B.</b><em>MARKET</em></div><p>Selling a gently used UPPAbaby Vista V2 (Navy). Pick up at 91st</p></div></div></div></div>`;
const cafecitoArt = `<div class="lp-art lp-art--cafecito" role="img" aria-label="Cafecito terminal preview"><div class="lp-terminal"><span class="lp-terminal-name">cafecito</span><div class="lp-terminal-head">Your AI agents write code faster than they can <span>merge it.</span></div><div class="lp-terminal-code"><span><b>$</b> pipx install cafecito</span><span><b>$</b> cd your-repo &amp;&amp; cafecito init --ci</span></div></div></div>`;

const CARDS = [
  { name: 'Schoolz', product: 'SCHOOLZ', blurb: 'School websites, apps and CMS', art: schoolzArt },
  { name: 'UESDAD', product: 'UESDAD', blurb: 'A neighborhood network for NYC dads', art: uesdadArt },
  { name: 'Cafecito', product: 'CAFECITO', blurb: 'Coordination for AI coding agents', art: cafecitoArt },
];

const SERVICES = ['AI audits & strategy', 'AI agents & automation', 'Knowledge assistants', 'Custom software', 'AI products', 'Video production'];
const pad = n => String(n).padStart(2, '0');
const e = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function renderLanding() {
  return `<a class="lp-skip" href="#main">Skip to content</a>
<header class="lp-wrap lp-header"><div class="lp-header-inner"><a class="lp-logo" href="/" aria-label="Geeking Out home">${mark(68, 36)}</a><nav class="lp-nav" aria-label="Main"><a href="#services">Services</a><a href="#products">Products</a><a href="#process">Process</a><a class="lp-pill" href="#contact">Start a project${icon.out()}</a></nav></div></header>
<main id="main">
<section class="lp-hero lp-dots" id="top" aria-labelledby="lp-title"><div class="lp-wrap">
<div class="lp-hero-top"><h1 id="lp-title">AI-powered<span>.</span><br>Human-engineered<span>.</span></h1>${seal}</div>
<div class="lp-hero-row"><p>Custom software and AI automation from New York City.</p><div class="lp-hero-actions"><a class="lp-btn" href="/studio/" data-tour-studio>Tour the studio${icon.right}</a><a class="lp-hero-link" href="#products">Explore our work${icon.down}</a></div></div>
<div class="lp-studio" id="studio"><img src="/images/landing/storefront-1672.webp" srcset="/images/landing/storefront-960.webp 960w, /images/landing/storefront-1672.webp 1672w" sizes="(min-width: 1280px) 1216px, calc(100vw - 64px)" width="1672" height="941" alt="The Geeking Out studio storefront at dusk, doors open onto a warm brick interior" fetchpriority="high" decoding="async"><div class="lp-studio-edge" aria-hidden="true"></div>${pin('#services', 'Services', 'services')}${pin('#products', 'Products', 'products')}${pin('#process', 'Process', 'process')}</div>
</div>
<div class="lp-launch" aria-hidden="true"><span>Opening the studio…</span></div>
<p class="lp-sr" role="status" data-launch-status></p>
</section>

<section class="lp-section" id="products" aria-labelledby="lp-products-title"><div class="lp-wrap">
<div class="lp-section-head"><div class="lp-heading"><span class="lp-label">Products</span><h2 id="lp-products-title">Products from our studio</h2></div><a class="lp-more" href="/products/">View all ${PRODUCTS.length} products${icon.out()}</a></div>
<div class="lp-cards">${CARDS.map((card, i) => `<article class="lp-card">${card.art}<div class="lp-card-copy"><div class="lp-card-title"><h3><a href="${e(siteOf(card.product))}" target="_blank" rel="noopener noreferrer">${e(card.name)}${newTab}</a></h3><span class="lp-num">${pad(i + 1)}</span></div><p>${e(card.blurb)}</p></div></article>`).join('')}</div>
</div></section>

<section class="lp-section" id="services" aria-labelledby="lp-services-title"><div class="lp-wrap"><div class="lp-panel">
<div class="lp-panel-side"><div class="lp-heading"><span class="lp-label">Services</span><h2 id="lp-services-title">What we build</h2></div><div class="lp-note"><span aria-hidden="true"></span><p>Start with a 2–4 week AI audit to find where automation will pay off.</p></div></div>
<ul class="lp-rows">${SERVICES.map((s, i) => `<li><a href="/services/"><span class="lp-num">${pad(i + 1)}</span><span class="lp-row-name">${e(s)}</span>${icon.out(20, '#A83A08')}</a></li>`).join('')}</ul>
</div></div></section>

<section class="lp-section" id="process" aria-labelledby="lp-process-title"><div class="lp-wrap">
<div class="lp-heading lp-heading--spaced"><span class="lp-label">Process</span><h2 id="lp-process-title">How we work</h2></div>
<div class="lp-steps"><div class="lp-step"><span aria-hidden="true">01</span><h3>Discovery &amp; strategy</h3><p>Define the scope, prototype the idea and agree on a timeline.</p></div><svg class="lp-step-arrow" aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" fill="none"><path d="M4 56C28 14 52 66 78 40c8-8 16-10 26-8" stroke="#F26A1B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 9"></path><path d="M98 22l10 10-12 7" stroke="#D9500F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg><div class="lp-step"><span aria-hidden="true">02</span><h3>Development</h3><p>Build, test, launch and monitor the software.</p></div></div>
</div></section>

<section class="lp-section lp-section--cta" id="contact" aria-labelledby="lp-cta-title"><div class="lp-wrap"><div class="lp-cta">
${mark(189, 100, 'lp-cta-mark')}
<h2 id="lp-cta-title">What are you working on?</h2>
<div class="lp-cta-row"><div class="lp-cta-contact"><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${PHONE_TEL}">646-883-4335</a></div><a class="lp-btn lp-btn--ink" href="/contact/">Start a project${icon.out(18)}</a></div>
</div></div></section>
</main>
<footer class="lp-wrap lp-footer"><div class="lp-footer-inner"><span class="lp-footer-brand">${mark(45, 24)}<span>GEEKING OUT</span></span><span class="lp-footer-place">Upper East Side, NYC · Est. 2007</span><nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></nav></div></footer>`;
}

// "Tour the studio" is a real link to /studio/, so it works with no script, in a new
// tab, and for reduced motion. A plain click pushes in through the doors of the
// storefront photo, then loads the store, which opens on that same sidewalk.
export function mountLanding() {
  const app = document.getElementById('app');
  if (app && !app.children.length) app.innerHTML = renderLanding();
  const tour = document.querySelector('[data-tour-studio]');
  const status = document.querySelector('[data-launch-status]');
  // Warm the store's document as soon as the visitor reaches for the button.
  const warm = () => { if (document.querySelector('link[data-studio-prefetch]')) return; const link = document.createElement('link'); link.rel = 'prefetch'; link.href = '/studio/'; link.dataset.studioPrefetch = ''; document.head.append(link); };
  tour?.addEventListener('pointerenter', warm, { once: true });
  tour?.addEventListener('focus', warm, { once: true });
  tour?.addEventListener('touchstart', warm, { once: true, passive: true });
  tour?.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    document.body.classList.add('is-launching');
    if (status) status.textContent = 'Opening the studio…';
    setTimeout(() => location.assign(tour.href), 700);
  });
  // Back from the studio restores this page from the back/forward cache mid-zoom.
  addEventListener('pageshow', () => { document.body.classList.remove('is-launching'); if (status) status.textContent = ''; });
}
