import * as THREE from 'three';
import { cards } from './advice.js';
import { canStand, zoneAt } from './navigation.js';

/**
 * Talking to the people outside the cafe. Whoever is near calls out a line; go up to them (E, a click or a tap) and a
 * card holds their advice, with a door to the contact page on every step. The card stands beside whoever is talking, or
 * along the foot of a narrow screen, and never on the robot. Walking off ends it.
 */
const HEARD = 8.5, REACH = 2.5, LEFT = 3.9, BESIDE = 1.6, SWING = .68;
export function createTalk({ stage, nav, on, movers, camera, me, auto, box, onRobot, labelTop, free, pointed, player, walkTo, turnTo, metre, sfx, focus, leave }) {
  const speakers = movers.filter(mover => mover.advice), point = new THREE.Vector3();
  let current = null, step = 0, going = null, near = null, lift = 0, height = 0, side = 1; // side: which side of the robot they are on in the picture, 1 for the right

  // ── What they call out ─────────────────────────────────────────────────────
  const bubbles = Array.from({ length: 3 }, () => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'world-guide-bubble world-call'; el.hidden = true; el.innerHTML = '<span></span><kbd aria-hidden="true">E</kbd>'; nav?.append(el);
    const bubble = { el, mover: null, line: '', left: '', top: '', close: null }; on(el, 'click', event => { if (bubble.mover) start(bubble.mover, { fromKeyboard: event.detail === 0 }); }); return bubble;
  });
  const narrow = () => stage.clientWidth < 700 || stage.clientWidth < stage.clientHeight * .9;
  const headOf = mover => { const at = mover.person.group.position; return point.set(at.x, mover.person.seated ? 1.5 : 1.98, at.z).project(camera); };
  function callOut(place) {
    const W = stage.clientWidth, H = stage.clientHeight, room = narrow() ? 1 : bubbles.length, shown = []; near = null;
    if (free() && !current && !going) {
      const heard = speakers.filter(({ person }) => person.bones && person.group.visible).map(mover => ({ mover, away: Math.hypot(me.x - mover.routine.x, me.z - mover.routine.z) })).filter(({ mover, away }) => away < HEARD && zoneAt(mover.routine.x, mover.routine.z) === place).sort((a, b) => a.away - b.away);
      for (const { mover, away } of heard) {
        const { x: u, y: v, z } = headOf(mover); if (z > 1 || Math.abs(u) > .9 || v < -.5 || v > .9) continue; const close = !near && away < REACH; if (close) near = { mover, away }; if (shown.length >= room) break;
        const width = 30 + mover.advice.hook.length * 7.6 + (close ? 30 : 0), x = THREE.MathUtils.clamp((u * .5 + .5) * W, width / 2 + 12, W - width / 2 - 12); let y = (.5 - v * .5) * H - 12;
        if (onRobot(x, y, width, 42)) { if (!close && y - box.top > 150) continue; y = box.top - 14; } y = Math.max(labelTop() + 32, y); if (onRobot(x, y, width, 42)) continue; if (shown.some(o => Math.abs(o.x - x) < (o.width + width) / 2 + 8 && Math.abs(o.y - y) < 58)) continue;
        shown.push({ mover, x, y, width, close });
      }
    }
    // A line keeps its bubble while it is up, so nothing jumps when somebody else speaks.
    const waiting = shown.filter(one => { const bubble = bubbles.find(b => b.mover === one.mover); if (bubble) show(bubble, one); return !bubble; });
    for (const bubble of bubbles) if (bubble.mover && !shown.some(one => one.mover === bubble.mover)) { bubble.el.hidden = true; bubble.mover = null; }
    for (const one of waiting) { const bubble = bubbles.find(b => !b.mover); if (bubble) show(bubble, one); }
  }
  function show(bubble, { mover, x, y, close }) {
    const { el } = bubble; if (bubble.mover !== mover) { bubble.mover = mover; el.firstChild.textContent = mover.advice.hook; el.setAttribute('aria-label', `${mover.advice.name}, ${mover.advice.field.toLowerCase()}: ${mover.advice.hook} Ask for advice.`); el.hidden = false; bubble.close = null; }
    if (bubble.close !== close) { bubble.close = close; el.dataset.close = String(close); }
    const left = `${Math.round(x)}px`, top = `${Math.round(y)}px`; if (bubble.left !== left) el.style.left = bubble.left = left; if (bubble.top !== top) el.style.top = bubble.top = top;
  }

  // ── The card ───────────────────────────────────────────────────────────────
  const card = document.createElement('section'); card.className = 'world-talk'; card.hidden = true;
  card.innerHTML = '<div class="world-talk-head"><span class="world-talk-step"></span><button type="button" class="world-talk-close" aria-label="End the conversation">×</button></div><h2 tabindex="-1"><span></span> <small></small></h2><p aria-live="polite"></p><div class="world-talk-actions"><a href="/contact/">Talk to Geeking Out <span aria-hidden="true">↗</span><kbd aria-hidden="true">Enter</kbd></a><button type="button" class="world-talk-next"><span></span><kbd aria-hidden="true">E</kbd></button></div>';
  stage.append(card); const q = selector => card.querySelector(selector), contact = q('a'), next = q('.world-talk-next');
  function say() {
    const list = cards(current.advice), last = step === list.length - 1; q('.world-talk-step').textContent = list[step].step; q('p').textContent = list[step].text; next.firstChild.textContent = last ? 'Thanks!' : step === list.length - 2 ? 'What next?' : 'Another tip';
    card.dataset.last = String(last); height = 0;
  }
  function open(mover, fromKeyboard) {
    going = null; current = mover; step = 0; lift = 0; mover.talking = true; const { name, job, topic } = mover.advice;
    q('h2 span').textContent = name; q('h2 small').textContent = job; card.setAttribute('aria-label', `Advice from ${name}`); contact.dataset.service = topic; say(); card.hidden = false; stage.dataset.talking = mover.name; place(); sfx('blip'); if (fromKeyboard) q('h2').focus({ preventScroll: true });
  }
  /** Goes up to someone, who waits, and opens the card. */
  function start(mover, { fromKeyboard = false } = {}) {
    if (!free() || current === mover) return; stop(); const at = mover.routine, here = zoneAt(at.x, at.z); mover.talking = true; leave();
    // Where to stand: near them, near here, and where the camera has room to see them both. One's own spot counts too.
    const toward = Math.atan2(me.x - at.x, me.z - at.z), others = movers.filter(o => o !== mover).map(o => o.routine), spots = [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, 3.1].map(turn => ({ x: at.x + Math.sin(toward + turn) * BESIDE, z: at.z + Math.cos(toward + turn) * BESIDE }));
    const away = Math.hypot(me.x - at.x, me.z - at.z); if (away < REACH && away > 1.1) spots.unshift({ x: me.x, z: me.z, stay: true });
    const between = (x, z, yaw, s) => { const cx = x + Math.sin(yaw) * 4 + Math.cos(yaw) * s, cz = z + Math.cos(yaw) * 4 - Math.sin(yaw) * s; return others.filter(o => [[x, z], [at.x, at.z]].some(([tx, tz]) => { const dx = tx - cx, dz = tz - cz, t = THREE.MathUtils.clamp(((o.x - cx) * dx + (o.z - cz) * dz) / (dx * dx + dz * dz), 0, .94); return Math.hypot(cx + dx * t - o.x, cz + dz * t - o.z) < .42; })).length; };
    let best = null; for (const spot of spots) {
      if (!spot.stay && (!canStand(spot.x, spot.z, .36) || zoneAt(spot.x, spot.z) !== here || others.some(o => Math.hypot(o.x - spot.x, o.z - spot.z) < .6))) continue;
      const face = Math.atan2(spot.x - at.x, spot.z - at.z); for (const s of [1, -1]) { const cost = Math.hypot(spot.x - me.x, spot.z - me.z) * .5 + (1 - player.room(spot.x, spot.z, face + SWING * s, .8 * s)) * 5 + between(spot.x, spot.z, face + SWING * s, .8 * s) * 1.1 + (s < 0 ? .25 : 0); if (!best || cost < best.cost) best = { spot, s, cost }; }
    }
    side = best?.s || 1; const face = { x: at.x, y: 1.5, z: at.z, turn: SWING * side }, ready = () => open(mover, fromKeyboard);
    const fromHere = () => { if (away > LEFT) return stop(); turnTo(face); ready(); }; going = { mover, since: performance.now() };
    if (!best || best.spot.stay) return fromHere();
    if (!walkTo(best.spot, { look: face, done: ready, showMarker: false })) fromHere(); // no way there: talk from here if they are near enough
  }
  function stop() { if (going) { going.mover.talking = false; going = null; } if (!current) return; current.talking = false; current = null; lift = 0; card.hidden = true; delete stage.dataset.talking; }
  function onward() { if (!current) return; if (step === cards(current.advice).length - 1) { stop(); focus(); sfx('click'); return; } step++; say(); place(); sfx('blip'); }
  // A click hands the keys back to the scene, so E goes on working.
  on(next, 'click', event => { onward(); if (event.detail) focus(); });
  on(q('.world-talk-close'), 'click', () => { stop(); focus(); }); on(contact, 'click', () => { pointed(); queueMicrotask(stop); });

  /** Beside whoever is talking on a wide screen; the style sheet keeps it along the foot of a narrow one. */
  let left = null, top = null, slim = null;
  function place(dt = 0) {
    const W = stage.clientWidth, H = stage.clientHeight, now = narrow(); if (slim !== now) { slim = now; card.dataset.slim = String(now); left = top = null; height = 0; } height ||= card.offsetHeight;
    if (now) { card.style.left = card.style.top = ''; const over = Math.min(box.bottom + 12 - (H - 12 - height), box.top - 74) / metre(1); // the feet clear of the card, the head clear of the buttons
      if (box.on) lift = THREE.MathUtils.clamp(lift + over * Math.min(1, dt * 1.8), 0, 1.5); return; }
    lift = 0; const width = card.offsetWidth, head = headOf(current), x = (head.x * .5 + .5) * W, y = (.5 - head.y * .5) * H, most = W - width - 20, clear = l => !box.on || l > box.x + box.half + 12 || l + width < box.x - box.half - 12;
    // On their far side from the robot; or wherever there is room beside it.
    const wanted = [x + 70 * side - (side < 0 ? width : 0), side > 0 ? most : 20, side > 0 ? 20 : most].map(l => THREE.MathUtils.clamp(l, 20, most)), l = wanted.find(clear) ?? wanted[1];
    const roof = H < 480 ? 74 : l < 170 ? 150 : 96, t = THREE.MathUtils.clamp(y - 24, roof, Math.max(roof, H - height - (H < 480 ? 12 : l < 220 ? 190 : 84))), ease = left === null || !dt ? 1 : 1 - Math.exp(-dt * 7); left = left === null ? l : left + (l - left) * ease; top = top === null ? t : top + (t - top) * ease; card.style.left = `${left.toFixed(1)}px`; card.style.top = `${top.toFixed(1)}px`;
    const level = y > top - 10 && y < top + 70; card.dataset.tail = !level ? '' : left > x + 20 && left < x + 150 ? 'left' : left + width < x - 20 && left + width > x - 150 ? 'right' : '';
  }
  return {
    start, stop, onward, contact: () => contact.click(), get active() { return Boolean(current); }, get busy() { return Boolean(current || going); }, get near() { return near; }, get lift() { return lift; }, get side() { return side; }, get card() { return card; }, speakers,
    of: person => speakers.find(mover => mover.person === person) || null,
    /** Once a frame, after the camera has moved. `place`: the room the robot is in. */
    update(dt, room) {
      if (going && (!free() || (!auto.path.length && !auto.look && performance.now() - going.since > 300))) stop(); // the visitor went somewhere else
      if (current) { const { routine } = current; if (!free() || Math.hypot(me.x - routine.x, me.z - routine.z) > LEFT) { left = top = null; stop(); } else place(dt); } else left = top = null;
      callOut(room);
    },
  };
}
