import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { STANDING, canStand, destinations, findPath, slideMove, personRect } from '../src/navigation.js';

const home = new URL('../public/people/', import.meta.url), { people, clips } = JSON.parse(readFileSync(new URL('people.json', home)));
const source = ['../src/world.js', '../src/schoolz.js', '../src/staffy.js', '../src/city/people.js'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');

test('everyone who is asked for has their files, at a size a phone can carry', () => {
  const asked = [...new Set([...source.matchAll(/who:\s*(?:x<0\?)?'(\w+)'(?::'(\w+)')?|\[\['(\w+)', '(?:stride|walk|call)'|, \['(\w+)', '(?:walk|stride)'/g)].flatMap(m => m.slice(1)).filter(Boolean))].sort();
  assert.deepEqual(asked, Object.keys(people).sort());
  for (const [who, { hair }] of Object.entries(people)) {
    const files = [`${who}.glb`, ...['color', 'normal', ...(hair ? ['hair'] : [])].flatMap(name => [`${who}-${name}.webp`, `${who}-${name}-low.webp`]), `${who}-surface.webp`];
    for (const file of files) assert.ok(existsSync(new URL(file, home)), file);
    const phone = files.filter(file => file.includes('-low') || file.endsWith('.glb') || file.includes('surface')).reduce((sum, file) => sum + statSync(new URL(file, home)).size, 0); assert.ok(phone < 360_000, `${who} is ${phone} bytes on a phone`);
  }
  const expected = new Set(['people.json', 'ROCKETBOX-LICENSE.txt', 'motion-f.glb', 'motion-m.glb']); for (const file of readdirSync(home)) assert.ok(expected.has(file) || people[file.replace(/(-(color|normal|hair|surface)(-low)?)?\.(glb|webp)$/, '')], `nobody uses ${file}`);
});

test('every clip a habit names was packed, and walks know how far a stride goes', () => {
  const code = readFileSync(new URL('../src/characters.js', import.meta.url), 'utf8'), habits = code.slice(code.indexOf('const HABITS'), code.indexOf('};', code.indexOf('const HABITS')));
  for (const [, clip] of habits.matchAll(/'([fm][A-Z]\w+)'/g)) assert.ok(clips[clip], clip);
  for (const walk of ['fWalk', 'fStride', 'mWalk']) assert.ok(clips[walk].stride > 1 && clips[walk].stride < 1.8);
});

test('nobody standing still can be walked through, and every stop can still be reached', () => {
  for (const [who, spot] of Object.entries(STANDING)) assert.equal(canStand(spot.x, spot.z), false, who);
  for (const [name, stop] of Object.entries(destinations)) { assert.ok(canStand(stop.x, stop.z), name); assert.ok(findPath({ x: .2, z: 5.3 }, stop).length, name); }
  const walker = personRect({ x: 0, z: 4 }), met = slideMove({ x: -1, z: 4 }, 2, 0, [walker]); assert.ok(met.x < -.3, 'a passer-by is solid');
  const inside = slideMove({ x: 0, z: 4 }, 1, 0, [walker]); assert.ok(inside.x > .9, 'but never holds anyone');
});
