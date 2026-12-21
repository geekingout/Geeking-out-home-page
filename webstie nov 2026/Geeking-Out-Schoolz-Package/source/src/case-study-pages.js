// A case study for each product, at /products/<slug>/ (2026-12-14). Victor: "build
// dedicated detailed case studies for each product. so a button next to website that
// say Case Study". The products page keeps its cards; each card's "Case study" button
// opens the product's page here.
//
// Ground rules for the copy, so it stays true (the services pages' rules, plus two):
// - Every fact comes from the product's own code and records, or from its own public
//   website. The research is in SchoolzCMS docs/schools/geekingout.md, with what each
//   page deliberately leaves out.
// - Nothing is upgraded: no user counts, revenue, adoption or outcome numbers nobody has
//   given us, no invented quotes, and a feature that is planned is not described as live.
// - A model we call is not a model we trained. Where a product uses AI, the page says
//   which part, and what a person still checks.
import { PRODUCTS } from './content.ts';
import { SITE_ORIGIN, CASE_ROUTES } from './routes.ts';
import { e, pad, icon, dots, newTab } from './web-chrome.js';
import { glyph, serviceMotion } from './service-motion.js';
import { productShot } from './product-shots.js';
import { SERVICE_PAGES, servicePath, sectionHead, json, ORG } from './service-pages.js';
import { CASE_STUDIES } from './case-study-content.js';

const ROUTE = Object.fromEntries(CASE_ROUTES.map(r => [r.name, r]));
// A case study is a product card's, or carries its own `product` (the agents, 2026-12-21:
// not one of the eight products, so not in PRODUCTS or the studio's product wall; the 3D studio, the same day).
const product = cs => { const p = cs.product || PRODUCTS.find(item => item.name === cs.name); if (!p) throw new Error(`Product not found: ${cs.name}`); return p; };
/** The case study's URL for a PRODUCTS[].name, or null when it has none. */
export const casePath = name => (ROUTE[name] ? `/products/${ROUTE[name].slug}/` : null);
const check = glyph('check', 20);
const TINTS = ['#F3DBC4', '#E7DDC8', '#ECE2D0', '#F6C9A7'];

function art(p, tint, cs) {
  // No screenshot to show (the agents): the case study's own motion art, described by cs.art.
  if (cs.art) return `<div class="sv-hero-art cs-art" style="--tint:${tint}">${serviceMotion('trio', e(cs.art))}</div>`;
  // A case study may bring its own screenshots (the 3D studio: frames of the live street, not a website's top).
  const shot = cs.shot || productShot(p.name);
  if (!shot) return '';
  const phone = shot.mobile ? `<div class="pg-shot-phone"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="" decoding="async"></div>` : '';
  return `<div class="pg-product-art cs-art" style="--tint:${tint}"><div class="pg-shot"><div class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(p.domain)}</b></div><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="${e(shot.alt || `The ${p.name} website`)}" fetchpriority="high" decoding="async"></div>${phone}</div>`;
}

const external = (href, label, cls) => `<a class="${cls}" href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}${icon.out(16)}</a>`;
// A link to a page of this site (the agents' Ask Olivia and Meet Sunny) opens in place.
const link = (l, label, cls) => (l.internal ? `<a class="${cls}" href="${e(l.href)}">${label}${icon.right}</a>` : external(l.href, label, cls));

