// Every page of the regular website except the homepage (2026-12-09), in the
// "Homepage — warm tonal" style. Copy comes from content.ts verbatim; the page
// headings reuse the lines the store's panels carried. Rendered to static HTML at
// build time; web-main.js adds the menu, the contact form, the guide and the arcade.
import { FOUNDED, PHONE_DISPLAY, PHONE_TEL, WHATSAPP, EMAIL, SERVICES, PRODUCTS, TEAM, QUOTES, PHILOSOPHY, PROCESS, FAQ, SOCIAL, TERMS, PRIVACY } from './content.ts';
import { productShot } from './product-shots.js';
import { renderConcierge } from './concierge.js';
import { e, pad, newTab, mark, icon, dots, siteHeader, siteFooter, pageHead, ctaBand, guideLauncher, PARTNER } from './web-chrome.js';
import { contactForm, nextSteps } from './web-form.js';
import { SERVICE_PAGES, servicesHub, servicesHubHead, serviceHead, servicePage, servicePath, json } from './service-pages.js';
import { sunnyHead, sunnyPage } from './sunny-page.js';
import { educationHead, educationPage } from './education-page.js';
import { CASE_STUDIES, caseHead, casePage, casePath } from './case-study-pages.js';
import { SITE_ORIGIN } from './routes.ts';
import { serviceMotion } from './service-motion.js';

