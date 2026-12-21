import * as THREE from 'three';
import { productShot } from './product-shots.js';

/**
 * The store's screens are alive: each one is a small canvas slideshow that
 * paints the site's own content (services, team, products) with a motion
 * graphic per slide, and opens the matching panel when clicked.
 *
 * Cost control: a canvas re-upload per frame is the expensive part, so only
 * the two screens nearest the visitor animate (at a capped rate); the rest
 * repaint once when their slide changes. Under reduced motion nothing cycles —
 * every screen holds the finished first slide.
 */

import { BG, INK, MUTED, LINE, ORANGE, DIM, LABEL, CONDENSED, BODY, clamp01, ease, pad, round, serviceArt, drawMark } from './service-art.js';

// Paper on a lit screen, not a lamp: full white would bloom and lose the cream.
const SCREEN = '#dcd6cc';
const images = new Map();
function image(src, onLoad) {
  if (!src) return null;
  let entry = images.get(src);
  if (!entry) {
    entry = { img: new Image(), ready: false, waiting: [] };
    entry.img.decoding = 'async';
    entry.img.onload = () => { entry.ready = true; entry.waiting.splice(0).forEach(fn => fn()); };
    entry.img.src = src;
    images.set(src, entry);
  }
  if (!entry.ready && onLoad) entry.waiting.push(onLoad);
  return entry;
}

function wrap(c, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text).split(/\s+/); let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (c.measureText(trial).width > maxWidth && line) {
      if (lines === maxLines - 1) { c.fillText(`${line}…`, x, y); return y + lineHeight; }
      c.fillText(line, x, y); y += lineHeight; lines++; line = word;
    } else line = trial;
  }
  if (line) { c.fillText(line, x, y); y += lineHeight; }
  return y;
}


/** Header, slide dots and the progress rule every screen shares. */
function chrome(c, w, h, label, index, count, progress) {
  c.fillStyle = BG; c.fillRect(0, 0, w, h);
  c.textBaseline = 'top'; c.textAlign = 'left';
  drawMark(c, 44, 36, 30);
  c.fillStyle = INK; c.font = `400 24px ${CONDENSED}`; c.fillText(label, 124, 31);
  for (let i = 0; i < count; i++) {
    c.fillStyle = i === index ? ORANGE : LINE;
    round(c, w - 48 - (count - i) * 26, 46, i === index ? 18 : 10, 10, 5); c.fill();
  }
  c.fillStyle = LINE; c.fillRect(44, 90, w - 88, 2);
  c.fillStyle = LINE; c.fillRect(0, h - 6, w, 6);
  c.fillStyle = ORANGE; c.fillRect(0, h - 6, w * clamp01(progress), 6);
}

