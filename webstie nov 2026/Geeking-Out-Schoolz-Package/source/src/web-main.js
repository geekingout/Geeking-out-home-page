// The regular website's one script (2026-12-09). Every page is prerendered HTML and
// works without it; this adds the phone menu, the homepage's studio launch, the
// contact form, and loads the guide or the arcade only on the page that has one.
import './landing.css';
import './web.css';
import './services.css';
import './case-studies.css';
import { mountLanding } from './landing.js';
import { mountMotion } from './service-motion-run.js';
import { mountBeacon } from './beacon.js';
import { SERVICES } from './content.ts';
import { validateContact, sendLead } from './lead.js';

document.documentElement.classList.add('js');

function initMenu() {
  const button = document.querySelector('[data-menu-toggle]'), nav = document.getElementById('lp-nav');
  if (!button || !nav) return;
  const set = open => { button.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); };
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('is-open')) { set(false); button.focus(); } });
  matchMedia('(min-width: 900px)').addEventListener('change', () => set(false));
}

// The CMS form pipeline silently drops a submission sent under 3 s after the form
// opened (its bot speed trap), so a fast autofill waits out the difference.
const MIN_FILL_MS = 3200;
const ERROR_FALLBACK = 'We couldn’t save your message just now. Your details are still here, so check your connection and try again.';
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Where a lead came from (2026-12-13), in the CMS's attribution shape (SchoolzCMS
// migration 076): the first page of this visit, the site that sent the visitor, any
// campaign tags on that link, and the kind of device. First-party and per tab only.
const ATTR_KEY = 'go_attr';
const URL_TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid', 'li_fat_id'];
function captureAttribution() {
  try {
    const params = new URLSearchParams(location.search);
    const tagged = Object.fromEntries(URL_TAGS.filter(k => params.get(k)).map(k => [k, params.get(k).slice(0, 300)]));
    if (!Object.keys(tagged).length && sessionStorage.getItem(ATTR_KEY)) return;
    let referrer = '';
    try { if (document.referrer && new URL(document.referrer).host !== location.host) referrer = document.referrer.slice(0, 300); } catch {}
    sessionStorage.setItem(ATTR_KEY, JSON.stringify({ ...tagged, ...(referrer ? { referrer } : {}), landing_page: (location.pathname + location.search).slice(0, 300) }));
  } catch {}
}
function attribution() {
  const device = innerWidth < 768 ? 'phone' : innerWidth < 1024 ? 'tablet' : 'desktop';
  try { return { ...JSON.parse(sessionStorage.getItem(ATTR_KEY) || '{}'), device }; } catch { return { device }; }
}

function initContact() {
  const form = document.getElementById('site-contact-form');
  if (!form) return;
  const openedAt = Date.now();
  // A service page's form (2026-12-13) asks what the visitor wants help with; a ticked
  // box is enough of a description on its own.
  const picks = form.hasAttribute('data-picks');
  // /contact/?service=… (from a service's "Discuss this service") starts the message.
  // Only a known service title is accepted, so a link can't put words in a visitor's mouth.
  const service = new URLSearchParams(location.search).get('service');
  if (service && SERVICES.some(s => s.title === service) && !form.elements.description.value) form.elements.description.value = `I’d like to discuss ${service}. `;
  const status = document.getElementById('contact-status'), button = document.getElementById('contact-submit');
  const label = button.innerHTML;
  const fields = ['name', 'email', 'description'];
  const showErrors = errors => { for (const field of fields) { const input = form.elements[field]; input.setAttribute('aria-invalid', String(!!errors[field])); document.getElementById(`contact-${field}-error`).textContent = errors[field] || ''; } };
  for (const field of fields) form.elements[field].addEventListener('input', () => { form.elements[field].removeAttribute('aria-invalid'); document.getElementById(`contact-${field}-error`).textContent = ''; });
  let sending = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const formData = new FormData(form), data = Object.fromEntries(formData);
    const interests = formData.getAll('interest'), message = (data.description || '').trim();
    const errors = validateContact({ ...data, description: message || (interests.length ? '-' : '') });
    if (errors.description && picks) errors.description = 'Tick one of the options above, or tell us a little about it.';
    showErrors(errors);
    if (Object.keys(errors).length) { status.textContent = 'Please check the highlighted fields.'; status.setAttribute('role', 'alert'); form.elements[Object.keys(errors)[0]].focus(); return; }
    sending = true; button.disabled = true; button.textContent = 'Sending…'; status.textContent = ''; status.removeAttribute('role');
    try {
      const elapsedMs = Date.now() - openedAt;
      if (elapsedMs < MIN_FILL_MS) await new Promise(resolve => setTimeout(resolve, MIN_FILL_MS - elapsedMs));
      // The service, the ticked options and the start date head the description, so
      // the notification email reads as one message.
      const context = [data.service && `Service: ${data.service}`, interests.length && `Interested in: ${interests.join(', ')}`, data.timeline && `Timeline: ${data.timeline}`].filter(Boolean).join('\n');
      const description = context ? `${context}${message ? `\n\n${message}` : ''}` : message;
      const result = await sendLead({ source: 'Contact Form', name: data.name.trim(), email: data.email.trim(), organization: data.organization.trim(), description, elapsedMs: Date.now() - openedAt, website: data.website, attribution: attribution() });
      if (result.ok) {
        const card = form.closest('.pg-form-card') || form;
        card.innerHTML = `<div class="pg-success" role="status" tabindex="-1"><span class="pg-success-check" aria-hidden="true">✓</span><span class="lp-label">Received</span><h2>You’re all set.</h2><p>Thanks ${esc(data.name.trim().split(' ')[0])} — we’ve got your project details and we’ll be in touch shortly.</p><a class="lp-btn lp-btn--ink" href="/">Back to home</a></div>`;
        card.querySelector('.pg-success').focus();
        return;
      }
      if (result.code === 'validation' && result.fields) showErrors(result.fields);
      throw new Error(result.error || ERROR_FALLBACK);
    } catch (error) {
      status.setAttribute('role', 'alert');
      status.innerHTML = `${esc(error.name === 'AbortError' ? 'The request took too long. Your details are still here; please try again.' : error.message || ERROR_FALLBACK)} You can also email <a href="mailto:geek@geekingout.net">geek@geekingout.net</a>.`;
      button.innerHTML = label;
    } finally { sending = false; button.disabled = false; }
  });
}