const external = (href, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}</a>`;
const more = (href, label) => `<a class="lp-more" href="${href}">${label}${icon.out()}</a>`;
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ── Services ───────────────────────────────────────────────
// The hub and each service's own page live in service-pages.js (2026-12-13).

// ── Products ───────────────────────────────────────────────
const TINTS = ['#F3DBC4', '#E7DDC8', '#4A3A2E'];
function productArt(p, i) {
  const shot = productShot(p.name);
  if (!shot) return '';
  const phone = shot.mobile ? `<div class="pg-shot-phone"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="" loading="lazy" decoding="async"></div>` : '';
  return `<div class="pg-product-art" style="--tint:${TINTS[i % TINTS.length]}"><div class="pg-shot"><div class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(p.domain)}</b></div><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="The ${e(p.name)} website" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></div>${phone}</div>`;
}
// "Case study" sits right after the product's own site (2026-12-14): an internal link,
// so it is the filled chip and carries no new-tab arrow.
function productLinks(p) {
  const chips = p.links.map(link => (link.internal ? `<a class="pg-chip" href="${e(link.href)}">${e(link.label)}${icon.right}</a>` : external(link.href, `${e(link.label)}${icon.out(14)}`, 'pg-chip')));
  const path = casePath(p.name);
  if (path) chips.splice(1, 0, `<a class="pg-chip pg-chip--solid" href="${path}">Case study<span class="lp-sr">: ${e(p.name)}</span>${icon.right}</a>`);
  return chips.join('');
}
function products() {
  return `<section class="lp-section" aria-label="Our products"><div class="lp-wrap"><div class="pg-products">${PRODUCTS.map((p, i) => `<article class="pg-product" id="${slug(p.name)}" aria-labelledby="prd-${i}">${productArt(p, i)}<div class="pg-product-copy"><div class="pg-product-top"><span class="lp-label">${e(p.category)}</span><span class="lp-num">${pad(i + 1)} / ${pad(PRODUCTS.length)}</span></div><h2 id="prd-${i}">${e(p.name)}</h2><p class="pg-product-outcome">${e(p.outcome)}</p><p>${e(p.desc)}</p><div class="pg-links">${productLinks(p)}</div></div></article>`).join('')}</div></div></section>`;}

// Our own agents (2026-12-21): at the top of the page (Victor: "lets put the agent on the
// top of the page"), in a band of their own above the eight products, so the
// page's "8 products of our own" still counts products. Same card as a product, with the
// case study's motion art where a product has its screenshots. The 3D studio joined them the
// same day, with frames of the live street (Victor: "do a case study for .../studio/").
function agentsBand() {
  const [agents, studio] = ['AGENTS', '3D STUDIO'].map(name => CASE_STUDIES.find(c => c.name === name));
  const card = (cs, id, num, art) => { const p = cs.product; return `<article class="pg-product" id="${id}" aria-labelledby="prd-${id}">${art}<div class="pg-product-copy"><div class="pg-product-top"><span class="lp-label">${e(p.category)}</span><span class="lp-num">${e(num)}</span></div><h3 class="pg-product-name" id="prd-${id}">${e(p.name)}</h3><p class="pg-product-outcome">${e(p.outcome)}</p><p>${e(p.desc)}</p><div class="pg-links">${productLinks(p)}</div></div></article>`; };
  const shot = studio.shot;
  const studioArt = `<div class="pg-product-art" style="--tint:#E7DDC8"><div class="pg-shot"><div class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(studio.product.domain)}</b></div><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="${e(shot.alt)}" loading="lazy" decoding="async"></div><div class="pg-shot-phone"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="" loading="lazy" decoding="async"></div></div>`;
  return `<section class="lp-section pg-agents" aria-labelledby="pg-agents-title"><div class="lp-wrap"><div class="lp-section-head"><div class="lp-heading"><span class="lp-label">Built in-house</span><h2 id="pg-agents-title">What we built for ourselves</h2></div><p class="pg-head-note">The AI agents behind our own work, and the 3D studio this website opens into: what each one does, and how it’s built.</p></div><div class="pg-products">${card(agents, 'agents', 'Olivia · Lucia · Sunny · Website assistant', `<div class="pg-product-art pg-product-art--motion" style="--tint:#F3DBC4">${serviceMotion('trio')}</div>`)}${card(studio, 'the-studio', 'three.js · WebGL 2', studioArt)}</div></div></section>`;
}

// ── About ──────────────────────────────────────────────────
// Industries and the archive (2026-12-10): Victor's own photos, each in a frame of its own.
const ind = paths => `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const INDUSTRIES = [
  ['TV & film', '<rect x="3" y="9" width="18" height="11" rx="1.5"></rect><path d="M3 9l1.4-4.3 16-1.4L21 8M8.2 4.1l2.4 4.6M14.4 3.6l2.4 4.8"></path>'],
  ['Real estate', '<path d="M3.5 11L12 4l8.5 7"></path><path d="M6 9.5V20h12V9.5"></path><path d="M10 20v-5h4v5"></path>'],
  ['Travel', '<path d="M2.5 13.2l7.6 1.2 3.4 6.6 1.9-.9-1.4-6.9 5.3-4.8a1.8 1.8 0 0 0-2.5-2.5l-4.8 5.3-6.9-1.4z"></path>'],
  ['Education', '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"></path><path d="M6.5 11v4.5c3 2.4 8 2.4 11 0V11M21.5 9v5"></path>'],
  ['Non-profits', '<path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"></path>'],
  ['Government', '<path d="M3 9.5L12 4l9 5.5z"></path><path d="M5.5 10.5v7M10 10.5v7M14 10.5v7M18.5 10.5v7M3 20h18"></path>'],
  ['Legal', '<path d="M12 4v16M8 20h8M5 7h14"></path><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"></path>'],
  ['Fintech', '<path d="M4 4v16h16"></path><path d="M7.5 15l3.5-3.5 3 3 5-6"></path><path d="M15.5 8.5H19V12"></path>'],
  ['Gaming', '<path d="M7 8h10a4.5 4.5 0 0 1 4.3 5.8l-1 3.4a2.2 2.2 0 0 1-3.8.8L14.5 16h-5l-2 2a2.2 2.2 0 0 1-3.8-.8l-1-3.4A4.5 4.5 0 0 1 7 8z"></path><path d="M8 10.8v3M6.5 12.3h3M15.5 11.3h.01M17.2 13.3h.01"></path>'],
  ['Healthcare', '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"></path>'],
  ['Media & advertising', '<path d="M4 10v4h3l8 4V6l-8 4z"></path><path d="M18.5 9.5a3.5 3.5 0 0 1 0 5M7 14l1.4 5h2.4l-1.2-4.4"></path>'],
];
// One wall for every photo (2026-12-10, Victor: "just put the pic all together"): the
// studio's past, its film and TV sets, and the two awards, mixed. Only the Claude Code
// Partner badge stands apart. Captions say only what each photo shows; on the sets that is
// a pass, a chair or a set, never a role on the production.
// Frame kinds: polaroid (with tape), wood, film, screen, gilt.
const PHOTOS = [
  ['award-2019', 800, 800, 'gilt', -1.5, 'Technology Elite Awards 2019: Best Multi-Disciplinary Software Development Firm, NYC.', 'The Technology Elite Awards 2019 plaque from US Business News, naming Geeking Out, LLC Best Multi-Disciplinary Software Development Firm, NYC, beside a small Statue of Liberty'],
  ['first-desk', 450, 800, 'polaroid tape', 2, 'The early days: three monitors, zero empty desk.', 'A crowded desk with three monitors, papers and a laptop covered in GeekingOut.net, Google, Urban Tech and Hunch stickers'],
  ['set-orange-chair', 800, 800, 'polaroid tape', -2, 'Orange Is the New Black: a chair on set.', 'A director’s chair on a city sidewalk with Orange Is the New Black printed on its back, crew and chairs behind it'],
  ['team-meeting', 800, 533, 'wood', 1.5, 'Team huddle, with one of us on the big screen.', 'Four team members at laptops under a screen showing the Geeking Out Smart Business Solutions logo and a teammate on a video call'],
  ['set-street-shoot', 800, 600, 'film', 1, 'Track, crane and boom on a street shoot.', 'A film crew in winter coats on a courtyard between brick apartment buildings, a camera crane on a dolly track and a boom microphone overhead'],
  ['set-boardwalk-pass', 450, 800, 'polaroid', 2, 'Boardwalk Empire, season 5: a cast pass.', 'A laminated pass on a red lanyard reading Season 5, Boardwalk Empire, Bootleg Productions, Cast'],
  ['video-gear', 800, 600, 'film', -1, 'On location with the video kit.', 'A professional video camera, sound recorder, headphones and boom microphone on a laptop with a GeekingOut.net sticker'],
  ['ey-2021', 800, 396, 'gilt', 1, 'EY Entrepreneurs Access Network: the 2021 inaugural cohort.', 'EY announcement congratulating Victor Alarcon of Geeking Out LLC, New York, on the 2021 inaugural cohort of the EY Entrepreneurs Access Network'],
  ['set-violent-year-chair', 597, 800, 'polaroid tape', -1.5, 'A Most Violent Year: a chair on set.', 'A wooden director’s chair with A Most Violent Year printed on its black back, a cart of gear behind it'],
  ['about-screen', 800, 532, 'screen', 1.5, 'Showing off an earlier About page.', 'Two team members at laptops in front of a screen showing an earlier Geeking Out About Us page'],
  ['set-soundstage', 800, 800, 'wood', -1, 'Inside a soundstage: stands racked, walls going up.', 'Inside a soundstage: a rack of silver light stands beside a walkway, wooden set walls being framed and lighting rigged overhead'],
  ['table-tent', 450, 800, 'polaroid tape', 1.5, 'Back when we were GeekingOut.net.', 'A GeekingOut.net table sign with an earlier round logo on a conference table'],
  ['set-interview', 800, 600, 'screen', -1.5, 'Lights, lav mic and a recorder: an interview setup.', 'An interview being set up in an office: a man in a suit with a lapel microphone sits by a desk, a light panel and a camera on a tripod in front of him, while a crew member works a sound recorder'],
  ['conference-room', 800, 600, 'wood', 1, 'The Smart Business Solutions years.', 'A meeting room with a screen showing the Geeking Out Smart Business Solutions logo, a spotlight lamp and a laptop'],
  ['set-broken-city', 600, 800, 'polaroid', -2.5, 'Broken City: a cast and crew pass.', 'A pass reading Broken City, Georgia Film Fund Seven Productions, LLC, Cast / Crew, held up on a clip'],
  ['patch', 600, 800, 'polaroid', 2, 'Patch on, on site at a school.', 'A Geeking Out patch on a navy polo shirt, in a classroom'],
  ['set-classroom-shoot', 800, 450, 'film', -1, 'Mic check before a classroom shoot.', 'A crew member fitting a microphone on a young man in a shirt and tie in a classroom, two cameras on tripods and a light set up by the window'],
  ['glasses', 800, 533, 'polaroid tape', 2.5, 'Yes, there were Geeking Out | NYC glasses.', 'A pair of glasses in a black case printed GEEKING OUT | NYC, on a matching cleaning cloth'],
];
function about() {
  const years = Math.max(0, new Date().getFullYear() - FOUNDED);
  const facts = [[String(FOUNDED), 'Founded in New York City'], [`${years}+`, 'Years building and supporting production software'], ['500+', 'Websites launched'], ['100+', 'Web applications built'], ['60+', 'Mobile apps shipped'], [String(PRODUCTS.length), 'Products of our own and ideas in development'], ['3M+', 'Active users across our apps'], ['20+', 'Industries served']];
  const frame = ([name, w, h, kind, tilt, caption, alt]) => `<figure class="pg-frame ${kind.split(' ').map(k => `pg-frame--${k}`).join(' ')}" style="--tilt:${tilt}deg"><div class="pg-frame-pic"><img src="/images/legacy/${name}.webp" width="${w}" height="${h}" alt="${e(alt)}" loading="lazy" decoding="async"></div><figcaption>${e(caption)}</figcaption></figure>`;
  return `<section class="lp-section" aria-label="Our story"><div class="lp-wrap pg-split">
<a class="pg-photo-link" href="/studio/" aria-label="Walk into Gohattan, our 3D studio"><img class="pg-photo" src="/images/landing/gohattan-day-960.webp" width="960" height="540" alt="" loading="lazy" decoding="async"><span class="lp-studio-cta" aria-hidden="true"><i></i>Walk in</span></a>
<div class="pg-prose"><span class="lp-label">Upper East Side · New York City</span><p>We’ve been building software in New York City since ${FOUNDED}: websites, web platforms, mobile apps and, now, AI agents. Along the way we’ve built for TV and film, real estate, travel, education, non-profits, government, legal, fintech and gaming, and picked up a few awards.</p><p>Our in-house team brings strategy, design, engineering, data, and AI together under one roof. Whether you need a high-performing website, a secure web platform, a mobile app, or intelligent agents that streamline your operations, you’ll work directly with the people building it.</p><p>From the first idea to launch—and every improvement that follows—we’re here to help you move faster, reduce complexity, and create technology that delivers real results.</p><div class="pg-inline-links">${more('/team/', 'Meet the team')}${more('/process/', 'How we work')}${more('/philosophy/', 'How we think')}</div></div>
</div></section>
<section class="lp-section" aria-labelledby="about-industries"><div class="lp-wrap"><div class="lp-section-head"><div class="lp-heading"><span class="lp-label">Industries</span><h2 id="about-industries">Who we’ve built for</h2></div><p class="pg-head-note">More than twenty industries since ${FOUNDED}. A few of them:</p></div>
<ul class="pg-industries">${INDUSTRIES.map(([name, paths]) => `<li>${ind(paths)}<span>${e(name)}</span></li>`).join('')}<li class="pg-industries-more"><strong>20+</strong><span>industries in all</span></li></ul></div></section>
<section class="lp-section" aria-labelledby="about-numbers"><div class="lp-wrap"><div class="lp-panel pg-facts-panel"><div class="lp-heading"><span class="lp-label">Since ${FOUNDED}</span><h2 id="about-numbers">By the numbers</h2></div><dl class="pg-facts">${facts.map(([value, label]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl></div></div></section>
<section class="lp-section" id="archive" aria-labelledby="about-archive"><div class="lp-wrap"><div class="pg-wall"><div class="lp-section-head"><div class="lp-heading"><span class="lp-label">From the archive</span><h2 id="about-archive">${years} years of geeking out</h2></div><p class="pg-head-note">Studios, sets, shoots and a couple of awards. Logos changed; the building never stopped.</p></div>
<div class="pg-archive">${PHOTOS.map(frame).join('')}</div></div></div></section>
<section class="lp-section" aria-label="Partner badge and the 3D studio"><div class="lp-wrap pg-pair">
<a class="pg-card pg-badge" href="${PARTNER.href}" target="_blank" rel="noopener noreferrer"><img src="/images/claude-partner-badge.png" alt="Claude Code Partner badge" width="180" height="180" loading="lazy" decoding="async"><span><span class="lp-label">Our partnerships</span><strong>Claude Code Partner</strong><span class="pg-card-link">View the badge on Credly${icon.out()}</span>${newTab}</span></a>
<a class="pg-card pg-studio-card" href="/studio/"><span class="lp-label">Gohattan · The 3D studio</span><strong>Tour Gohattan</strong><span>Walk our block of New York in 3D and into the Geeking Out studio: our services, products, team, arcade and Olivia, our AI guide, who answers questions.</span><span class="pg-card-link">Tour Gohattan${icon.right}</span></a>
</div><p class="lp-wrap pg-aside">Based in New York. Building for businesses in New York and beyond.</p></section>`;
}

