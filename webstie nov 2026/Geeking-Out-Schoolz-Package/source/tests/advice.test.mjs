import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADVISERS, ROUNDS, adviceFrom, cards } from '../src/advice.js';
import { BLOCK_SEATS, GO_CAFE } from '../src/city/plan.js';
import { ROUTINES, STROLLS, canStand, findPath, personRect, zoneAt } from '../src/navigation.js';

const outside = ADVISERS.filter(person => person.stops), spots = outside.flatMap(person => person.stops.map(stop => ({ ...stop, who: person.id })));

test('there is a crowd at the cafe, on a phone too, and all three kinds of advice in it', () => {
  assert.ok(outside.length >= 12); assert.ok(outside.filter(person => person.phone).length >= 8);
  for (const group of [ADVISERS, ADVISERS.filter(person => person.phone)]) for (const field of ['Business', 'Software', 'Marketing']) assert.ok(group.filter(person => person.field === field).length >= 2, field);
  for (const one of ADVISERS) assert.ok(ROUTINES[one.id], `${one.id} has no round`);
});

test('whoever gives advice says who they are, and ends by sending the visitor to us', () => {
  const said = [], taken = [...readFileSync(new URL('../src/content.ts', import.meta.url), 'utf8').matchAll(/name: '([^']+)'/g)].flatMap(m => m[1].split(' ')); assert.ok(taken.length > 20);
  for (const one of ADVISERS) {
    assert.ok(!['Joe', 'Sunny', ...taken].includes(one.name), `${one.name} is somebody else on the site`); assert.equal(one.tips.length, 2); assert.ok(one.job && one.topic);
    assert.ok(one.hook.length <= 34, `${one.name} calls out too much for a phone`); for (const text of [...one.tips, one.lead]) assert.ok(text.length > 40 && text.length <= 135, `${one.name}: ${text.length} letters`);
    assert.match(one.lead, /Geeking Out/); assert.doesNotMatch(one.topic, /[.!?]$|^[A-Z][a-z]/, 'it finishes a sentence in the contact form');
    // Neighbors, not testimonials: nobody is a client, and nobody quotes a figure.
    assert.doesNotMatch([one.hook, ...one.tips, one.lead].join(' '), /\d|percent|built (my|our)|for (me|us)\b|—/i, one.name);
    const steps = cards(one); assert.equal(steps.length, 3); assert.equal(steps.at(-1).text, one.lead); said.push(one.name, one.hook, one.topic, ...one.tips, one.lead);
  }
  assert.equal(new Set(said).size, said.length, 'nobody repeats anybody'); assert.equal(adviceFrom('nobody'), null);
  assert.match(readFileSync(new URL('../src/talk.js', import.meta.url), 'utf8'), /<a href="\/contact\/">/);
});

test('they have somewhere to stand, out of the doorway and off the road, and never the same place twice', () => {
  for (const { who, x, z, doing, beside, look } of spots) {
    assert.ok(look, `${who} looks at nobody`); const at = beside || { x, z }; assert.ok(canStand(at.x, at.z), `${who} at ${at.x}, ${at.z}`); assert.equal(zoneAt(at.x, at.z), doing === 'stand' && z < -6 && x > -29 ? 'cafe' : 'sidewalk', 'out front, or at the counter for a moment');
    assert.equal(doing === 'sit', Boolean(beside)); assert.ok(z < 6.4 && x > -34 && x < -15, `${who} has wandered off`);
    assert.ok(!(x > GO_CAFE.doorX0 - .1 && x < GO_CAFE.doorX1 + .1 && z < 3.6), `${who} is in the doorway`);
  }
  for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .7, `${a.who} and ${b.who} at ${a.x}, ${a.z}`);
  const seats = spots.filter(stop => stop.doing === 'sit').map(stop => `${stop.x} ${stop.z}`), known = Object.values(BLOCK_SEATS).map(seat => `${seat.x} ${seat.z}`); assert.ok(seats.length >= 5); for (const seat of seats) assert.ok(known.includes(seat));
  // Whoever strolls past on the pavement turns back before the crowd.
  for (let d = 0; d < 100; d += .5) assert.ok(STROLLS.north(d).x > -15.6);
});

test('a way round people is found when there is one, and anyone can be walked up to', () => {
  const start = { x: -21.1, z: 6.2 }, first = outside.map(person => person.stops[0]), standing = first.map(stop => personRect(stop, .28));
  for (const stop of first) {
    const near = [0, .8, 1.6, 2.4, 3.1, -.8, -1.6, -2.4].map(turn => ({ x: stop.x + Math.sin(turn) * 1.6, z: stop.z + Math.cos(turn) * 1.6 })).filter(spot => canStand(spot.x, spot.z, .36) && first.every(o => Math.hypot(o.x - spot.x, o.z - spot.z) > .6));
    assert.ok(near.some(spot => findPath(start, spot, standing).length), `no way to ${stop.x}, ${stop.z}`);
  }
  const wall = [{ minX: -1, maxX: 1, minZ: 4, maxZ: 4.5 }], way = findPath({ x: 0, z: 2.6 }, { x: 0, z: 6 }, wall); assert.ok(way.length > 1, 'round them, not through them'); assert.equal(findPath({ x: 0, z: 2.6 }, { x: 0, z: 6 }).length, 1);
});