// ── The heading ────────────────────────────────────────────
export function caseHead(cs) {
  const p = product(cs), i = CASE_STUDIES.indexOf(cs);
  const [site, ...rest] = p.links;
  const glance = `<dl class="cs-glance">${cs.glance.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
  return `<section class="sv-hero cs-hero lp-dots" aria-labelledby="pg-title"><div class="lp-wrap">
<nav class="sv-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/products/">Products</a></li><li><span aria-current="page">${e(cs.title)} case study</span></li></ol></nav>
<div class="sv-hero-grid"><div class="sv-hero-copy"><span class="lp-label">Case study ${pad(i + 1)} / ${pad(CASE_STUDIES.length)} · ${e(p.category)}</span><h1 id="pg-title">${dots(cs.h1)}</h1><p class="pg-lead">${e(cs.lead)}</p><div class="sv-hero-actions">${link(site, site.internal ? e(site.label) : `Visit ${e(p.domain)}`, 'lp-btn')}${rest.map(l => link(l, e(l.label), 'sv-call')).join('')}</div></div>
${art(p, TINTS[i % TINTS.length], cs)}</div>${glance}
</div></section>`;
}

// ── The agents, one profile each (the agents case study) ───
// Where a product case study shows what we built, this one introduces each agent: its job,
// what it does day to day, where it stops, and what it runs on. An agent still being built
// would say so in its badge and in the future tense of its headings (none is, since 2026-12-21).
const TONES = { ink: 'ink', orange: 'orange', teal: 'teal', blue: 'blue' };
function agentProfiles(agents) {
  const card = (a, n) => {
    const live = a.status === 'Live';
    const go = a.link ? `<a class="cs-agent-link" href="${e(a.link[1])}">${e(a.link[0])}${icon.right}</a>` : '';
    return `<article class="cs-agent cs-agent--${TONES[a.tone] || 'ink'}" aria-labelledby="cs-agent-${n}"><div class="cs-agent-intro"><div class="cs-agent-top"><span class="cs-agent-icon">${glyph(a.icon, 26)}</span><span class="cs-agent-status${live ? ' is-live' : ''}">${e(a.status)}</span></div><span class="lp-label">${e(a.role)}</span><h3 id="cs-agent-${n}">${e(a.name)}</h3><p class="cs-agent-text">${e(a.text)}</p>${go}</div><div class="cs-agent-detail"><h4>${live ? 'Day to day' : 'What it will do'}</h4><ul>${a.does.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><h4>Where it stops</h4><p>${e(a.limit)}</p><h4>${live ? 'Runs on' : 'Will run on'}</h4><p>${e(a.runs)}</p></div></article>`;
  };
  return `<section class="lp-section" aria-labelledby="cs-agents-title"><div class="lp-wrap">${sectionHead('cs-agents-title', 'Meet the agents', agents.title, agents.intro)}<div class="cs-agents">${agents.items.map(card).join('')}</div></div></section>`;
}

// ── The page ───────────────────────────────────────────────
export function casePage(cs) {
  const p = product(cs), path = casePath(cs.name), url = `${SITE_ORIGIN}${path}`;
  const challenge = `<section class="lp-section" aria-labelledby="cs-challenge-title"><div class="lp-wrap"><div class="cs-story"><div class="lp-heading"><span class="lp-label">The challenge</span><h2 id="cs-challenge-title">${e(cs.challenge.title)}</h2></div><div class="cs-story-copy">${cs.challenge.text.map(t => `<p>${e(t)}</p>`).join('')}</div></div></div></section>`;
  const built = cs.built ? `<section class="lp-section" aria-labelledby="cs-built-title"><div class="lp-wrap">${sectionHead('cs-built-title', 'What we built', cs.built.title, cs.built.intro)}<ul class="sv-uses${cs.built.items.length === 4 ? ' sv-uses--four' : ''}">${cs.built.items.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>` : agentProfiles(cs.agents);
  const decisions = `<section class="lp-section" aria-labelledby="cs-how-title"><div class="lp-wrap"><div class="cs-how">${sectionHead('cs-how-title', 'Under the hood', cs.how.title, cs.how.intro)}<ol class="cs-decisions">${cs.how.items.map(([t, d], n) => `<li><span class="cs-decision-num" aria-hidden="true">${pad(n + 1)}</span><div><h3>${e(t)}</h3><p>${e(d)}</p></div></li>`).join('')}</ol><div class="cs-stack"><h3 class="lp-label">Built with</h3><ul class="sv-tags">${cs.stack.map(t => `<li>${e(t)}</li>`).join('')}</ul></div></div></div></section>`;
  const links = p.links.map(l => link(l, e(l.label === 'Website' || l.label === 'Web App' ? p.domain : l.label), 'pg-chip')).join('');
  const status = `<section class="lp-section" aria-labelledby="cs-status-title"><div class="lp-wrap"><div class="lp-panel sv-get-panel"><div class="sv-get"><div class="lp-heading"><span class="lp-label">Where it stands</span><h2 id="cs-status-title">${e(cs.status.title)}</h2></div><ul>${cs.status.items.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><div class="pg-links">${links}</div></div><div class="sv-fit cs-lessons"><h3>What we took from it</h3>${cs.lessons.map(t => `<p>${e(t)}</p>`).join('')}</div></div></div></section>`;
  const sp = SERVICE_PAGES.find(s => s.tag === cs.service);
  const service = sp ? `<section class="lp-section" aria-labelledby="cs-service-title"><div class="lp-wrap"><div class="su-team cs-service"><div class="su-team-copy"><span class="lp-label">Build something like it</span><h2 id="cs-service-title">${dots(cs.cta)}</h2><p>${e(cs.ctaText)}</p></div><div class="cs-service-links"><a class="lp-btn" href="${servicePath(sp.tag)}">${e(sp.name)}${icon.right}</a><a class="cs-service-call" href="/contact/">Or start a project${icon.out(16)}</a></div></div></div></section>` : '';
  const others = CASE_STUDIES.filter(other => other !== cs);
  const more = `<section class="lp-section" aria-labelledby="cs-more-title"><div class="lp-wrap">${sectionHead('cs-more-title', 'More case studies', 'Other products from the studio')}<ul class="sv-related">${others.map(other => { const op = product(other); return `<li><a href="${casePath(other.name)}"><span class="lp-label">${e(op.category)}</span><strong>${e(other.title)}</strong><span>${e(other.h1)}</span>${icon.out(18, '#A83A08')}</a></li>`; }).join('')}</ul></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: ROUTE[cs.name].doc, description: ROUTE[cs.name].desc, about: { '@id': `${url}#product` }, publisher: ORG },
      { '@type': 'SoftwareApplication', '@id': `${url}#product`, name: cs.title, url: p.links[0].internal ? `${SITE_ORIGIN}${p.links[0].href}` : p.links[0].href, description: p.desc, applicationCategory: cs.category, operatingSystem: cs.os, creator: ORG },
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Products', '/products/'], [`${cs.title} case study`, path]].map(([name, href], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITE_ORIGIN}${href}` })) },
    ],
  };
  return `${challenge}${built}${decisions}${status}${service}${more}${json(ld)}`;
}

export { CASE_STUDIES };