function initGuide() {
  const root = document.querySelector('[data-concierge]');
  if (root) import('./concierge.js').then(({ mountConcierge }) => mountConcierge(root));
}

// A deploy renames the arcade chunk and removes the old file, so a page opened
// before it can't fetch the chunk: reload once, and the session flag stops a
// genuinely broken chunk from looping.
function initArcade() {
  const host = document.getElementById('site-arcade');
  if (!host) return;
  import('./arcade.js').then(({ mountArcade }) => {
    try { sessionStorage.removeItem('go-arcade-reloaded'); } catch {}
    mountArcade(host);
  }).catch(() => {
    let reloaded = false;
    try { reloaded = sessionStorage.getItem('go-arcade-reloaded') === '1'; if (!reloaded) sessionStorage.setItem('go-arcade-reloaded', '1'); } catch { reloaded = true; }
    if (!reloaded) { location.reload(); return; }
    host.innerHTML = '<p>The arcade could not open. Explore our <a href="/products/">products</a> or <a href="/contact/">start a project</a>.</p>';
  });
  // Choosing a cabinet keeps ?game= in the address, so the link shares that game.
  document.addEventListener('world-arcade-game-change', event => {
    const url = new URL(location.href);
    url.searchParams.set('game', event.detail.game);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  });
}

// Olivia's button on every page (2026-12-10). The chat loads on first open; if its
// chunk is gone after a deploy, its own page (/concierge/) takes over.
function initGuideButton() {
  const root = document.querySelector('[data-guide]');
  if (!root) return;
  const toggle = root.querySelector('[data-guide-toggle]'), panel = root.querySelector('#go-guide-panel'), slot = root.querySelector('[data-guide-slot]');
  let loaded = false;
  // A phone gets focus on the panel, not the box: focusing the box raises the keyboard,
  // which covers the sheet and its starter questions before the visitor has chosen to type.
  const focusInput = () => matchMedia('(pointer: coarse)').matches ? panel.focus({ preventScroll: true }) : slot.querySelector('textarea')?.focus();
  const set = open => {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    root.classList.toggle('is-open', open);
    if (!open) return;
    if (loaded) { focusInput(); return; }
    loaded = true;
    import('./concierge.js').then(({ renderConcierge, mountConcierge }) => {
      slot.innerHTML = renderConcierge();
      mountConcierge(slot.querySelector('[data-concierge]'));
      focusInput();
    }).catch(() => location.assign('/concierge/'));
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  root.querySelector('[data-guide-close]').addEventListener('click', () => { set(false); toggle.focus(); });
  addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { set(false); toggle.focus(); } });
}

// The team's glasses (2026-12-10): the eyes follow the pointer and blink now and
// then. Nothing moves under reduced motion, and without a mouse the hint stays hidden.
function initTeam() {
  const faces = [...document.querySelectorAll('.pg-portrait')].filter(face => face.querySelector('.pg-specs'));
  if (!faces.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelector('[data-team-hint]')?.removeAttribute('hidden');
  let point = null, frame = 0;
  const look = () => {
    frame = 0;
    for (const face of faces) {
      const box = face.querySelector('.pg-specs').getBoundingClientRect();
      const dx = point.x - (box.left + box.width / 2), dy = point.y - (box.top + box.height / 2);
      const reach = Math.min(1, Math.hypot(dx, dy) / 180), angle = Math.atan2(dy, dx);
      face.style.setProperty('--px', `${(Math.cos(angle) * 9 * reach).toFixed(2)}px`);
      face.style.setProperty('--py', `${(Math.sin(angle) * 6 * reach).toFixed(2)}px`);
    }
  };
  addEventListener('pointermove', event => { point = { x: event.clientX, y: event.clientY }; if (!frame) frame = requestAnimationFrame(look); }, { passive: true });
  const blink = () => {
    const face = faces[Math.floor(Math.random() * faces.length)];
    face.classList.add('is-blinking');
    setTimeout(() => face.classList.remove('is-blinking'), 200);
    setTimeout(blink, 900 + Math.random() * 2200);
  };
  setTimeout(blink, 1200);
}

captureAttribution();
mountLanding();
initMenu();
mountMotion();
initContact();
initGuide();
initGuideButton();
initArcade();
initTeam();
mountBeacon();
