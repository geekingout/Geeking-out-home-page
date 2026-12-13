// The website's one lead form (2026-12-09), shared since 2026-12-13 by /contact/,
// /connect/ and each service's own page. The fields keep the store's ids and names, so
// lead.js validates them the same way and the CMS form's four fields stay the only
// ones stored. A service page adds three things the visitor may fill in: the service
// (hidden), what they want help with (checkboxes) and when they'd like to start. They
// are written at the top of the description, so the team reads them in the same email.
import { EMAIL, PHONE_TEL, WHATSAPP } from './content.ts';
import { e, pad, newTab, icon } from './web-chrome.js';

export const NEXT_STEPS = [['We read it.', 'A person, the same day.'], ['We reply.', 'With questions if we have them, a rough shape if we don’t.'], ['We talk.', 'A short call to find the smartest path forward.']];
export const TIMELINES = ['As soon as possible', 'In the next three months', 'Later this year', 'Just exploring'];

/**
 * @param {{service?: string, chips?: string[], chipsLabel?: string, placeholder?: string, submit?: string}} [options]
 */
export function contactForm({ service = '', chips = [], chipsLabel = 'What would help most?', placeholder = 'An idea, a workflow that needs fixing, or something you wish existed…', submit = 'Launch project' } = {}) {
  const picks = chips.length > 0;
  const chipSet = picks ? `<fieldset class="pg-field sv-chips"><legend>${e(chipsLabel)} <small>Pick any</small></legend><div class="sv-chip-row">${chips.map((chip, i) => `<label class="sv-chip" for="contact-interest-${i}"><input type="checkbox" id="contact-interest-${i}" name="interest" value="${e(chip)}"><span>${e(chip)}</span></label>`).join('')}</div></fieldset>` : '';
  const timeline = service ? `<div class="pg-field"><label for="contact-timeline">When would you like to start? <small>Optional</small></label><select id="contact-timeline" name="timeline"><option value="">Choose one</option>${TIMELINES.map(t => `<option>${e(t)}</option>`).join('')}</select></div>` : '';
  const describe = picks ? 'Anything else we should know?' : 'What are you working on?';
  return `<form id="site-contact-form" class="pg-form" novalidate${picks ? ' data-picks' : ''}>${service ? `<input type="hidden" name="service" value="${e(service)}">` : ''}${chipSet}<div class="pg-field-pair"><div class="pg-field"><label for="contact-name">Your name <span aria-hidden="true">*</span></label><input id="contact-name" name="name" autocomplete="name" maxlength="120" required aria-describedby="contact-name-error"><span id="contact-name-error" class="pg-error"></span></div><div class="pg-field"><label for="contact-email">Email address <span aria-hidden="true">*</span></label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required aria-describedby="contact-email-error"><span id="contact-email-error" class="pg-error"></span></div></div><div class="pg-field"><label for="contact-organization">Organization <small>Optional</small></label><input id="contact-organization" name="organization" autocomplete="organization" maxlength="200"></div>${timeline}<div class="pg-field"><label for="contact-description">${describe} ${picks ? '<small>Optional if you picked above</small>' : '<span aria-hidden="true">*</span>'}</label><textarea id="contact-description" name="description" rows="${picks ? 5 : 7}" maxlength="${service ? 4500 : 5000}" placeholder="${e(placeholder)}"${picks ? '' : ' required'} aria-describedby="contact-description-error"></textarea><span id="contact-description-error" class="pg-error"></span></div><div class="pg-honeypot" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div><p class="pg-small">Fields marked * are required. Your details stay yours. Read our <a href="/privacy/">privacy policy</a>.</p><div id="contact-status" class="pg-status" aria-live="polite"></div><button type="submit" id="contact-submit" class="lp-btn">${e(submit)}${icon.out(18)}</button></form>`;
}

const external = (href, label) => `<a href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}${newTab}</a>`;

/** "What happens next" beside a form, with the direct lines. */
export function nextSteps(title = 'What happens next') {
  return `<h2 class="lp-label">${e(title)}</h2><ol class="pg-next">${NEXT_STEPS.map(([heading, text], i) => `<li><span class="lp-num">${pad(i + 1)}</span><div><strong>${heading}</strong><p>${text}</p></div></li>`).join('')}</ol><div class="pg-direct"><p>Prefer a conversation?</p><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${PHONE_TEL}">646-883-4335 (GEEK)</a>${external(WHATSAPP, 'Say hello on WhatsApp')}</div>`;
}
