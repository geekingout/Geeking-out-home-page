import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, BoxGeometry } from 'three';
import { createHide } from '../src/city/hide.js';

const thing = (x, y, z, size = 1) => { const mesh = new Mesh(new BoxGeometry(size, size, size)); mesh.position.set(x, y, z); return mesh; };
const door = { x: 0, y: 1.7, z: 8 }, avenue = { x: 39, y: 1.7, z: 30 }, sky = { x: 0, y: 60, z: 8 };

test('what stands behind a row of houses is skipped from our door, and drawn from the avenue and from the air', () => {
  const hide = createHide(), hydrant = thing(0, .5, 80), tower = thing(0, 90, 90, 12), across = thing(4, 1, 21); hide.add([hydrant, tower, across]);
  hide.look(door); assert.deepEqual([hydrant, tower, across].map(o => o.visible), [false, true, true]); assert.equal(hide.hidden, 1);
  hide.look(avenue); assert.ok(across.visible && tower.visible); hide.look(sky); assert.ok(hydrant.visible); hide.look(door); assert.ok(!hydrant.visible);
});

test('things that arrive late are hidden too, and a room looking out does not disturb the picture', () => {
  const hide = createHide(), one = thing(0, .5, 80); hide.look(door); hide.add([one]); hide.look(door); assert.ok(!one.visible);
  hide.lookFrom({ x: 0, y: 2.6, z: 72 }); assert.ok(one.visible, 'seen from the room'); hide.look(door); assert.ok(!one.visible, 'and hidden again for the camera');
});

test('one drawing can be asked for, group and all, and lasts one frame', () => {
  const hide = createHide(), group = new Group(), part = thing(0, 0, 0); group.position.set(0, .5, 80); group.add(part); group.updateMatrixWorld(true); hide.add([group]); hide.look(door); assert.ok(!group.visible);
  hide.show(part); assert.ok(group.visible); hide.look(door); assert.ok(!group.visible);
});
