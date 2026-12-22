// The homepage at / (2026-12-09): the front page of the regular website, which is
// now a conventional multi-page site; the 3D studio is optional, and "Tour the
// studio" is what launches it at /studio/. This page loads no three.js and none of
// the store's CSS. Layout, copy and the illustrated product cards follow Victor's
// "Homepage — warm tonal" design canvas; each band links on to its own page.
import { PRODUCTS } from './content.ts';
import { e, pad, newTab, mark, icon, siteHeader, siteFooter, ctaBand, guideLauncher, PARTNER } from './web-chrome.js';
import { SERVICE_ROUTES } from './routes.ts';
import { serviceMotion } from './service-motion.js';

const siteOf = name => PRODUCTS.find(p => p.name === name)?.links[0]?.href || '/products/';

const seal = `<svg class="lp-seal" aria-hidden="true" width="168" height="168" viewBox="0 0 168 168"><circle cx="84" cy="84" r="83" fill="#FBF6EC" stroke="rgba(43,33,26,.18)"></circle><path id="lp-seal-path" d="M84 84m-64 0a64 64 0 1 1 128 0a64 64 0 1 1 -128 0" fill="none"></path><text font-family="'JetBrains Mono', ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="1.6" fill="#2B211A"><textPath href="#lp-seal-path">GEEKING OUT · UPPER EAST SIDE, NYC · EST. 2007 ·</textPath></text><circle cx="84" cy="84" r="46" fill="none" stroke="rgba(43,33,26,.18)" stroke-dasharray="2 5"></circle><g transform="translate(46.6 64.2) scale(1.1)" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="#2B211A"></path><circle cx="50" cy="18" r="12" stroke="#F26A1B"></circle></g></svg>`;

const pin = (href, label, where) => `<a class="lp-pin lp-pin--${where}" href="${href}"><span aria-hidden="true"></span>${label}</a>`;

// Three of the eight, drawn as small illustrations of each product's own screen.
const schoolzArt = `<div class="lp-art lp-art--schoolz" role="img" aria-label="Schoolz website preview"><div class="lp-browser"><div class="lp-browser-bar"><i></i><i></i><i></i><b>Schoolz</b></div><div class="lp-browser-body"><div class="lp-browser-head">Level up your school's <span>digital presence.</span></div><div class="lp-bars"><i></i><i></i><i></i><i></i></div></div></div></div>`;
// A waveform for each Staffy track: fixed heights, so every build draws the same bars.
const wave = seed => `<svg class="lp-wave" aria-hidden="true" viewBox="0 0 120 20" preserveAspectRatio="none">${Array.from({ length: 30 }, (_, i) => { const h = 4 + Math.round(Math.abs(Math.sin((i + seed) * .9) * Math.cos(i * .37 + seed)) * 15); return `<rect x="${i * 4}" y="${(20 - h) / 2}" width="2.4" height="${h}" rx="1.2"></rect>`; }).join('')}</svg>`;
const staffyArt = `<div class="lp-art lp-art--staffy" role="img" aria-label="Staffy app preview: three musicians' tracks in one shared project"><div class="lp-phone"><div class="lp-phone-screen"><div class="lp-phone-top lp-phone-top--staffy">STAFFY</div><div class="lp-staffy"><span class="lp-staffy-tag">Out now on iOS</span><b>Make music.<br>Together.</b>${[['Vocals', 1], ['Guitar', 4], ['Drums', 7]].map(([track, seed]) => `<div class="lp-track"><i></i><span>${track}</span>${wave(seed)}</div>`).join('')}</div></div></div></div>`;
const kabonzoArt = `<div class="lp-art lp-art--kabonzo" role="img" aria-label="Kabonzo classroom game preview: a quiz question with four answers"><div class="lp-quiz"><div class="lp-quiz-top"><b>KABONZO</b><span>LET’S PLAY.</span></div><div class="lp-quiz-q"><span>Question 3 of 10</span><b>Which planet is known as the Red Planet?</b><i aria-hidden="true"><em></em></i></div><div class="lp-quiz-a"><span>Venus</span><span class="is-right">Mars</span><span>Jupiter</span><span>Saturn</span></div></div></div>`;

const CARDS = [
  { name: 'Schoolz', product: 'SCHOOLZ', blurb: 'School websites, apps and CMS', art: schoolzArt },
  { name: 'Staffy', product: 'STAFFY.IO', blurb: 'A shared music studio, out now on the App Store', art: staffyArt },
  { name: 'Kabonzo', product: 'KABONZO', blurb: 'Any lesson, turned into a classroom game', art: kabonzoArt },
];

