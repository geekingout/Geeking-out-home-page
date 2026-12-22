// Buildings by height, for whoever leaves the ground: the jetpack lands on roofs and slides along walls, and
// the camera stays out of the brickwork. No three.js here, so the rules can be tested under Node.
const BIN = 12;

/** How high a robot steps without noticing: a roof's edge, a curb. */
export const STEP = .5;

export function createSolids() {
  const bins = new Map(), all = [];
  const near = (x, z) => bins.get(Math.floor(x / BIN) * 1000 + Math.floor(z / BIN)) || [];
  const over = (o, x, z, r) => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r;
  return {
    all,
    /** `top` is where one would stand. `eaves` is where the wall begins for a camera: the shops are open below it. */
    add({ minX, maxX, minZ, maxZ, top, bottom = 0, eaves = bottom }) {
      const solid = { minX, maxX, minZ, maxZ, top, bottom, eaves }; all.push(solid);
      for (let i = Math.floor((minX - 1) / BIN); i <= Math.floor((maxX + 1) / BIN); i++) for (let j = Math.floor((minZ - 1) / BIN); j <= Math.floor((maxZ + 1) / BIN); j++) { const id = i * 1000 + j; if (!bins.has(id)) bins.set(id, []); bins.get(id).push(solid); }
    },
    /** Would something this tall, with its feet at y, be inside a building? */
    blocked(x, z, y, height = 1.7, radius = .3) { return near(x, z).some(o => o.top > y + STEP && o.bottom < y + height && over(o, x, z, radius)); },
    /** The same question for a camera, which may look into a shop. */
    hides(x, z, y, radius = .25) { return near(x, z).some(o => o.top > y - radius && o.eaves < y + radius && over(o, x, z, radius)); },
    /** The highest roof under a pair of feet at y, or -Infinity over open street. */
    roofBelow(x, z, y, radius = .12) { let best = -Infinity; for (const o of near(x, z)) if (o.top <= y + STEP && o.top > best && over(o, x, z, radius)) best = o.top; return best; },
  };
}