// ── Philosophy ─────────────────────────────────────────────
function philosophy() {
  return `<section class="lp-section" aria-label="What we believe"><div class="lp-wrap"><div class="lp-steps pg-three">${PHILOSOPHY.map(p => `<div class="lp-step"><span aria-hidden="true">${e(p.number)}</span><h2>${e(p.title)}</h2><p>${e(p.description)}</p></div>`).join('')}</div><div class="pg-inline-links pg-after">${more('/process/', 'How a project runs')}${more('/about/', 'Our story')}</div></div></section>`;
}

// ── Team ───────────────────────────────────────────────────
const PORTRAITS = ['#ECE2D0', '#F3DBC4', '#2B211A', '#E7DDC8', '#F6C9A7'];
// Everyone gets the Geeking Out glasses (2026-12-10): the eyes follow the pointer and
// blink now and then (web-main.js). No photo of anyone is invented.
const SPECS = '<svg class="pg-specs" viewBox="0 0 124 46" aria-hidden="true"><path class="pg-specs-arm" d="M4 14L0 10M120 14l4-4"></path><rect class="pg-lens" x="4" y="5" width="50" height="36" rx="13"></rect><rect class="pg-lens" x="70" y="5" width="50" height="36" rx="13"></rect><path class="pg-specs-bridge" d="M54 19c2.6-4 13.4-4 16 0"></path><g class="pg-pupils"><circle cx="29" cy="23" r="7.5"></circle><circle cx="95" cy="23" r="7.5"></circle><circle class="pg-glint" cx="31.5" cy="20" r="2"></circle><circle class="pg-glint" cx="97.5" cy="20" r="2"></circle></g><g class="pg-lids"><rect x="6" y="7" width="46" height="32" rx="11"></rect><rect x="72" y="7" width="46" height="32" rx="11"></rect></g></svg>';
function team() {
  return `<section class="lp-section" aria-label="The team"><div class="lp-wrap"><p class="pg-team-hint" data-team-hint hidden>Say hi. They’re watching your cursor.</p><ul class="pg-team">${TEAM.map((person, i) => {
    const bg = PORTRAITS[i % PORTRAITS.length], dark = bg === '#2B211A';
    return `<li class="pg-person"><div class="pg-portrait" style="--bg:${bg};--fg:${dark ? '#F5EEE2' : '#2B211A'}" aria-hidden="true">${person.photo ? `<img src="${e(person.photo)}" alt="" width="480" height="600" loading="lazy" decoding="async">` : `${SPECS}<span>${e(person.name.slice(0, 1))}</span>`}<i>${pad(i + 1)}</i></div><h2>${e(person.name)}</h2><p>${e(person.role)}</p>${person.bio ? `<p class="pg-bio">${e(person.bio)}</p>` : ''}${person.linkedin ? `<a class="lp-more" href="${e(person.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn<span class="lp-sr"> for ${e(person.name)} (opens in a new tab)</span>${icon.out()}</a>` : ''}</li>`;
  }).join('')}</ul></div></section>`;
}