// Recognition, under the hero (2026-12-10).
const award = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="12" r="8"></circle><path d="M11 18.5L9 29l7-3.5 7 3.5-2-10.5"></path><path d="M16 8.5l1.1 2.3 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z" fill="currentColor" stroke-width="1"></path></svg>';
const PROOF = [
  [PARTNER.href, `<img src="${PARTNER.image}" width="52" height="52" alt="" decoding="async">`, 'Claude Code Partner', 'Verified on Credly', true],
  ['/about/#archive', award, 'Technology Elite Award 2019', 'Best Multi-Disciplinary Software Development Firm, NYC'],
  ['/about/#archive', award, 'EY Entrepreneurs Access Network', '2021 inaugural cohort'],
];

// The hands (2026-12-14): a human hand and a robot hand that close the gap as the page
// scrolls, until the fingertips touch. Victor's picture, cut into three layers (the human
// hand, the robot hand, and the spark between the fingertips) so each can move on its
// own; mountTouch() drives them. Without script, or under reduced motion, the band is the
// picture as given: fingertips touching, spark lit.
const touch = `<div class="lp-touch" data-touch><div class="lp-touch-stage"><div class="lp-touch-hands" role="img" aria-label="A human hand and a robot hand reaching toward each other until their fingertips touch"><span class="lp-touch-glow"></span><img class="lp-touch-hand lp-touch-hand--human" src="/images/landing/touch-human.webp" width="1000" height="432" alt="" loading="lazy" decoding="async"><img class="lp-touch-hand lp-touch-hand--robot" src="/images/landing/touch-robot.webp" width="1000" height="432" alt="" loading="lazy" decoding="async"><img class="lp-touch-spark" src="/images/landing/touch-spark.webp" width="156" height="156" alt="" loading="lazy" decoding="async"></div></div></div>`;

// Sunny (2026-12-10): the AI web developer in the CMS behind the sites we build. Its own
// page on this site since 2026-12-14; it linked to schoolz.me/sunny, written for schools.
const SUNNY_URL = '/sunny/';
const sun = (size = 22) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor"></circle><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"></path></svg>`;
// The home page's agents band (2026-12-21, Victor: "on the home page instead of just sunny
// let add all of them or a general agent section there"): the three agents of the case
// study at /products/agents/ (four since Lucia joined, 2026-12-21), in the band Sunny had. The facts are that page's.
const AGENTS = [
  ['Olivia', 'Live', 'Our accounts representative and this website’s guide. Client email lands as a task on the right account, and her emails to clients are drafts a person approves.', '/concierge/', 'Ask Olivia'],
  ['Lucia', 'Live', 'Our project manager, inside the team. She reads every task board, writes the week’s briefing, and files new work from a sentence.', '', ''],
  ['Sunny', 'Live', 'The AI web developer in the CMS behind the sites we build. Say what changed, check the cards, and publish when you approve.', SUNNY_URL, 'Meet Sunny'],
  ['Website assistant', 'Live', 'On our clients’ websites, starting with Schoolz: short answers drawn only from what the site has published.', '', ''],
];

// The design's names for the services (seven since Game development, 2026-12-21), each opening its own page (2026-12-13; until
// then each opened its entry on /services/).
const serviceHref = tag => `/services/${SERVICE_ROUTES.find(r => r.tag === tag).slug}/`;
const SERVICES = [['AI audits & strategy', 'strategy'], ['AI agents & automation', 'agents'], ['Knowledge assistants', 'rag'], ['Custom software', 'build'], ['AI products', 'launch'], ['Video production', 'video'], ['Game development', 'games']];

export function renderLanding() {
  return `${siteHeader('home')}
