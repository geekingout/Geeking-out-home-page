// The first-visit welcome: a short card over the storefront that says where
// the visitor is and offers three ways in — the guided tour, the site menu, or
// walking around as the robot. Visitors who expect an ordinary website were
// landing on a 3D street with nothing but walking hints; this gives them a
// door. Shown once per browser; a choice, a panel opening, or walking off
// dismisses and remembers it. `?welcome=1` shows it again.
import './welcome.css';
import { FOUNDED } from './content.ts';
import { WELCOME_KEY, shouldShowWelcome } from './welcome-rules.js';

export { WELCOME_KEY, shouldShowWelcome };

const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const welcomeMarkup = `<section class="world-welcome" aria-labelledby="world-welcome-title">
  <p class="world-welcome-kicker">Welcome to Gohattan<span class="world-welcome-place"> · Upper East Side, NYC · Est. ${esc(FOUNDED)}</span></p>
  <h2 id="world-welcome-title" tabindex="-1">AI-powered<em>.</em><br>Human-engineered<em>.</em></h2>
  <p class="world-welcome-line">AI agents, automation and custom software for businesses in New York and beyond. This is Gohattan, our corner of the city, and today you’re one of our robots: take the tour, browse the site, or walk around on your own.</p>
  <div class="world-welcome-actions">
    <button type="button" class="world-welcome-tour"><span class="world-tour-play" aria-hidden="true"></span>Take the tour</button>
    <button type="button" class="world-welcome-browse" data-game-panel="menu">Browse the site</button>
    <button type="button" class="world-welcome-walk">Walk around</button>
  </div>
  <p class="world-welcome-foot">Prefer a plain page? <a href="/">Open the regular website</a>.</p>
</section>`;

export function mountWelcome(stage) {
  if (!stage || stage.querySelector('.world-welcome')) return () => {};
  let remembered = null;
  try { remembered = localStorage.getItem(WELCOME_KEY); } catch {}
  if (!shouldShowWelcome({ pathname: location.pathname, hash: location.hash, search: location.search, remembered })) return () => {};
  // A panel open on this load (deep link resolved by the shell) also means no card.
  if (document.documentElement.dataset.worldPanel) return () => {};

  stage.insertAdjacentHTML('beforeend', welcomeMarkup);
  const card = stage.querySelector('.world-welcome');
  stage.dataset.welcome = 'true';
  const hero = stage.closest('.hero');
  const listeners = [];
  const on = (el, type, fn, options) => { el.addEventListener(type, fn, options); listeners.push(() => el.removeEventListener(type, fn, options)); };
  let done = false;

  function remember() { try { localStorage.setItem(WELCOME_KEY, new Date().toISOString().slice(0, 10)); } catch {} }
  function dismiss({ remember: keep = true } = {}) {
    if (done) return;
    done = true;
    if (keep) remember();
    delete stage.dataset.welcome;
    observer?.disconnect();
    listeners.forEach(remove => remove());
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.classList.add('is-leaving');
    setTimeout(() => card.remove(), reduced ? 0 : 260);
  }

  on(card.querySelector('.world-welcome-tour'), 'click', () => {
    dismiss();
    document.dispatchEvent(new CustomEvent('world-tour-start'));
  });
  // The shell's own click handler opens the menu for data-game-panel; this only remembers.
  on(card.querySelector('.world-welcome-browse'), 'click', () => dismiss());
  on(card.querySelector('.world-welcome-walk'), 'click', () => {
    dismiss();
    document.dispatchEvent(new CustomEvent('world-play-start')); // inside the click: a browser only hands the mouse over to a press
  });
  on(card.querySelector('.world-welcome-foot a'), 'click', () => remember());
  // Opening any panel (menu key, a station, the topline) counts as finding the way.
  on(document, 'world-overlay-change', event => { if (event.detail?.open) dismiss(); });
  // Walking or dragging the view means the visitor already knows what to do.
  const observer = hero ? new MutationObserver(() => { if (hero.classList.contains('is-exploring')) dismiss(); }) : null;
  observer?.observe(hero, { attributes: true, attributeFilter: ['class'] });

  return () => dismiss({ remember: false });
}