// ── Process ────────────────────────────────────────────────
const ARROW = '<svg class="lp-step-arrow" aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" fill="none"><path d="M4 56C28 14 52 66 78 40c8-8 16-10 26-8" stroke="#F26A1B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 9"></path><path d="M98 22l10 10-12 7" stroke="#D9500F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
function process() {
  const phases = [['Discovery & strategy', 'Define the scope, prototype the idea and agree on a timeline.'], ['Development', 'Build, test, launch and monitor the software.']];
  const card = (phase, i) => `<div class="lp-step pg-phase"><span aria-hidden="true">${pad(i + 1)}</span><p class="lp-label">${e(phase.phase.split(' – ')[0])}</p><h2>${e(phases[i][0])}</h2><p>${e(phases[i][1])}</p><ol>${phase.steps.map((step, j) => `<li><span class="lp-num">${pad(j + 1)}</span>${e(step)}</li>`).join('')}</ol></div>`;
  return `<section class="lp-section" aria-label="The two phases of a project"><div class="lp-wrap"><div class="lp-steps">${card(PROCESS[0], 0)}${ARROW}${card(PROCESS[1], 1)}</div>
<div class="lp-note pg-note pg-after"><span aria-hidden="true"></span><p>Not sure what is worth building? Start with an <a href="${servicePath('strategy')}">AI Audit &amp; Strategy Sprint</a>.</p></div></div></section>`;
}