<main id="main">
<section class="lp-hero lp-dots" id="top" aria-labelledby="lp-title"><div class="lp-wrap">
<div class="lp-hero-top"><h1 id="lp-title">AI-powered<span>.</span><br>Human-engineered<span>.</span></h1>${seal}</div>
<div class="lp-hero-row"><p>Custom software and AI automation from New York City.</p><div class="lp-hero-actions"><a class="lp-btn" href="/studio/" data-tour-studio>Tour Gohattan${icon.right}</a><a class="lp-hero-link" href="#products">Explore our work${icon.down}</a></div></div>
<div class="lp-studio" id="studio"><a class="lp-studio-link" href="/studio/" data-tour-studio aria-label="Walk into Gohattan, our 3D studio"><img src="/images/landing/gohattan-day-1672.webp" srcset="/images/landing/gohattan-day-960.webp 960w, /images/landing/gohattan-day-1672.webp 1672w" sizes="(min-width: 1280px) 1216px, calc(100vw - 64px)" width="1672" height="941" alt="" fetchpriority="high" decoding="async"><span class="lp-studio-cta" aria-hidden="true"><i></i>Walk in</span></a><div class="lp-studio-edge" aria-hidden="true"></div><p class="lp-studio-tag"><b>Gohattan</b><span>Our block of New York, in 3D</span></p>${pin('/services/', 'Services', 'services')}${pin('/products/', 'Products', 'products')}${pin('/process/', 'Process', 'process')}</div>
</div>
<div class="lp-launch" aria-hidden="true"><span>Opening the studio…</span></div>
<p class="lp-sr" role="status" data-launch-status></p>
</section>

<section class="lp-proof" aria-label="Recognition"><div class="lp-wrap"><ul class="lp-proof-list">${PROOF.map(([href, art, title, line, ext]) => `<li><a href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="lp-proof-art">${art}</span><span><strong>${e(title)}</strong><span>${e(line)}</span></span>${ext ? newTab : ''}</a></li>`).join('')}</ul></div></section>

${touch}

<section class="lp-section" id="products" aria-labelledby="lp-products-title"><div class="lp-wrap">
<div class="lp-section-head"><div class="lp-heading"><span class="lp-label">Products</span><h2 id="lp-products-title">Products from our studio</h2></div><a class="lp-more" href="/products/">View all ${PRODUCTS.length} products${icon.out()}</a></div>
<div class="lp-cards">${CARDS.map((card, i) => `<article class="lp-card">${card.art}<div class="lp-card-copy"><div class="lp-card-title"><h3><a href="${e(siteOf(card.product))}" target="_blank" rel="noopener noreferrer">${e(card.name)}${newTab}</a></h3><span class="lp-num">${pad(i + 1)}</span></div><p>${e(card.blurb)}</p></div></article>`).join('')}</div>
</div></section>

<section class="lp-section" id="services" aria-labelledby="lp-services-title"><div class="lp-wrap"><div class="lp-panel">
<div class="lp-panel-side"><div class="lp-heading"><span class="lp-label">Services</span><h2 id="lp-services-title">What we build</h2></div><div class="lp-note"><span aria-hidden="true"></span><div><p>Got a task that eats your week? We’ll show you how AI can take it off your plate.</p><a class="lp-more" href="/contact/">Tell us about it${icon.out()}</a></div></div></div>
<ul class="lp-rows">${SERVICES.map(([name, tag], i) => `<li><a href="${serviceHref(tag)}"><span class="lp-num">${pad(i + 1)}</span><span class="lp-row-name">${e(name)}</span>${icon.out(20, '#A83A08')}</a></li>`).join('')}</ul>
</div></div></section>

<section class="lp-section" id="agents" aria-labelledby="lp-agents-title"><div class="lp-wrap"><div class="lp-sunny lp-agents">
<div class="lp-sunny-copy"><span class="lp-label">${sun(16)}Built in-house</span><h2 id="lp-agents-title">Meet our agents<span>.</span></h2><p>AI agents that work beside our team, and each one knows where its job ends and a person’s begins.</p>
<ul class="lp-agent-list">${AGENTS.map(([name, status, line, href, label]) => `<li><div class="lp-agent-head"><strong>${e(name)}</strong><span class="lp-agent-status${status === 'Live' ? ' is-live' : ''}">${e(status)}</span></div><p>${e(line)}</p>${href ? `<a href="${href}">${e(label)}${icon.right}</a>` : ''}</li>`).join('')}</ul>
<a class="lp-more" href="/products/agents/">How we built them${icon.out()}</a></div>
<div class="lp-agents-art">${serviceMotion('trio', 'Four agent cards. Olivia files an email on the right account. Sunny drafts an alert and an event as cards, and a person applies them. The website assistant answers from the site’s own pages. Lucia flags overdue work in her briefing.')}</div>
</div></div></section>

