import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSolids } from '../src/solids.js';
import { GO_BIKE, GO_CAR, newCar, driveStep, parkNear, besideCar, carRect, roomFor } from '../src/drive.js';
import { takeOff, flyStep, roofStep, CEILING } from '../src/flight.js';
import { createRoutine } from '../src/routine.js';
import { ALLEY, E85, OPEN, YARD } from '../src/city/plan.js';
import { STROLLS, canStand, destinations, findPath, zoneAt } from '../src/navigation.js';

const drive = (car, ways, seconds, others) => { for (let t = 0; t < seconds; t += 1 / 60) driveStep(car, ways, 1 / 60, others); return car; };
const pavement = (x, z) => canStand(x, z, .3);

test('the car pulls away, brakes to a stop, and backs up', () => {
  const car = newCar(); drive(car, { throttle: 1 }, 2); assert.ok(car.v > 5 && car.v <= GO_CAR.top); assert.ok(car.x < GO_CAR.home.x - 5, 'it faces west at the curb');
  drive(car, { hold: true }, 3); assert.ok(Math.abs(car.v) < .05); const x = car.x; drive(car, { throttle: -1 }, 1.5); assert.ok(car.v < 0 && car.x > x);
});

test('no amount of careless driving leaves the road or enters another car', () => {
  const parked = { minX: -9, maxX: -4.8, minZ: 6.9, maxZ: 8.8 };
  for (let seed = 1; seed <= 6; seed++) {
    const car = newCar(); let roll = seed * 7919, steer = 0, throttle = 1; const next = () => (roll = roll * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 40; i++) {
      if (i % 45 === 0) { steer = next() * 2 - 1; throttle = next() < .8 ? 1 : -1; } driveStep(car, { steer, throttle }, 1 / 60, [parked]);
      assert.ok([car.x, car.z, car.v, car.heading].every(Number.isFinite)); assert.ok(car.x > OPEN.minX && car.x < OPEN.maxX && car.z > OPEN.minZ && car.z < OPEN.maxZ, `off the map at ${car.x}, ${car.z}`);
      assert.ok(roomFor(car.x, car.z, car.heading, [parked]), `seed ${seed}, step ${i}: ${car.x}, ${car.z}`);
    }
  }
});

test('one gets out onto the sidewalk, and a car that is called stops on a road with room for it', () => {
  const door = besideCar(newCar(), pavement); assert.ok(door); assert.equal(zoneAt(door.x, door.z), 'sidewalk'); assert.ok(door.z < GO_CAR.home.z, 'on the curb side');
  for (const at of [{ x: 0, z: 4 }, { x: -20, z: 5 }, { x: 24, z: 5 }, { x: 2, z: 18 }]) { const spot = parkNear(at); assert.ok(spot, JSON.stringify(at)); assert.ok(roomFor(spot.x, spot.z, spot.heading)); assert.ok(Math.hypot(spot.x - at.x, spot.z - at.z) < 22); const car = newCar(spot); assert.ok(besideCar(car, pavement), 'and its door opens'); }
  const box = carRect(newCar()); assert.ok(Math.abs(box.maxX - box.minX - GO_CAR.length) < .01);
});

/** Steers for one place after another, the way a visitor would. */
const rideTo = (bike, places, seconds) => { let next = 0; for (let t = 0; t < seconds && next < places.length; t += 1 / 60) { const [x, z] = places[next], want = Math.atan2(bike.z - z, x - bike.x), off = Math.atan2(Math.sin(want - bike.heading), Math.cos(want - bike.heading)); driveStep(bike, { throttle: bike.v < 3.5 ? 1 : 0, steer: Math.max(-1, Math.min(1, -off * 2)) }, 1 / 60); assert.ok(roomFor(bike.x, bike.z, bike.heading, [], null, GO_BIKE), `at ${bike.x}, ${bike.z}`); if (Math.hypot(bike.x - x, bike.z - z) < 1.6) next++; } return next === places.length; };

test('the bike is hidden: a walk away, out of sight from the street, and it can be reached and got onto', () => {
  const bike = newCar(null, GO_BIKE); assert.ok(bike.x > YARD.x0 && bike.x < YARD.x1 && bike.z > YARD.z0 && bike.z < YARD.z1); assert.ok(roomFor(bike.x, bike.z, bike.heading, [], null, GO_BIKE));
  assert.ok(bike.x < ALLEY.x0 - 3, 'round the corner from the alley'); const beside = besideCar(bike, pavement); assert.ok(beside); assert.ok(findPath({ x: .2, z: 5.3 }, beside).length, 'there is a way to it on foot');
  const box = carRect(bike); assert.ok(Math.abs(box.maxX - box.minX - GO_BIKE.length) < .01);
});

test('the bike rides out of the yard, down the alley, into the road and back in; the car stays out', () => {
  const bike = newCar(null, GO_BIKE); assert.ok(rideTo(bike, [[13.4, 41.4], [14.2, 48], [14.1, 62], [14.2, 70], [6, 72.5]], 40), `stopped at ${bike.x}, ${bike.z}`); assert.ok(bike.z > E85.northCurb);
  Object.assign(bike, { x: 14.1, z: 71, heading: Math.PI / 2, v: 0, steer: 0 }); assert.ok(rideTo(bike, [[14.1, 60], [14, 48]], 20), 'and back up the alley'); assert.ok(!roomFor(14.1, 56, Math.PI / 2), 'no room for a car there');
});

