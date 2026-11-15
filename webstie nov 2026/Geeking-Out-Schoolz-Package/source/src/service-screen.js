import { serviceArt, BG, INK, MUTED, LINE, ORANGE, CONDENSED, BODY, pad, ease } from './service-art.js';
import { SERVICES } from './content.ts';

/**
 * The Services panel's screen: the same motion graphics as the in-store
 * monitors, for whichever service the visitor is looking at. It follows the
 * hovered, focused or opened row, and otherwise cycles every seven seconds.
 * Decorative (aria-hidden): every word on it is also in the list beside it.
 */
export function mountServiceScreen(root) {
  const canvas = root.querySelector('.service-screen canvas');
  if (!canvas || canvas.dataset.bound) return () => {};
  canvas.dataset.bound = 'true';
  const c = canvas.getContext('2d');
  const rows = [...root.querySelectorAll('.service-row')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0, pinned = false, start = performance.now(), frame = 0, last = 0, stopped = false;

  function draw(now) {
    const s = SERVICES[index], w = canvas.width, h = canvas.height, t = reduced ? 6 : (now - start) / 1000;
    c.fillStyle = BG; c.fillRect(0, 0, w, h); c.textBaseline = 'top'; c.textAlign = 'left';
    c.fillStyle = ORANGE; c.font = `700 30px ${CONDENSED}`; c.fillText('g/', 40, 32);
    c.fillStyle = MUTED; c.font = `500 22px ${BODY}`; c.fillText(`${pad(index + 1)} / ${pad(SERVICES.length)}`, 92, 38);
    c.globalAlpha = reduced ? 1 : ease(t / .5);
    c.fillStyle = INK; c.font = `600 54px ${CONDENSED}`; c.fillText(s.title, 40, 84 + (reduced ? 0 : (1 - ease(t / .5)) * 14), w - 80);
    c.globalAlpha = 1;
    c.fillStyle = LINE; c.fillRect(40, 158, w - 80, 2);
    c.save(); c.beginPath(); c.rect(30, 176, w - 60, h - 196); c.clip();
    (serviceArt[s.tag] || serviceArt.build)(c, 40, 192, w - 80, h - 226, Math.max(0, t - .3));
    c.restore();
    if (!reduced && !pinned) { c.fillStyle = ORANGE; c.fillRect(0, h - 5, w * Math.min(1, t / 7), 5); }
  }
  function show(i, pin) {
    if (pin !== undefined) pinned = pin;
    if (i === index) return;
    index = i; start = performance.now(); draw(start);
  }
  const listeners = [];
  const on = (el, type, fn) => { el.addEventListener(type, fn); listeners.push(() => el.removeEventListener(type, fn)); };
  rows.forEach((row, i) => {
    on(row, 'mouseenter', () => show(i, true));
    on(row, 'focusin', () => show(i, true));
    on(row, 'toggle', () => { if (row.open) show(i, true); });
  });
  const list = root.querySelector('.service-list');
  if (list) on(list, 'mouseleave', () => { pinned = rows.some(row => row.open); });

  function loop(now) {
    if (stopped || !canvas.isConnected) return;
    frame = requestAnimationFrame(loop);
    if (document.hidden || !canvas.offsetParent) return;
    if (!pinned && (now - start) / 1000 > 7) show((index + 1) % SERVICES.length);
    if (now - last < 48) return;
    last = now; draw(now);
  }
  draw(performance.now());
  if (!reduced) frame = requestAnimationFrame(loop);
  return () => { stopped = true; cancelAnimationFrame(frame); listeners.forEach(off => off()); };
}
