// The regular website's one script (2026-12-09). Every page is prerendered HTML and
// works without it; this adds the phone menu, the homepage's studio launch, the
// contact form, and loads the guide or the arcade only on the page that has one.
import './landing.css';
import './web.css';
import { mountLanding } from './landing.js';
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

function initContact() {
  const form = document.getElementById('site-contact-form');
  if (!form) return;
  const openedAt = Date.now();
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
    const data = Object.fromEntries(new FormData(form));
    const errors = validateContact(data);
    showErrors(errors);
    if (Object.keys(errors).length) { status.textContent = 'Please check the highlighted fields.'; status.setAttribute('role', 'alert'); form.elements[Object.keys(errors)[0]].focus(); return; }
    sending = true; button.disabled = true; button.textContent = 'Sending…'; status.textContent = ''; status.removeAttribute('role');
    try {
      const elapsedMs = Date.now() - openedAt;
      if (elapsedMs < MIN_FILL_MS) await new Promise(resolve => setTimeout(resolve, MIN_FILL_MS - elapsedMs));
      const result = await sendLead({ source: 'Contact Form', name: data.name.trim(), email: data.email.trim(), organization: data.organization.trim(), description: data.description.trim(), elapsedMs: Date.now() - openedAt, website: data.website });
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

mountLanding();
initMenu();
initContact();
initGuide();
initGuideButton();
initArcade();
initTeam();
mountBeacon();