test('no amount of careless riding leaves the roads, the alley and the yard', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const bike = newCar(seed % 2 ? null : { x: 14.1, z: 71, heading: 0 }, GO_BIKE); let roll = seed * 6151, steer = 0, throttle = 1, fastest = 0; const next = () => (roll = roll * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 40; i++) { if (i % 45 === 0) { steer = next() * 2 - 1; throttle = next() < .8 ? 1 : -1; } driveStep(bike, { steer, throttle }, 1 / 60); fastest = Math.max(fastest, bike.v); assert.ok(roomFor(bike.x, bike.z, bike.heading, [], null, GO_BIKE), `seed ${seed}, step ${i}: ${bike.x}, ${bike.z}`); } assert.ok(fastest <= GO_BIKE.top);
  }
});

test('on 85th Street and by the park too, a ride that is called stops in the road, never across the alley', () => {
  for (const spec of [GO_CAR, GO_BIKE]) for (const at of [{ x: 0, z: 63 }, { x: 14, z: 63 }, { x: 14, z: 56 }, { x: 0, z: 82 }, { x: -20, z: 81 }, { x: 60, z: 63 }]) { const spot = parkNear(at, [], spec); assert.ok(roomFor(spot.x, spot.z, spot.heading, [], null, spec), JSON.stringify(at)); assert.ok(Math.hypot(spot.x - at.x, spot.z - at.z) < 22, JSON.stringify(at)); assert.ok(!(spot.x > ALLEY.x0 && spot.x < ALLEY.x1 && spot.z < E85.northCurb + 2)); assert.ok(besideCar(newCar(spot, spec), pavement)); }
});

test('passers-by never walk through what stands on the sidewalk, and everywhere worth a visit can be walked to', () => {
  for (const [name, way] of Object.entries(STROLLS)) for (let d = 0; d < 200; d += .4) { const { x, z } = way(d); assert.ok(canStand(x, z, .24), `${name} at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  for (const place of ['cafe', 'cafeDoor', 'park', 'yard']) assert.ok(findPath({ x: .2, z: 5.3 }, destinations[place]).length, place);
});

test('flying goes up, over a building, down onto its roof and off again, and never through a wall', () => {
  const solids = createSolids(); solids.add({ minX: -6, maxX: 6, minZ: -12, maxZ: 0, top: 14 });
  const world = { solids, ground: () => 0, open: () => true }, body = { x: 0, y: 0, z: 4, vx: 0, vy: 0, vz: 0 }, fly = (ways, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) if (flyStep(body, ways, 0, 1 / 60, world)) return true; return false; };
  takeOff(body); assert.equal(fly({}, 2), false); assert.ok(body.y > 1, 'it hangs in the air by itself');
  fly({ forward: 1 }, 3); assert.ok(body.z > 0, 'the wall holds'); fly({ lift: 1 }, 5); assert.ok(body.y > 15);
  fly({ forward: 1 }, .9); assert.ok(body.z < 0); assert.equal(fly({ lift: -1 }, 6), true); assert.equal(body.y, 14);
  let off = false; for (let i = 0; i < 400 && !off; i++) off = roofStep(body, 0, .05, solids); assert.ok(off, 'the edge is an edge'); assert.ok(body.z > -.6);
  body.air = 9; fly({ lift: 1 }, 30); assert.ok(body.y <= CEILING); fly({ forward: 1, side: 1, fast: true }, 30); assert.ok(body.x < OPEN.maxX && body.z > OPEN.minZ);
});

test('landing on something crowded drifts to the nearest open ground', () => {
  const world = { solids: createSolids(), ground: () => 0, open: x => Math.abs(x) > 1 }, body = { x: .1, y: 6, z: 4, vx: 0, vy: 0, vz: 0, air: 9 };
  let down = false; for (let i = 0; i < 1200 && !down; i++) down = flyStep(body, { lift: -1 }, 0, 1 / 60, world); assert.ok(down); assert.ok(Math.abs(body.x) > 1);
});

test('a routine walks its rounds, waits for whoever is in the way, and stays when spoken to', () => {
  const stops = [{ x: 0, z: 0, stay: [1, 1] }, { x: 4, z: 0, stay: [1, 1] }], routine = () => createRoutine({ stops, pace: 1.2, findPath: (from, to) => [to] });
  const run = (me, seconds, ways) => { for (let t = 0; t < seconds; t += 1 / 60) me.update(1 / 60, ways); return me; };
  assert.ok(run(routine(), 3.4).x > .5); const held = run(routine(), 8, { hold: true }); assert.equal(held.x, 0);
  const waiting = routine(); for (let t = 0; t < 3.2; t += 1 / 60) { waiting.update(1 / 60, { inWay: [{ x: 1.6, z: 0 }] }); assert.ok(waiting.x < 1.4, 'walked into someone'); }
});

test('nobody walks through a stool: one steps off it to the side, and comes back the same way', () => {
  const seat = { x: 0, z: 0, doing: 'sit', stay: [1, 1], beside: { x: .6, z: .5 } }, routes = [], me = createRoutine({ stops: [seat, { x: 5, z: 3, stay: [1, 1] }], pace: 1.2, findPath: (from, to) => { routes.push([from, to]); return [to]; } });
  let sat = 0, away = false; for (let t = 0; t < 30 && sat < 2; t += 1 / 60) { const was = me.doing; me.update(1 / 60); if (me.x > 4) away = true; if (was !== 'sit' && me.doing === 'sit') sat++; if (me.speed > 0) assert.ok(Math.hypot(me.x, me.z) > .5, 'walking on the stool'); }
  assert.ok(away && sat, 'out and back'); for (const [from, to] of routes) assert.ok(from.x > .5 && to.x > .5, 'routes begin and end beside the seat'); for (let t = 0; t < .9; t += 1 / 60) me.update(1 / 60);
  assert.ok(Math.hypot(me.x, me.z) < .7);
});
