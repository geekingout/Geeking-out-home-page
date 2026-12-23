// What someone does all day: walk to a place, do something there for a while, walk to the next. They wait for
// whoever is in their way, and change their mind if the wait gets long. No three.js here, so it can be tested.
// A heading of 0 faces +z, as the people and the robots do.
const TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * `stops`: { x, z, look: {x, z} | face: heading, doing, stay: [least, most] seconds, beside }. `beside` is the open
 * floor next to a chair, which one steps to and from.
 * `findPath(from, to)` returns the corners to walk through, or nothing when there is no way.
 */
export function createRoutine({ stops, pace = 1, seed = 1, findPath, first = 0 }) {
  let rolls = seed * 7919 + 17; const roll = () => (rolls = rolls * 16807 % 2147483647) / 2147483647;
  const faceAt = stop => stop.look ? Math.atan2(stop.look.x - stop.x, stop.look.z - stop.z) : stop.face ?? null, stayAt = stop => { const [a, b] = stop.stay || [6, 14]; return a + (b - a) * roll(); };
  const me = { x: stops[first].x, z: stops[first].z, heading: faceAt(stops[first]) ?? 0, speed: 0, doing: stops[first].doing || 'stand', stop: first, path: [], waited: 0 };
  let stay = stayAt(stops[first]) * (.35 + roll() * .65), rising = 0;
  // Onto a chair and off it again: a short slide while the body sits down or gets up, since nobody walks through a stool.
  let glide = null; const slide = (to, time) => { glide = { x: me.x, z: me.z, dx: to.x - me.x, dz: to.z - me.z, t: 0, time }; };
  const slideOn = dt => { if (!glide) return; glide.t = Math.min(1, glide.t + dt / glide.time); const k = glide.t * glide.t * (3 - 2 * glide.t); me.x = glide.x + glide.dx * k; me.z = glide.z + glide.dz * k; if (glide.t === 1) glide = null; };
  const choose = () => {
    // Round the list in order, now and then skipping one, so nobody's day looks like a loop.
    for (let tries = 0; tries < stops.length; tries++) { const next = (me.stop + 1 + (stops.length > 2 && roll() < .3 ? 1 : 0) + tries) % stops.length; if (next === me.stop) continue; const to = stops[next], beside = stops[me.stop].beside, route = findPath(beside || { x: me.x, z: me.z }, to.beside || to), path = route?.length ? [...route] : null; if (path) { rising = beside ? .9 : .15; if (beside) slide(beside, .9); me.stop = next; me.path = path; me.doing = 'walk'; me.waited = 0; return; } }
    stay = 4;
  };
  return Object.assign(me, {
    get walking() { return me.path.length > 0; },
    /** `inWay`: points someone is standing or walking at. `hold`: stay put, because someone is talking to them. `toward`: and turn to face them. */
    update(dt, { inWay = [], hold = false, toward = null } = {}) {
      if (hold && toward && !glide) { me.speed *= Math.exp(-dt * 12); if (me.speed < .03) me.speed = 0; if (me.doing !== 'sit') me.heading += wrap(Math.atan2(toward.x - me.x, toward.z - me.z) - me.heading) * (1 - Math.exp(-dt * 5)); return me; }
      slideOn(dt); if (!me.path.length) { me.speed = 0; const face = faceAt(stops[me.stop]); if (face !== null) me.heading += wrap(face - me.heading) * (1 - Math.exp(-dt * 5)); if (!hold && (stay -= dt) <= 0) choose(); return me; }
      if (rising > 0) { rising -= dt; return me; } // up from a chair, or a breath before setting off
      let left = 0, from = me; for (const p of me.path) { left += Math.hypot(p.x - from.x, p.z - from.z); from = p; }
      const next = me.path[0], dx = next.x - me.x, dz = next.z - me.z, far = Math.hypot(dx, dz), want = Math.atan2(dx, dz), off = wrap(want - me.heading); me.heading += clamp(off * (1 - Math.exp(-dt * 7)), -4.2 * dt, 4.2 * dt);
      const sin = Math.sin(want), cos = Math.cos(want), blocked = inWay.some(p => { const ax = p.x - me.x, az = p.z - me.z, ahead = ax * sin + az * cos; return ahead > .05 && ahead < Math.min(1.15, far + .5) && Math.abs(ax * cos - az * sin) < .5; });
      const goal = hold || blocked ? 0 : pace * clamp(Math.cos(off) * 1.25 - .25, 0, 1) * Math.min(1, left / .7 + .35); me.speed += (goal - me.speed) * (1 - Math.exp(-dt * (goal < me.speed ? 10 : 4))); if (me.speed < .03 && !goal) me.speed = 0;
      if (blocked && !hold) { me.waited += dt; if (me.waited > 2.4) { me.path = []; me.doing = 'stand'; stay = .4 + roll(); return me; } } else me.waited = 0;
      const step = Math.min(far, me.speed * dt); if (far > 1e-6) { me.x += dx / far * step; me.z += dz / far * step; }
      if (far - step < .06) { me.path.shift(); if (!me.path.length) { const stop = stops[me.stop]; me.x = next.x; me.z = next.z; me.speed = 0; me.doing = stop.doing || 'stand'; stay = stayAt(stop); if (stop.beside) slide(stop, .8); } }
      return me;
    },
  });
}