// ── Questions & answers ────────────────────────────────────
function faq() {
  return `<section class="lp-section" aria-label="Questions and answers"><div class="lp-wrap pg-narrow"><div class="pg-faq">${FAQ.map((item, i) => `<details><summary><span class="lp-num">${pad(i + 1)}</span><h2>${e(item.question)}</h2><span class="pg-plus" aria-hidden="true"></span></summary><p>${e(item.answer)}</p></details>`).join('')}</div><p class="pg-aside">Still wondering? <a href="/concierge/">Ask our guide</a> or email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></div></section>${json(faqData())}`;
}
// The same questions as structured data (2026-12-18), built from the list the page
// draws, so the two cannot disagree. verify-site.mjs checks each one against the page.
function faqData() {
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'FAQPage', mainEntity: FAQ.map(item => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` }, { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${SITE_ORIGIN}/faq/` }] },
  ] };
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
// The form and "What happens next" are shared with the service pages (web-form.js).
export { contactForm };
function contact() {
  return `<section class="lp-section" aria-label="Start a project"><div class="lp-wrap pg-contact">
<div class="pg-contact-side">${nextSteps()}</div>
<div class="pg-card pg-form-card">${contactForm()}</div>
</div></section>`;
}

// ── Ask our guide ──────────────────────────────────────────
function concierge() {
  return `<section class="lp-section" aria-label="Ask Olivia"><div class="lp-wrap pg-narrow"><div class="pg-card pg-guide">${renderConcierge()}</div><p class="pg-aside">Rather talk to a person? <a href="/contact/">Start a project</a> or call <a href="${PHONE_TEL}">646-883-4335</a>.</p></div></section>`;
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
  services: { label: 'Services', title: 'Your next big thing.<br>Our kind of thing.', lead: 'Your one-stop-shop for everything AI & software.', body: servicesHub, head: servicesHubHead },
  products: { label: `${PRODUCTS.length} products of our own`, title: 'Ideas take shape.<br>Explore the work.', lead: 'Discover our own software, from products you can use today to new ideas in development.', body: () => agentsBand() + products() },
  about: { label: `Our story · Since ${FOUNDED}`, title: 'Let’s build something<br>people love to use.', lead: 'Since 2007, Geeking Out has helped businesses turn ambitious ideas into reliable, scalable digital products.', body: about },
  philosophy: { label: 'Our philosophy', title: 'Good work starts<br>with good questions.', lead: 'Curiosity first. Clear communication throughout. Technology that earns its place.', body: philosophy },
  team: { label: 'The team', title: 'Friendly faces.<br>Expert minds.', lead: 'We’re easy to work with. Meet the in-house engineers, product, marketing and accounts team behind Geeking Out.', body: team },
  process: { label: 'How we work', title: 'A clear path<br>from idea to launch.', lead: 'Specifications, prototypes, estimates, development, deployment, and the work that comes after.', body: process },
  faq: { label: `Questions & answers · ${FAQ.length} answers`, title: 'Any questions?', lead: 'Answers to what we get asked most. If yours isn’t here, ask us directly.', body: faq },
  testimonials: { label: 'Client feedback', title: 'Good people.<br>Good words.', lead: 'Read what our clients say about working with the Geeking Out team.', body: testimonials },
  social: { label: 'Stay connected', title: 'Stay connected.', lead: 'A question, an idea, or just a hello. Here’s where to find us.', body: connect },
  contact: { label: 'The front counter', title: 'Start your project.', lead: 'Describe your idea, and we’ll get in touch.', body: contact, cta: false },
  concierge: { label: 'A friendly hand', title: 'Ask Olivia.', lead: 'Olivia, our AI guide, answers questions about services, pricing and timelines, any time of day.', body: concierge, cta: false },
  arcade: { label: 'Off the clock · 4 games', title: 'The arcade.', lead: 'Take a quick break with Breakout, Snake, Asteroids, and Invaders. Choose a game and play with your keyboard or the touch controls.', body: arcade },
  terms: { label: 'The details', title: 'Terms of service.', lead: 'The terms for using geekingout.net.', body: () => legal(TERMS), cta: false },
  privacy: { label: 'Your information', title: 'Privacy policy.', lead: 'How we collect, use, and protect your information.', body: () => legal(PRIVACY), cta: false },
  notFound: { label: 'Looks like a wrong turn', title: 'This door doesn’t open.', lead: 'The page you’re looking for isn’t here. One of these might be what you were after.', body: notFound, extra: `<div class="pg-head-actions"><a class="lp-btn" href="/">Back to home${icon.right}</a></div>` },
};

