import * as THREE from 'three';
import { ROWS } from './plan.js';

/**
 * What stands wholly behind a row of buildings need not be drawn. A row is a solid block to anyone at street level: a
 * thing is hidden when the line from the camera to every corner of its box passes through one block. (The shadow a
 * block casts is convex, so the corners settle it.) Things nearby stay, because their own shadows may reach the picture.
 */
const NEAR = 58, SLACK = .9;
export function createHide() {
  // The lowest roof of a row speaks for the whole row; the ends are drawn in so that a step to the side never uncovers a gap.
  const blocks = ROWS.flatMap(({ lots, z0, z1 }) => { const runs = []; for (const lot of lots) { const run = runs.at(-1); if (run && lot.x0 - run.x1 < .6) run.x1 = lot.x1, run.floors = Math.min(run.floors, lot.floors); else runs.push({ x0: lot.x0, x1: lot.x1, floors: lot.floors }); } return runs.map(run => ({ x0: run.x0 + SLACK, x1: run.x1 - SLACK, z0: z0 + SLACK, z1: z1 - SLACK, top: 4.4 + run.floors * 3.3 })); });
  blocks.push({ x0: -30 + SLACK, x1: 17.2 - SLACK, z0: -15 + SLACK, z1: -SLACK, top: 14, inside: -21 }); // our own block, unless one is in it
  const things = [], mine = new Set(), lent = [], eye = { x: 1e9, y: 0, z: 0 }, rooms = new Map(); let view = null;
  function through(b, x, y, z) { // does the segment from the eye to here cross the block?
    let a = 0, c = 1; for (const [from, to, low, high] of [[eye.x, x, b.x0, b.x1], [eye.y, y, -9, b.top], [eye.z, z, b.z0, b.z1]]) { const d = to - from; if (Math.abs(d) < 1e-6) { if (from < low || from > high) return false; continue; } let s = (low - from) / d, t = (high - from) / d; if (s > t) [s, t] = [t, s]; if (s > a) a = s; if (t < c) c = t; if (a > c) return false; } return true;
  }
  const facing = []; // the blocks that can hide anything from here
  function hides(minX, maxX, minY, maxY, minZ, maxZ, near = NEAR) {
    const dx = Math.max(minX - eye.x, 0, eye.x - maxX), dz = Math.max(minZ - eye.z, 0, eye.z - maxZ); if (dx * dx + dz * dz < near * near) return false;
    return facing.some(b => through(b, minX, maxY, minZ) && through(b, maxX, maxY, minZ) && through(b, minX, maxY, maxZ) && through(b, maxX, maxY, maxZ) && through(b, minX, minY, minZ) && through(b, maxX, minY, minZ) && through(b, minX, minY, maxZ) && through(b, maxX, minY, maxZ));
  }
  const face = () => { const { x, y, z } = eye; facing.length = 0; for (const b of blocks) if (y < b.top && !(x > b.x0 - 1 && x < b.x1 + 1 && z > (b.inside ?? b.z0) - 1 && z < b.z1 + 1)) facing.push(b); };
  const from = (x, y, z) => { Object.assign(eye, { x, y, z }); face(); return Uint8Array.from(things, t => Number(!hides(t.minX, t.maxX, t.minY, t.maxY, t.minZ, t.maxZ))); };
  let shown = null; const apply = flags => { shown = flags; for (let i = 0; i < things.length; i++) things[i].object.visible = Boolean(flags[i]); };
  const box = new THREE.Box3();
  const measure = object => { if (object.isInstancedMesh) { object.computeBoundingBox(); box.copy(object.boundingBox).applyMatrix4(object.matrixWorld); } else box.setFromObject(object); return { minX: box.min.x, maxX: box.max.x, minY: box.min.y, maxY: box.max.y, minZ: box.min.z, maxZ: box.max.z }; };
  return {
    /** Things that never move. A group may bring its own box. */
    add(objects, bounds) { for (const object of objects) { object.updateWorldMatrix(true, false); things.push({ object, ...(bounds || measure(object)) }); mine.add(object); } },
    /** Lets one thing be drawn once, wherever it is: the first drawing of a material is the slow one. */
    show(object) { for (let o = object; o; o = o.parent) if (!o.visible && mine.has(o)) { o.visible = true; lent.push(o); } },
    /** Is a spot with this much around it out of sight? */
    spot: (x, z, size = 2.6, height = 2.2) => hides(x - size, x + size, -.2, height, z - size, z + size, 26),
    /** What can be seen from the camera. Worked out again after half a meter. */
    look({ x, y, z }) {
      for (const o of lent.splice(0)) o.visible = false; if (view?.length === things.length && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < .5) { if (view !== shown) apply(view); return; }
      apply(view = from(x, y, z));
    },
    /** What can be seen from where a room's light is captured: a few places, asked for again and again. */
    lookFrom({ x, y, z }) { const key = `${x},${y},${z}`, at = { ...eye }; let seen = rooms.get(key); if (seen?.length !== things.length) { rooms.set(key, seen = from(x, y, z)); Object.assign(eye, at); face(); } apply(seen); },
    get hidden() { return things.filter(t => !t.object.visible).length; }, get size() { return things.length; },
  };
}