export function createLiveScreens({ mobile = false } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screens = [];
  const fps = mobile ? 10 : 20;

  function add(mesh, show, href = null) {
    if (!mesh || !show) return null;
    const geometry = mesh.geometry.parameters || { width: 1.6, height: 1 };
    const w = 1024, h = Math.round(1024 * geometry.height / geometry.width);
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    mesh.material.map?.dispose(); mesh.material.map = texture; mesh.material.toneMapped = false; mesh.material.color.set(SCREEN); mesh.material.needsUpdate = true;
    const screen = { mesh, href, canvas, c: canvas.getContext('2d'), texture, w, h, ...show, slide: -1, lastPaint: -Infinity, dirty: true };
    screen.invalidate = () => { screen.dirty = true; };
    screens.push(screen);
    paint(screen, 0);
    return screen;
  }

  function paint(screen, time) {
    const count = screen.slides || 1, seconds = screen.seconds || 6;
    const slide = reduced ? 0 : Math.floor(time / seconds) % count;
    const t = reduced ? seconds * .99 : time % seconds;
    screen.slide = slide; screen.lastPaint = time; screen.dirty = false;
    screen.c.save(); screen.draw(screen.c, screen.w, screen.h, slide, t, seconds, screen); screen.c.restore();
    screen.texture.needsUpdate = true;
  }

  // ── Screen kinds ──────────────────────────────────────────────────────────
  const services = (list, offset = 0) => ({
    slides: list.length, seconds: 7,
    draw(c, w, h, i, t, seconds) {
      const s = list[i]; chrome(c, w, h, 'SERVICES', i, list.length, t / seconds);
      const enter = ease(t / .6);
      c.globalAlpha = enter;
      c.fillStyle = LABEL; c.font = `700 22px ${BODY}`; c.fillText(pad(offset + i + 1), 46, 124);
      c.fillStyle = INK; c.font = `400 43px ${CONDENSED}`; c.fillText(s.title, 96, 112 + (1 - enter) * 16, w - 140);
      c.fillStyle = MUTED; c.font = `400 27px ${BODY}`; wrap(c, s.description, 98, 184, w - 150, 34, 2);
      c.globalAlpha = 1;
      const art = serviceArt[s.tag] || serviceArt.build;
      c.save(); c.beginPath(); c.rect(40, 266, w - 80, h - 300); c.clip();
      art(c, 46, 278, w - 92, h - 318, Math.max(0, t - .3)); c.restore();
    },
  });

  const team = list => ({
    slides: list.length, seconds: 3.6,
    draw(c, w, h, i, t, seconds, screen) {
      const person = list[i]; chrome(c, w, h, 'THE TEAM', i, list.length, t / seconds);
      const listW = 300;
      list.forEach((p, k) => {
        const y = 124 + k * Math.min(74, (h - 170) / list.length);
        c.fillStyle = k === i ? LABEL : MUTED; c.font = `${k === i ? 600 : 500} 30px ${CONDENSED}`; c.fillText(p.name.toUpperCase(), 50, y);
        if (k === i) { c.fillRect(46 - 14, y + 4, 4, 26); }
      });
      const size = Math.min(h - 190, 330), px = listW + 70, py = 120, pop = ease(t / .5);
      c.save(); c.translate(px + size / 2, py + size / 2); c.scale(.92 + pop * .08, .92 + pop * .08); c.translate(-size / 2, -size / 2);
      const photo = person.photo ? image(person.photo, screen.invalidate) : null;
      round(c, 0, 0, size, size, 26); c.fillStyle = person.color; c.fill();
      if (photo?.ready) { c.save(); round(c, 0, 0, size, size, 26); c.clip(); const im = photo.img, s = Math.max(size / im.width, size / im.height); c.drawImage(im, (size - im.width * s) / 2, (size - im.height * s) / 2, im.width * s, im.height * s); c.restore(); }
      else {
        c.fillStyle = person.ink; c.globalAlpha = .9; c.font = `400 ${Math.round(size * .62)}px ${CONDENSED}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(person.name.slice(0, 1), size / 2, size / 2 + 6); c.textAlign = 'left'; c.textBaseline = 'top'; c.globalAlpha = 1;
      }
      c.restore();
      const tx = px + size + 44, tw = w - tx - 44;
      c.globalAlpha = pop;
      c.fillStyle = INK; c.font = `400 45px ${CONDENSED}`; c.fillText(person.name, tx, 150 + (1 - pop) * 14, tw);
      c.fillStyle = MUTED; c.font = `400 28px ${BODY}`; wrap(c, person.role, tx, 226, tw, 34, 3);
      c.fillStyle = person.color; c.fillRect(tx, 140, 46, 5);
      c.globalAlpha = 1;
    },
  });

  const products = list => ({
    slides: list.length, seconds: 6.5,
    draw(c, w, h, i, t, seconds, screen) {
      const p = list[i]; chrome(c, w, h, 'OUR PRODUCTS', i, list.length, t / seconds);
      const band = 178, vx = 40, vy = 104, vw = w - 80, vh = h - vy - band;
      const shot = productShot(p.name), entry = shot ? image(shot.desktop, screen.invalidate) : null;
      c.save(); round(c, vx, vy, vw, vh, 12); c.clip();
      if (entry?.ready) {
        const im = entry.img, scale = vw / im.width, imageH = im.height * scale, room = Math.max(0, imageH - vh);
        const scroll = ease(clamp01((t - 1) / (seconds - 1.8))) * Math.min(room, vh * 1.4);
        c.drawImage(im, vx, vy - scroll, vw, imageH);
      } else {
        const grad = c.createLinearGradient(vx, vy, vx + vw, vy + vh); grad.addColorStop(0, p.color); grad.addColorStop(1, '#211812');
        c.fillStyle = grad; c.fillRect(vx, vy, vw, vh);
        c.fillStyle = 'rgba(255,255,255,.92)'; c.font = `400 ${Math.round(vh * .32)}px ${CONDENSED}`; c.fillText(p.name, vx + 40, vy + vh * .3, vw - 80);
        c.font = `500 26px ${BODY}`; c.fillText(p.domain, vx + 44, vy + vh * .3 + vh * .34);
      }
      c.restore();
      c.fillStyle = p.color; c.fillRect(vx, h - band + 14, 8, band - 44);
      c.fillStyle = INK; c.font = `400 37px ${CONDENSED}`; c.fillText(p.name, vx + 30, h - band + 14, vw * .6);
      c.fillStyle = LABEL; c.font = `700 18px ${BODY}`; c.textAlign = 'right'; c.fillText(p.category.toUpperCase(), vx + vw, h - band + 30); c.textAlign = 'left';
      c.fillStyle = MUTED; c.font = `400 25px ${BODY}`; wrap(c, p.outcome, vx + 32, h - band + 76, vw - 40, 30, 2);
    },
  });

  /** A product's real site on a laptop: one still frame, repainted when the image lands. */
  const site = name => ({
    slides: 1, seconds: 60, still: true,
    draw(c, w, h, _i, _t, _s, screen) {
      const shot = productShot(name), entry = shot ? image(shot.desktop, screen.invalidate) : null;
      c.fillStyle = BG; c.fillRect(0, 0, w, h);
      if (entry?.ready) { const im = entry.img, s = w / im.width; c.drawImage(im, 0, 0, w, im.height * s); }
      else { drawMark(c, 60, 60, 64); c.fillStyle = INK; c.font = `400 47px ${CONDENSED}`; c.fillText(name, 60, h / 2 - 32); }
    },
  });

  const code = () => ({
    slides: 1, seconds: 9,
    draw(c, w, h, _i, t, seconds) {
      chrome(c, w, h, 'BUILD SOMETHING GOOD.', 0, 1, t / seconds);
      serviceArt.build(c, 48, 130, w - 96, h - 170, t);
    },
  });

  let lastTime = 0;
  function update(time, paused, visitor) {
    if (reduced) { for (const s of screens) if (s.dirty) paint(s, 0); return; }
    const now = time;
    // The nearest two screens in reach animate; the rest only follow slide changes.
    const near = visitor ? screens.filter(s => !s.still).map(s => {
      s.mesh.getWorldPosition(scratch);
      return { s, d: Math.hypot(scratch.x - visitor.x, scratch.z - visitor.z) };
    }).filter(e => e.d < 9).sort((a, b) => a.d - b.d).slice(0, 2).map(e => e.s) : [];
    for (const s of screens) {
      const seconds = s.seconds || 6, slide = Math.floor(now / seconds) % (s.slides || 1);
      if (s.dirty) { paint(s, s.still ? 0 : now); continue; }
      if (paused || s.still) continue;
      if (near.includes(s)) { if (now - s.lastPaint >= 1 / fps) paint(s, now); }
      else if (slide !== s.slide) paint(s, Math.floor(now / seconds) * seconds + seconds * .99);
    }
    lastTime = now;
  }
  const scratch = new THREE.Vector3();

  return {
    add, update, services, team, products, site, code,
    get targets() { return screens.filter(s => s.href).map(s => ({ group: s.mesh, href: s.href, maxDistance: 9 })); },
  };
}