// Each service's own page (2026-12-13): its form is the call to action, so no orange band.
for (const sp of SERVICE_PAGES) PAGES_WEB[`service-${sp.tag}`] = { head: () => serviceHead(sp), body: () => servicePage(sp), cta: false, nav: 'services' };
// Sunny's page (2026-12-14): its form is the call to action, as on a service page.
PAGES_WEB.sunny = { head: sunnyHead, body: sunnyPage, cta: false };
// Education's page (2026-12-18): its form is the call to action too.
PAGES_WEB.education = { head: educationHead, body: educationPage, cta: false, nav: 'services' };
// A case study per product (2026-12-14): the orange call to action closes each one.
for (const cs of CASE_STUDIES) PAGES_WEB[`case-${casePath(cs.name).split('/')[2]}`] = { head: () => caseHead(cs), body: () => casePage(cs), nav: cs.name === 'AGENTS' ? 'case-agents' : 'products' };

export const WEB_PAGE_KEYS = Object.keys(PAGES_WEB);

/** The whole body markup for a page of the regular website. */
export function renderWebPage(key) {
  const page = PAGES_WEB[key] || PAGES_WEB.notFound;
  return `${siteHeader(page.nav || key)}
<main id="main" data-page="${e(key)}">
${page.head ? page.head(page) : pageHead(page)}
${page.body()}
${page.cta === false ? '' : ctaBand()}
</main>
${siteFooter()}${key === 'concierge' ? '' : `\n${guideLauncher()}`}`;
}

export { dots, mark };