<section class="lp-section" id="process" aria-labelledby="lp-process-title"><div class="lp-wrap">
<div class="lp-section-head"><div class="lp-heading"><span class="lp-label">Process</span><h2 id="lp-process-title">How we work</h2></div><a class="lp-more" href="/process/">See how a project runs${icon.out()}</a></div>
<div class="lp-steps"><div class="lp-step"><span aria-hidden="true">01</span><h3>Discovery &amp; strategy</h3><p>Define the scope, prototype the idea and agree on a timeline.</p></div><svg class="lp-step-arrow" aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" fill="none"><path d="M4 56C28 14 52 66 78 40c8-8 16-10 26-8" stroke="#F26A1B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 9"></path><path d="M98 22l10 10-12 7" stroke="#D9500F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg><div class="lp-step"><span aria-hidden="true">02</span><h3>Development</h3><p>Build, test, launch and monitor the software.</p></div></div>
</div></section>

${ctaBand()}
</main>
${siteFooter()}
${guideLauncher()}`;
}

// "Tour Gohattan" is a real link to /studio/, so it works with no script, in a new
// tab, and for reduced motion. A plain click pushes in through the doors of the
// storefront photo, then loads the store, which opens on that same sidewalk.
export function mountLanding() {
  const app = document.getElementById('app');
  if (app && !app.children.length) app.innerHTML = renderLanding();
  const status = document.querySelector('[data-launch-status]');
  for (const tour of document.querySelectorAll('[data-tour-studio]')) launchFrom(tour, status);
  // Back from the studio restores this page from the back/forward cache mid-zoom.
  addEventListener('pageshow', () => { document.body.classList.remove('is-launching'); if (status) status.textContent = ''; });
  mountTouch();
}

// The hands close the gap as the page scrolls. The band's stage is sticky (landing.css),
// so the hands hold still on screen while they move. They start apart as the stage rises
// to the middle of the screen (half closed by the time it settles) and touch at 85% of the
// held stretch, so the touch lingers a moment before the band scrolls on. The approach
// eases out (slowest just before contact) and the spark lights over the last 12%. Only
// two custom properties are written, once per frame.
export function mountTouch() {
  const band = document.querySelector('[data-touch]');
  if (!band || !('IntersectionObserver' in window)) return;
  const stage = band.firstElementChild;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, lit = false;
  const paint = () => {
    frame = 0;
    if (still.matches) { band.style.removeProperty('--lp-apart'); band.style.removeProperty('--lp-lit'); band.classList.remove('is-lit'); lit = false; return; }
    const vh = innerHeight, stageH = stage.offsetHeight, travel = band.offsetHeight - stageH;
    const pinAt = Math.max(0, (vh - stageH) / 2);
    // 0 when the stage pins, `travel` when it lets go; negative while it is still rising.
    const held = pinAt - band.getBoundingClientRect().top;
    const from = pinAt - vh * .35, to = travel * .85;
    const p = to > from ? Math.min(1, Math.max(0, (held - from) / (to - from))) : 1;
    band.style.setProperty('--lp-apart', ((1 - p) ** 1.6).toFixed(4));
    band.style.setProperty('--lp-lit', Math.min(1, Math.max(0, (p - .88) / .12)).toFixed(3));
    if ((p >= 1) !== lit) { lit = p >= 1; band.classList.toggle('is-lit', lit); }
  };
  const request = () => { if (!frame) frame = requestAnimationFrame(paint); };
  new IntersectionObserver(([entry]) => {
    const on = entry.isIntersecting ? 'addEventListener' : 'removeEventListener';
    window[on]('scroll', request, { passive: true });
    window[on]('resize', request);
    request();
  }, { rootMargin: '50% 0px' }).observe(band);
  still.addEventListener('change', request);
}

// "Tour Gohattan" and the storefront photo both launch the studio. The photo is a frame of the
// studio itself (2026-12-21, Victor: "update this hero section with the latest updates for the
// game. its called Gohattan now"): shot head-on by day from the dev build's __studio.pose,
// doors centred where .lp-studio img's transform-origin pushes in.
function launchFrom(tour, status) {
  // Warm the store's document as soon as the visitor reaches for the button.
  const warm = () => { if (document.querySelector('link[data-studio-prefetch]')) return; const link = document.createElement('link'); link.rel = 'prefetch'; link.href = '/studio/'; link.dataset.studioPrefetch = ''; document.head.append(link); };
  tour.addEventListener('pointerenter', warm, { once: true });
  tour.addEventListener('focus', warm, { once: true });
  tour.addEventListener('touchstart', warm, { once: true, passive: true });
  tour.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    document.body.classList.add('is-launching');
    if (status) status.textContent = 'Opening the studio…';
    setTimeout(() => location.assign(tour.href), 700);
  });
}
