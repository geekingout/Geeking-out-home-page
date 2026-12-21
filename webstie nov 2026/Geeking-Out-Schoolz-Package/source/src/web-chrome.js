// The regular website's shared chrome (2026-12-09): header, footer, page heading and
// the orange call to action, in the "Homepage — warm tonal" style. geekingout.net is
// a conventional multi-page site again; the 3D studio at /studio/ is optional and
// reached from the homepage's "Tour the studio" button and the footer.
// Plain strings only, so the build renders every page to static HTML.
import { EMAIL, PHONE_TEL, WHATSAPP, SOCIAL } from './content.ts';

export const e = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = n => String(n).padStart(2, '0');
export const newTab = '<span class="lp-sr"> (opens in a new tab)</span>';

// The g● mark: a G and an orange O.
export const mark = (w, h, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 68 36" fill="none" stroke-width="6"><path d="M27.19 10.29A12 12 0 1 0 30 18H20" stroke="#2B211A"></path><circle cx="50" cy="18" r="12" stroke="#F26A1B"></circle></svg>`;
export const icon = {
  out: (s = 16, stroke = 'currentColor') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12L12 4M6 4h6v6"></path></svg>`,
  right: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h12M10 4l5 5-5 5"></path></svg>',
  down: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5"></path></svg>',
  menu: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h14M3 14h14"></path></svg>',
  close: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l10 10M14 4L4 14"></path></svg>',
  // A speech bubble with a spark: the guide.
  guide: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12.5a7.5 7.5 0 0 1-11.1 6.6L4 20.5l1.4-4.4A7.5 7.5 0 1 1 20 12.5z"></path><path d="M12.5 8.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="currentColor" stroke-width="1"></path></svg>',
};

/** The Claude Code Partner credential, as supplied (a Credly badge). */
export const PARTNER = { href: 'https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh', image: '/images/claude-partner-badge-160.webp' };
const social = label => SOCIAL.find(n => n.label === label).href;

// A heading's full stops (and question marks) take the orange, as the homepage's do.
export const dots = text => e(text).replace(/([.?])(?=$|<br>|\s)/g, '<span>$1</span>');

/** The main menu, in order. `key` matches the page's PAGES key, for aria-current. */
export const MAIN_NAV = [
  ['home', '/', 'Home'],
  ['services', '/services/', 'Services'],
  ['products', '/products/', 'Products'],
  // Victor, 2026-12-21: "add the agents page to the main menu".
  ['case-agents', '/products/agents/', 'Agents'],
  ['about', '/about/', 'About'],
  ['team', '/team/', 'Team'],
  ['process', '/process/', 'Process'],
];

export function siteHeader(current = '') {
  const link = ([key, href, label]) => `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<a class="lp-skip" href="#main">Skip to content</a>
<header class="lp-wrap lp-header"><div class="lp-header-inner"><a class="lp-logo" href="/" aria-label="Geeking Out home">${mark(68, 36)}</a><button class="lp-menu-btn" type="button" aria-expanded="false" aria-controls="lp-nav" data-menu-toggle>${icon.menu}<span>Menu</span></button><nav class="lp-nav" id="lp-nav" aria-label="Main">${MAIN_NAV.map(link).join('')}<a class="lp-pill" href="/contact/"${current === 'contact' ? ' aria-current="page"' : ''}>Start a project${icon.out()}</a></nav></div></header>`;
}

/** The heading band every page but the homepage opens with. `title` may hold <br>. */
export function pageHead({ label, title, lead = '', extra = '' }) {
  return `<section class="pg-head lp-dots" aria-labelledby="pg-title"><div class="lp-wrap"><span class="lp-label">${e(label)}</span><h1 id="pg-title">${title.split('<br>').map(dots).join(' <br>')}</h1>${lead ? `<p class="pg-lead">${e(lead)}</p>` : ''}${extra}</div></section>`;
}

export function ctaBand() {
  return `<section class="lp-section lp-section--cta" id="contact" aria-labelledby="lp-cta-title"><div class="lp-wrap"><div class="lp-cta">
${mark(189, 100, 'lp-cta-mark')}
<h2 id="lp-cta-title">What are you working on?</h2>
<div class="lp-cta-row"><div class="lp-cta-contact"><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${PHONE_TEL}">646-883-4335</a></div><a class="lp-btn lp-btn--ink" href="/contact/">Start a project${icon.out(18)}</a></div>
</div></div></section>`;
}

const FOOTER_COLUMNS = [
  ['Studio', [['/about/', 'About us'], ['/team/', 'The team'], ['/philosophy/', 'Our philosophy'], ['/process/', 'How we work'], ['/testimonials/', 'Client feedback']]],
  ['Work', [['/services/', 'Services'], ['/education/', 'For education'], ['/products/', 'Products'], ['/faq/', 'Questions & answers'], ['/contact/', 'Start a project'], [social('Stripe'), 'Pay an invoice with Stripe', true]]],
  ['Say hello', [[`mailto:${EMAIL}`, EMAIL], [PHONE_TEL, '646-883-4335'], [WHATSAPP, 'WhatsApp', true], [social('LinkedIn'), 'LinkedIn', true], ['/connect/', 'Stay connected']]],
  ['Off the clock', [['/studio/', 'Tour the 3D studio'], ['/arcade/', 'The arcade'], ['/concierge/', 'Ask Olivia']]],
];

export function siteFooter() {
  // <wbr> lets the address break after the @ in a narrow column, never mid-word.
  const item = ([href, label, external]) => `<li><a href="${e(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(label).replace('@', '@<wbr>')}${external ? newTab : ''}</a></li>`;
  return `<footer class="lp-wrap lp-footer"><nav class="lp-footer-links" aria-label="Footer">${FOOTER_COLUMNS.map(([title, links], i) => `<div><h2 class="lp-label" id="lp-footer-${i}">${title}</h2><ul aria-labelledby="lp-footer-${i}">${links.map(item).join('')}</ul></div>`).join('')}</nav><div class="lp-footer-inner"><span class="lp-footer-brand">${mark(45, 24)}<span>GEEKING OUT</span></span><a class="lp-footer-badge" href="${PARTNER.href}" target="_blank" rel="noopener noreferrer"><img src="${PARTNER.image}" width="44" height="44" alt="" loading="lazy" decoding="async"><span>Claude Code Partner</span>${newTab}</a><span class="lp-footer-place">Upper East Side, NYC · Est. 2007</span><nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></nav></div></footer>`;
}

// Olivia, the AI guide, on every page (2026-12-10), bottom right. Without script it is a
// link to /concierge/; with it, the same chat opens in a panel, loaded on first open. On a
// phone the panel is a sheet along the bottom edge and the button steps aside while it is open.
export function guideLauncher() {
  return `<div class="go-guide" data-guide>
<a class="go-guide-btn go-guide-nojs" href="/concierge/">${icon.guide}<span>Ask Olivia</span></a>
<button class="go-guide-btn go-guide-js" type="button" aria-expanded="false" aria-controls="go-guide-panel" data-guide-toggle>${icon.guide}<span>Ask Olivia</span></button>
<section class="go-guide-panel" id="go-guide-panel" aria-label="Ask Olivia, our AI guide" tabindex="-1" hidden><div class="go-guide-head"><span class="lp-label">Olivia · our AI guide</span><button class="go-guide-close" type="button" aria-label="Close the chat with Olivia" data-guide-close>${icon.close}</button></div><div class="go-guide-body pg-guide" data-guide-slot><p class="go-guide-loading">Opening the chat…</p></div></section>
</div>`;
}
