// Client for the accessible page: text size, the contact form, analytics.
// Deliberately imports nothing from the 3D store (no three.js, no shell).
import './fonts.css';
import './accessible.css';
import { validateContact, sendLead } from './lead.js';
import { mountBeacon } from './beacon.js';

// ── Text size ───────────────────────────────────────────────────────────
// Scales the root font size; every length in accessible.css is in rem/em, so
// the whole page reflows. Remembered per browser.
const SIZES = ['100', '125', '150'];
function applyTextSize(size) {
  if (!SIZES.includes(size)) size = '100';
  document.documentElement.style.fontSize = `${size}%`;
  for (const button of document.querySelectorAll('[data-text-size]')) button.setAttribute('aria-pressed', String(button.dataset.textSize === size));
}
let saved = '100';
try { saved = localStorage.getItem('geeking-out-text-size') || '100'; } catch {}
applyTextSize(saved);
for (const button of document.querySelectorAll('[data-text-size]')) {
  button.addEventListener('click', () => {
    applyTextSize(button.dataset.textSize);
    try { localStorage.setItem('geeking-out-text-size', button.dataset.textSize); } catch {}
  });
}

// ── Contact form ────────────────────────────────────────────────────────
const form = document.getElementById('site-contact-form');
if (form) {
  const openedAt = Date.now();
  const status = document.getElementById('contact-status');
  const button = document.getElementById('contact-submit');
  const fields = ['name', 'email', 'description'];
  const showErrors = errors => {
    for (const field of fields) {
      const input = form.elements[field], message = document.getElementById(`contact-${field}-error`);
      if (errors[field]) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      message.textContent = errors[field] ? `Error: ${errors[field]}` : '';
    }
  };
  for (const field of fields) form.elements[field].addEventListener('input', () => {
    form.elements[field].removeAttribute('aria-invalid');
    document.getElementById(`contact-${field}-error`).textContent = '';
  });
  let sending = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const data = Object.fromEntries(new FormData(form));
    const errors = validateContact(data);
    showErrors(errors);
    const invalid = Object.keys(errors);
    if (invalid.length) {
      status.textContent = invalid.length === 1 ? 'Please fix the field marked with an error.' : `Please fix the ${invalid.length} fields marked with errors.`;
      form.elements[invalid[0]].focus();
      return;
    }
    sending = true; button.disabled = true; button.textContent = 'Sending…'; status.textContent = 'Sending your message…';
    try {
      const result = await sendLead({ name: data.name.trim(), email: data.email.trim(), organization: (data.organization || '').trim(), description: data.description.trim(), elapsedMs: Date.now() - openedAt, website: data.website });
      if (result.ok) {
        const done = document.createElement('div');
        done.className = 'a11y-success'; done.tabIndex = -1;
        done.innerHTML = '<h3>Thank you — your message was sent.</h3><p>We’ve got your project details. A person will read them today and get back to you shortly.</p>';
        form.replaceWith(done); status.textContent = ''; done.focus();
        return;
      }
      if (result.code === 'validation' && result.fields) { showErrors(result.fields); const first = Object.keys(result.fields)[0]; form.elements[first]?.focus(); }
      throw new Error(result.error || 'We couldn’t send your message just now.');
    } catch (error) {
      status.textContent = `${error.name === 'AbortError' ? 'The request took too long.' : error.message || 'We couldn’t send your message just now.'} Your details are still in the form. You can try again, or email geek@geekingout.net.`;
      button.textContent = 'Try again';
    } finally {
      sending = false; button.disabled = false;
    }
  });
}

mountBeacon();
