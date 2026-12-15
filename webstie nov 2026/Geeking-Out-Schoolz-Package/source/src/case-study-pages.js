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
import { glyph } from './service-motion.js';
import { productShot } from './product-shots.js';
import { SERVICE_PAGES, servicePath, sectionHead, json, ORG } from './service-pages.js';
import { CASE_STUDIES } from './case-study-content.js';

const ROUTE = Object.fromEntries(CASE_ROUTES.map(r => [r.name, r]));
const product = name => { const p = PRODUCTS.find(item => item.name === name); if (!p) throw new Error(`Product not found: ${name}`); return p; };
/** The case study's URL for a PRODUCTS[].name, or null when it has none. */
export const casePath = name => (ROUTE[name] ? `/products/${ROUTE[name].slug}/` : null);
const check = glyph('check', 20);
const TINTS = ['#F3DBC4', '#E7DDC8', '#ECE2D0', '#F6C9A7'];

function art(p, tint) {
  const shot = productShot(p.name);
  if (!shot) return '';
  const phone = shot.mobile ? `<div class="pg-shot-phone"><img src="${e(shot.mobile)}" width="${shot.mobileSize[0]}" height="${shot.mobileSize[1]}" alt="" decoding="async"></div>` : '';
  return `<div class="pg-product-art cs-art" style="--tint:${tint}"><div class="pg-shot"><div class="lp-browser-bar" aria-hidden="true"><i></i><i></i><i></i><b>${e(p.domain)}</b></div><img src="${e(shot.desktop)}" width="${shot.desktopSize[0]}" height="${shot.desktopSize[1]}" alt="The ${e(p.name)} website" fetchpriority="high" decoding="async"></div>${phone}</div>`;
}

const external = (href, label, cls) => `<a class="${cls}" href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}${icon.out(16)}</a>`;

// ── The heading ────────────────────────────────────────────
export function caseHead(cs) {
  const p = product(cs.name), i = PRODUCTS.indexOf(p);
  const [site, ...rest] = p.links;
  const glance = `<dl class="cs-glance">${cs.glance.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
  return `<section class="sv-hero cs-hero lp-dots" aria-labelledby="pg-title"><div class="lp-wrap">
<nav class="sv-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/products/">Products</a></li><li><span aria-current="page">${e(cs.title)} case study</span></li></ol></nav>
<div class="sv-hero-grid"><div class="sv-hero-copy"><span class="lp-label">Case study ${pad(i + 1)} / ${pad(PRODUCTS.length)} · ${e(p.category)}</span><h1 id="pg-title">${dots(cs.h1)}</h1><p class="pg-lead">${e(cs.lead)}</p><div class="sv-hero-actions">${external(site.href, `Visit ${e(p.domain)}`, 'lp-btn')}${rest.map(link => external(link.href, e(link.label), 'sv-call')).join('')}</div></div>
${art(p, TINTS[i % TINTS.length])}</div>${glance}
</div></section>`;
}

// ── The page ───────────────────────────────────────────────
export function casePage(cs) {
  const p = product(cs.name), path = casePath(cs.name), url = `${SITE_ORIGIN}${path}`;
  const challenge = `<section class="lp-section" aria-labelledby="cs-challenge-title"><div class="lp-wrap"><div class="cs-story"><div class="lp-heading"><span class="lp-label">The challenge</span><h2 id="cs-challenge-title">${e(cs.challenge.title)}</h2></div><div class="cs-story-copy">${cs.challenge.text.map(t => `<p>${e(t)}</p>`).join('')}</div></div></div></section>`;
  const built = `<section class="lp-section" aria-labelledby="cs-built-title"><div class="lp-wrap">${sectionHead('cs-built-title', 'What we built', cs.built.title, cs.built.intro)}<ul class="sv-uses${cs.built.items.length === 4 ? ' sv-uses--four' : ''}">${cs.built.items.map(([ic, t, d]) => `<li><span class="sv-uses-icon">${glyph(ic)}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></div></section>`;
  const decisions = `<section class="lp-section" aria-labelledby="cs-how-title"><div class="lp-wrap"><div class="cs-how">${sectionHead('cs-how-title', 'Under the hood', cs.how.title, cs.how.intro)}<ol class="cs-decisions">${cs.how.items.map(([t, d], n) => `<li><span class="cs-decision-num" aria-hidden="true">${pad(n + 1)}</span><div><h3>${e(t)}</h3><p>${e(d)}</p></div></li>`).join('')}</ol><div class="cs-stack"><h3 class="lp-label">Built with</h3><ul class="sv-tags">${cs.stack.map(t => `<li>${e(t)}</li>`).join('')}</ul></div></div></div></section>`;
  const links = p.links.map(link => external(link.href, e(link.label === 'Website' || link.label === 'Web App' ? p.domain : link.label), 'pg-chip')).join('');
  const status = `<section class="lp-section" aria-labelledby="cs-status-title"><div class="lp-wrap"><div class="lp-panel sv-get-panel"><div class="sv-get"><div class="lp-heading"><span class="lp-label">Where it stands</span><h2 id="cs-status-title">${e(cs.status.title)}</h2></div><ul>${cs.status.items.map(t => `<li>${check}<span>${e(t)}</span></li>`).join('')}</ul><div class="pg-links">${links}</div></div><div class="sv-fit cs-lessons"><h3>What we took from it</h3>${cs.lessons.map(t => `<p>${e(t)}</p>`).join('')}</div></div></div></section>`;
  const sp = SERVICE_PAGES.find(s => s.tag === cs.service);
  const service = sp ? `<section class="lp-section" aria-labelledby="cs-service-title"><div class="lp-wrap"><div class="su-team cs-service"><div class="su-team-copy"><span class="lp-label">Build something like it</span><h2 id="cs-service-title">${dots(cs.cta)}</h2><p>${e(cs.ctaText)}</p></div><div class="cs-service-links"><a class="lp-btn" href="${servicePath(sp.tag)}">${e(sp.name)}${icon.right}</a><a class="cs-service-call" href="/contact/">Or start a project${icon.out(16)}</a></div></div></div></section>` : '';
  const others = CASE_STUDIES.filter(other => other !== cs);
  const more = `<section class="lp-section" aria-labelledby="cs-more-title"><div class="lp-wrap">${sectionHead('cs-more-title', 'More case studies', 'Other products from the studio')}<ul class="sv-related">${others.map(other => { const op = product(other.name); return `<li><a href="${casePath(other.name)}"><span class="lp-label">${e(op.category)}</span><strong>${e(other.title)}</strong><span>${e(other.h1)}</span>${icon.out(18, '#A83A08')}</a></li>`; }).join('')}</ul></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: ROUTE[cs.name].doc, description: ROUTE[cs.name].desc, about: { '@id': `${url}#product` }, publisher: ORG },
      { '@type': 'SoftwareApplication', '@id': `${url}#product`, name: cs.title, url: p.links[0].href, description: p.desc, applicationCategory: cs.category, operatingSystem: cs.os, creator: ORG },
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Products', '/products/'], [`${cs.title} case study`, path]].map(([name, href], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITE_ORIGIN}${href}` })) },
    ],
  };
  return `${challenge}${built}${decisions}${status}${service}${more}${json(ld)}`;
}

export { CASE_STUDIES };
