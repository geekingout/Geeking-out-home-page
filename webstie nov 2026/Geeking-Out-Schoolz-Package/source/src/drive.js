import { AVENUES, OPEN, PARKED, STREET, parkedRect } from './city/plan.js';

// Driving the GO car: arcade steering that keeps to the roads. The car slides along a curb instead of
// climbing it, so it never meets anyone on a sidewalk, and it stops at whatever else is in the road.
// Headings follow the traffic's: 0 looks east (+x), a quarter turn (+) looks north (-z).
export const GO_CAR = { length: 4.1, width: 1.78, wheelbase: 2.46, top: 15, reverse: 5, home: { x: 5.9, z: STREET.parkNorth + .1, heading: Math.PI } };
const { min, max, abs, sign, cos, sin, tan, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v));
const roads = [
  { minX: AVENUES[0].x0 + AVENUES[0].walk, maxX: AVENUES.at(-1).x1 - AVENUES.at(-1).walk, minZ: STREET.northCurb, maxZ: STREET.southCurb },
  ...AVENUES.map(a => ({ minX: a.x0 + a.walk, maxX: a.x1 - a.walk, minZ: OPEN.minZ, maxZ: OPEN.maxZ })),
];
const parked = PARKED.map(car => { const r = parkedRect(car); return { minX: r.x0, maxX: r.x1, minZ: r.z0, maxZ: r.z1 }; });
/** Three circles down the middle stand for the car: quick to check, and they slide along things. */
const DISCS = [-1.24, 0, 1.24], R = .84;
const inRoad = (x, z) => roads.some(o => x > o.minX + R && x < o.maxX - R && z > o.minZ + R && z < o.maxZ - R);
const touches = (o, x, z) => { const dx = x - clamp(x, o.minX, o.maxX), dz = z - clamp(z, o.minZ, o.maxZ); return dx * dx + dz * dz < R * R; };

/** Is there room for the car here? `others` are rectangles that move; one already overlapping never traps the car. */
export function roomFor(x, z, heading, others = [], from = null) {
  const c = cos(heading), s = sin(heading), solid = from ? others.filter(o => !DISCS.some(d => touches(o, from.x + cos(from.heading) * d, from.z - sin(from.heading) * d))) : others;
  return DISCS.every(d => { const px = x + c * d, pz = z - s * d; return inRoad(px, pz) && !parked.some(o => touches(o, px, pz)) && !solid.some(o => touches(o, px, pz)); });
}

export const newCar = (at = GO_CAR.home) => ({ x: at.x, z: at.z, heading: at.heading, v: 0, steer: 0, spin: 0, brake: 0, hit: 0 });

/** One step. `throttle` and `steer` run -1..1 (steer + is right). `car.hit` is how hard it met something. */
export function driveStep(car, { throttle = 0, steer = 0, hold = false } = {}, dt, others = []) {
  dt = clamp(dt, 0, .05); car.hit = 0; const v = car.v;
  // The faster it goes, the less the wheels turn.
  const lock = .62 / (1 + (v / 6.5) ** 2 * .72); car.steer += (clamp(steer, -1, 1) * lock - car.steer) * min(1, dt * 7);
  const slowing = hold || (throttle && sign(throttle) !== sign(v) && abs(v) > .4); let push;
  if (slowing) push = -sign(v) * 15; else if (throttle > 0) push = 7.6 * throttle * (1 - v / GO_CAR.top); else if (throttle < 0) push = 5 * throttle * (1 + v / GO_CAR.reverse); else push = -sign(v) * min(2.6, abs(v) / max(dt, 1e-3));
  const next = v + push * dt; car.v = slowing && sign(next) !== sign(v) ? 0 : clamp(next, -GO_CAR.reverse, GO_CAR.top); car.brake = slowing || (!throttle && abs(car.v) < .1) ? 1 : 0;
  const travel = car.v * dt; if (abs(travel) < 1e-6) return car;
  const turned = car.heading - travel / GO_CAR.wheelbase * tan(car.steer), at = heading => { const mid = (car.heading + heading) / 2; return { x: car.x + cos(mid) * travel, z: car.z - sin(mid) * travel, heading }; };
  // Blocked: ease the nose away from the curb, a little more each try, before giving up.
  for (const nudge of [0, .02, -.02, .05, -.05, .09, -.09, .14, -.14]) { const go = at(turned + nudge); if (!roomFor(go.x, go.z, go.heading, others, car)) continue; if (nudge) car.v *= 1 - min(.5, abs(nudge) * 9 * dt * 4); car.spin += travel / .34; return Object.assign(car, go); }
  car.hit = abs(car.v); car.v *= -.22; if (abs(car.v) < .35) car.v = 0; return car;
}

/** The sides of each road where nothing drives past: 0 is its north or west side. */
const KERBS = [[0, 1], [0], [1], [1]];
/** A clear stretch of road beside someone, for a car that comes when it is called. */
export function parkNear({ x, z }, others = []) {
  const spots = []; for (const [i, way] of roads.entries()) { const along = way.maxX - way.minX > way.maxZ - way.minZ; for (const side of KERBS[i]) for (let d = -14; d <= 14; d += 1) { const px = along ? x + d : side ? way.maxX - 1.15 : way.minX + 1.15, pz = along ? side ? way.maxZ - 1.15 : way.minZ + 1.15 : z + d, heading = along ? side ? 0 : Math.PI : side ? Math.PI / 2 : -Math.PI / 2; const away = hypot(px - x, pz - z); if (away > 2.6 && roomFor(px, pz, heading, others)) spots.push({ x: px, z: pz, heading, away }); } }
  return spots.sort((a, b) => a.away - b.away)[0] || GO_CAR.home;
}
/** Where to stand to get in, or to step out: beside either door, then behind, then in front. */
export function besideCar(car, open) {
  const c = cos(car.heading), s = sin(car.heading); for (const curb of [true, false]) for (const [along, across] of [[-.1, -1.45], [-.1, 1.45], [-.9, -1.5], [-.9, 1.5], [-2.7, 0], [2.7, 0], [-.1, -2.1], [-.1, 2.1]]) { const x = car.x + c * along + s * across, z = car.z - s * along + c * across; if (!(curb && roads.some(o => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ)) && open(x, z)) return { x, z }; }
  return null;
}
export const carRect = car => { const c = abs(cos(car.heading)), s = abs(sin(car.heading)), hx = GO_CAR.length / 2 * c + GO_CAR.width / 2 * s, hz = GO_CAR.length / 2 * s + GO_CAR.width / 2 * c; return { minX: car.x - hx, maxX: car.x + hx, minZ: car.z - hz, maxZ: car.z + hz }; };
