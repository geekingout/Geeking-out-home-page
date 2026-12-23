import { ROUNDS } from './advice.js';
import { GO_CAFE, OPEN, PARK, SCHOOLZ, STAFFY, cityObstacles } from './city/plan.js';

export const PLAYER_RADIUS = 0.26;
export const bounds = OPEN;

// Shared with the physical cabinets so walking collisions match their footprint.
export const ARCADE_NOOK = {
  cabinetXs: [-5.45, -4.5], z: -15.15, width: .84, depth: .90,
  standingX: -4.75, standingZ: -13.65,
};

// The Schoolz shop's furniture (city/schoolz.js draws it from these).
export const SCHOOLZ_PLAN = {
  counter: { x: 12.3, z: -11.9, width: 3.6, depth: .95 },
  tables: [{ x: 9.75, z: -3.5 }, { x: 14.85, z: -3.5 }],
  sunny: { x: 14.6, z: -8.4 },
  reading: { x: 9.2, z: -8.3 },
};
// The Staffy shop's furniture (staffy.js draws it from these).
export const STAFFY_PLAN = {
  counter: { x: -12.425, z: -11.9, width: 3.6, depth: .95 },
  tables: [{ x: -14.975, z: -3.5 }, { x: -9.875, z: -3.5 }],
  booth: { x: -15.2, z: -9.7 },
  guitar: { x: -15.57, z: -.95 }, drums: { x: -9.28, z: -.95 }, // on low stages behind the round windows
};
// The cafe's furniture (cafe.js draws it from these). A chair stands .72 m to each side of every table.
export const CAFE_PLAN = {
  counter: { x: -21.65, z: -7.6, width: 7.5, depth: .85 }, end: { x: -25.15, z: -9.1, width: .5, depth: 2.2 }, bar: { x: -21.4, z: -9.9, width: 6.9, depth: .56 },
  tables: [{ x: -28.2, z: -1.6 }, { x: -25.2, z: -1.6 }, { x: -28.2, z: -4.5 }, { x: -25.2, z: -4.5 }],
  sofa: { x: -29.1, z: -8.5, width: 2.3, depth: .86 }, low: { x: -27.7, z: -8.5 }, shelf: { x: -18.07, z: -3.7, w: 3.8, d: .3 },
};
const around = ({ x, z }, w, d, top) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, ...(top === undefined ? {} : { top }) });

const D = STAFFY_PLAN.counter, B = SCHOOLZ_PLAN.counter, [CORNER, WINDOW, BACK, MIDDLE] = CAFE_PLAN.tables;
/** Everyone's day: the places they walk between, and what they do there. The first is where they are when the visitor arrives. */
export const ROUTINES = {
  greeter: [{ x: -.75, z: -.85, face: .12, stay: [14, 22] }, { x: 1.5, z: 1.7, face: 0, stay: [5, 9] }, { x: -2.7, z: 1.9, look: { x: -4.3, z: 0 }, stay: [4, 8] }, { x: .9, z: -3.4, face: .1, stay: [5, 9] }],
  olivia: [{ x: -.2, z: -14.18, face: 0, stay: [9, 16] }, { x: 1.55, z: -14.18, face: 0, stay: [4, 8] }, { x: -1.7, z: -14.18, face: 0, stay: [4, 8] }],
  producer: [{ x: 4.8, z: -14.2, face: Math.PI / 2, doing: 'call', stay: [5, 10] }, { x: 3.3, z: -8.1, face: -1.2, doing: 'call', stay: [4, 9] }, { x: 1.9, z: -11.6, face: .5, doing: 'call', stay: [4, 9] }, { x: 5.4, z: -12.6, face: -1.9, doing: 'call', stay: [4, 8] }],
  planner: [{ x: 4.75, z: -18.9, look: { x: 3.7, z: -19.75 }, doing: 'talk', stay: [8, 14] }, { x: -2.6, z: -17.05, look: { x: -5, z: -17.6 }, doing: 'talk', stay: [6, 11] }, { x: 4.1, z: -17.1, look: { x: 2, z: -17.4 }, doing: 'talk', stay: [5, 10] }, { x: 3.9, z: -18.95, look: { x: 3.6, z: -19.75 }, doing: 'talk', stay: [6, 10] }],
  coderA: [{ x: -5, z: -17.2, face: Math.PI, doing: 'sit', stay: [22, 40], beside: { x: -4.6, z: -16.7 } }, { x: -2.9, z: -18.9, face: 1.2, stay: [4, 8] }, { x: -3.2, z: -14.9, look: { x: -5, z: -15.1 }, stay: [5, 9] }],
  coderB: [{ x: 2, z: -17.2, face: Math.PI, doing: 'sit', stay: [16, 34], beside: { x: 1.5, z: -16.7 } }, { x: 5.6, z: -18.7, look: { x: 4.4, z: -19.75 }, doing: 'talk', stay: [5, 9] }, { x: .1, z: -17, face: -1.3, stay: [3, 6] }],
  schoolz: [{ x: B.x + .72, z: B.z - .95, face: 0, doing: 'host', stay: [7, 13] }, { x: 12.3, z: -9.5, face: 0, doing: 'host', stay: [6, 11] }, { x: 9.75, z: -4.75, look: { x: 9.75, z: -3.5 }, doing: 'host', stay: [5, 9] }, { x: 14.85, z: -4.75, look: { x: 14.85, z: -3.5 }, doing: 'host', stay: [5, 9] }],
  staffy: [{ x: D.x - .62, z: D.z - .95, face: 0, doing: 'host', stay: [7, 13] }, { x: -12.4, z: -9.5, face: 0, doing: 'host', stay: [6, 11] }, { x: -14.975, z: -4.75, look: { x: -14.975, z: -3.5 }, doing: 'host', stay: [5, 9] }, { x: -9.875, z: -4.75, look: { x: -9.875, z: -3.5 }, doing: 'host', stay: [5, 9] }],
  caller: [{ x: 6.75, z: 1.05, face: .35, doing: 'call', stay: [3, 7] }, { x: 3.9, z: 1.7, face: -.6, doing: 'call', stay: [3, 7] }, { x: 9.3, z: 1.5, face: .4, doing: 'call', stay: [3, 7] }, { x: 7.4, z: 4.2, face: 0, doing: 'call', stay: [3, 6] }],
  // Joe has the machine at one end, the till in the middle and the slow coffee behind him.
  barista: [{ x: -21.5, z: -8.72, face: 0, stay: [8, 14] }, { x: -23.35, z: -8.66, face: 0, stay: [7, 12] }, { x: -23.8, z: -8.95, face: Math.PI, stay: [5, 8] }, { x: -20.4, z: -8.95, face: Math.PI, stay: [4, 7] }, { x: -19.3, z: -8.66, face: 0, stay: [4, 8] }],
  // One sits by the window, fetches a coffee and stretches their legs outside; the other works at the back.
  regular: [{ x: WINDOW.x + .72, z: WINDOW.z, face: -Math.PI / 2, doing: 'sit', stay: [18, 34], beside: { x: WINDOW.x + 1.36, z: WINDOW.z - .1 } }, { x: -21.75, z: -6.25, look: { x: -21.5, z: -8.7 }, stay: [7, 12] }, { x: -19.1, z: -3.6, look: { x: -18, z: -3.6 }, stay: [4, 7] }, { x: -30.6, z: 1, face: .3, doing: 'host', stay: [12, 20] }],
  guest: [{ x: BACK.x + .72, z: BACK.z, face: -Math.PI / 2, doing: 'sit', stay: [26, 44], beside: { x: BACK.x + 1.44, z: BACK.z - .1 } }, { x: -20.45, z: -6.3, look: { x: -20.4, z: -8.7 }, stay: [6, 10] }, { x: -26.4, z: -6.9, look: { x: -27.5, z: -10 }, stay: [5, 9] }, { x: -23.2, z: .95, look: { x: -21, z: 1.6 }, doing: 'host', stay: [12, 20] }],
  // Out shopping: a look in each window, then in through each door.
  shopper: [{ x: -9.4, z: 2.4, look: { x: -11, z: 0 }, stay: [3, 6] }, { x: -13.4, z: -4.9, look: { x: -14.9, z: -3.5 }, stay: [6, 10] }, { x: -23.1, z: -6.2, look: { x: -23.3, z: -8.7 }, stay: [7, 11] }, { x: -4.4, z: 1.2, look: { x: -4.4, z: 0 }, stay: [4, 7] }, { x: -3.4, z: -6.1, look: { x: -5.4, z: -6.1 }, stay: [6, 10] }, { x: 14.9, z: 1.2, look: { x: 14.9, z: 0 }, stay: [4, 7] }, { x: 11.5, z: -5.2, look: { x: 9.7, z: -3.6 }, stay: [6, 10] }, { x: 19.2, z: 3.4, face: .8, stay: [3, 6] }],
  // The people outside the cafe, who have advice for whoever asks (advice.js).
  ...ROUNDS,
};
/** There and back along a line, with a half circle at each end; two centers in one place make it a circle. */
const loop = (x0, x1, z, radius) => distance => {
  const straight = x1 - x0, arc = Math.PI * radius, total = straight * 2 + arc * 2; let d = ((distance % total) + total) % total;
  if (d < straight) return { x: x0 + d, z, heading: Math.PI / 2 }; d -= straight;
  if (d < arc) { const a = -Math.PI / 2 + d / radius; return { x: x1 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) }; } d -= arc;
  if (d < straight) return { x: x1 - d, z: z + radius * 2, heading: -Math.PI / 2 }; d -= straight;
  const a = Math.PI / 2 + d / radius; return { x: x0 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) };
};
/** The ways of the passers-by, clear of whatever stands on the sidewalk. */
export const STROLLS = { north: loop(-14.4, 27, 3.62, .33), south: loop(-27, 20, 20.55, .4), northEast: loop(51, 97, 3.5, .38), north85: loop(-27, 27, 62.9, .45), south85: loop(-26, 26, 80.3, .4), fountain: loop(PARK.cx, PARK.cx, PARK.cz - 5.4, 5.4) };
/** Where people and robots start the day. They all move, so they are kept clear of by `personRect`, not by the map. */
export const STANDING = {
  greeter: { x: -.75, z: -.85 }, producer: { x: 4.8, z: -14.2 }, planner: { x: 4.75, z: -18.9 }, coderA: { x: -5, z: -17.2 }, coderB: { x: 2, z: -17.2 }, caller: { x: 6.75, z: 1.05 },
};
export const personRect = ({ x, z }, size = .3) => around({ x, z }, size, size);

// Axis-aligned walking obstacles share dimensions with the visible architecture. `top` is for the camera, which
// sees over a counter, in through the shop window and through the studio's glass (0); without one, an obstacle is a wall.
export const obstacles = [
  { minX: STAFFY.x1, maxX: -6.85, minZ: -20.4, maxZ: 0.25 },
  { minX: 6.85, maxX: SCHOOLZ.x0, minZ: -20.4, maxZ: 0.25 },
  { minX: -7.35, maxX: 7.35, minZ: -20.4, maxZ: -19.65 },
  { minX: -7.35, maxX: -1.65, minZ: -0.22, maxZ: 0.22, top: .5 },
  { minX: 1.65, maxX: 7.35, minZ: -0.22, maxZ: 0.22, top: .5 },
  { minX: -2.65, maxX: 2.65, minZ: -13.9, maxZ: -12.55, top: 1.2 },
  { minX: -6.7, maxX: -4.15, minZ: -7.5, maxZ: -4.55, top: 1.4 },
  { minX: -6.7, maxX: -4.15, minZ: -11.4, maxZ: -8.6, top: 1.4 },
  { minX: 4.15, maxX: 6.7, minZ: -7.5, maxZ: -4.55, top: 1.4 },
  { minX: 4.15, maxX: 6.7, minZ: -11.4, maxZ: -8.6, top: 1.4 },
  { minX: -4.6, maxX: -2.2, minZ: -3.75, maxZ: -2.3, top: 1.4 },
  { minX: 2.2, maxX: 4.6, minZ: -3.75, maxZ: -2.3, top: 1.4 },
  { minX: -7, maxX: -2.65, minZ: -16.15, maxZ: -15.85, top: 0 },
  { minX: -1.15, maxX: 7, minZ: -16.15, maxZ: -15.85, top: 0 },
  { minX: -6.3, maxX: -3.7, minZ: -18.8, maxZ: -17.6, top: 1.4 },
  { minX: .7, maxX: 3.3, minZ: -18.8, maxZ: -17.6, top: 1.4 },
  ...ARCADE_NOOK.cabinetXs.map((x, index) => ({
    id: `arcade-cabinet-${index + 1}`,
    minX: x - ARCADE_NOOK.width / 2, maxX: x + ARCADE_NOOK.width / 2,
    minZ: ARCADE_NOOK.z - ARCADE_NOOK.depth / 2, maxZ: ARCADE_NOOK.z + ARCADE_NOOK.depth / 2,
  })),
  // The two stools in the studio, whether or not anyone is sitting on them.
  ...['coderA', 'coderB'].map(who => ({ ...around(STANDING[who], .16, .16), top: 0 })),
  // The Schoolz shop: its east wall, its front either side of the door, its furniture.
  { minX: SCHOOLZ.x1, maxX: 17.6, minZ: SCHOOLZ.back, maxZ: .25 },
  { minX: SCHOOLZ.x0, maxX: SCHOOLZ.doorX0, minZ: -.22, maxZ: .22 },
  { minX: SCHOOLZ.doorX1, maxX: SCHOOLZ.x1, minZ: -.22, maxZ: .22 },
  around(SCHOOLZ_PLAN.counter, SCHOOLZ_PLAN.counter.width, SCHOOLZ_PLAN.counter.depth, 1.2),
  ...SCHOOLZ_PLAN.tables.map(table => around(table, 2, 1.1, 1.4)),
  around(SCHOOLZ_PLAN.sunny, .9, .8),
  around(SCHOOLZ_PLAN.reading, 1.9, 1.5),
  // The Staffy shop: its front either side of the door, its furniture and its stages.
  { minX: STAFFY.x0, maxX: STAFFY.doorX0, minZ: -.22, maxZ: .22 },
  { minX: STAFFY.doorX1, maxX: STAFFY.x1, minZ: -.22, maxZ: .22 },
  around(STAFFY_PLAN.counter, STAFFY_PLAN.counter.width, STAFFY_PLAN.counter.depth, 1.2),
  ...STAFFY_PLAN.tables.map(table => around(table, 2, 1.1, 1.4)),
  ...[STAFFY_PLAN.guitar, STAFFY_PLAN.drums].map(stage => around(stage, 2, 1.1)),
  around(STAFFY_PLAN.booth, 1.1, 1.3),
  // The cafe: windows either side of its door and along the avenue, the counter with its end, tables and chairs, sofa and shelf.
  { minX: -30, maxX: -29.35, minZ: -.65, maxZ: .06 }, { minX: -29.35, maxX: -22.5, minZ: -.42, maxZ: .06, top: .6 }, { minX: -22.5, maxX: GO_CAFE.doorX0 + .1, minZ: -.42, maxZ: .06 },
  { minX: GO_CAFE.doorX1 - .1, maxX: -19.7, minZ: -.42, maxZ: .06 }, { minX: -19.7, maxX: -18.1, minZ: -.42, maxZ: .06, top: .6 }, { minX: -18.1, maxX: -17.6, minZ: -.42, maxZ: .06 }, { minX: GO_CAFE.x1, maxX: STAFFY.x0, minZ: GO_CAFE.back, maxZ: .06 },
  { minX: -30, maxX: GO_CAFE.x0, minZ: -7, maxZ: -.65, top: .6 }, { minX: -30, maxX: GO_CAFE.x0, minZ: GO_CAFE.back, maxZ: -7 },
  ...[CAFE_PLAN.counter, CAFE_PLAN.end, CAFE_PLAN.bar].map(piece => around(piece, piece.width, piece.depth, 1.2)), around(CAFE_PLAN.sofa, CAFE_PLAN.sofa.depth, CAFE_PLAN.sofa.width, .9), around(CAFE_PLAN.low, .84, .84, .5), around(CAFE_PLAN.shelf, CAFE_PLAN.shelf.d, CAFE_PLAN.shelf.w),
  ...CAFE_PLAN.tables.flatMap(({ x, z }) => [around({ x, z }, .66, .66, .8), around({ x: x - .72, z }, .4, .4, .85), around({ x: x + .72, z }, .4, .4, .85)]), { minX: -18.75, maxX: -17.9, minZ: -1.3, maxZ: -.4, top: 1.2 }, { minX: -29.62, maxX: -28.9, minZ: -7.05, maxZ: -6.45, top: 1 },
  ...cityObstacles,
];

// The city holds a few hundred obstacles; an 8 m grid keeps a step's check to the few nearby.
const BIN = 8, bins = new Map();
for (const o of obstacles) {
  for (let i = Math.floor((o.minX - 1) / BIN); i <= Math.floor((o.maxX + 1) / BIN); i++)
    for (let j = Math.floor((o.minZ - 1) / BIN); j <= Math.floor((o.maxZ + 1) / BIN); j++) {
      const id = i * 1000 + j; if (!bins.has(id)) bins.set(id, []); bins.get(id).push(o);
    }
}
const NONE = [];

export function canStand(x, z, radius = PLAYER_RADIUS) {
  if (x < bounds.minX + radius || x > bounds.maxX - radius || z < bounds.minZ + radius || z > bounds.maxZ - radius) return false;
  const nearby = bins.get(Math.floor(x / BIN) * 1000 + Math.floor(z / BIN)) || NONE;
  return !nearby.some(o => x > o.minX - radius && x < o.maxX + radius && z > o.minZ - radius && z < o.maxZ + radius);
}

/** Would a camera at this height be inside a wall, or behind something taller than it? */
export function hidesCamera(x, z, y, radius = .16) {
  const nearby = bins.get(Math.floor(x / BIN) * 1000 + Math.floor(z / BIN)) || NONE;
  return nearby.some(o => !(y > (o.top ?? Infinity) + .12) && x > o.minX - radius && x < o.maxX + radius && z > o.minZ - radius && z < o.maxZ + radius);
}

/** Where the visitor is: inside one of the shops, the studio at the back, or out on the street. */
export function zoneAt(x, z) {
  if (z < .8 && z > -20.4 && x > -7.1 && x < 7.1) return z < -15.5 ? 'studio' : 'store';
  if (z < .5 && z > SCHOOLZ.back && x > SCHOOLZ.x0 && x < SCHOOLZ.x1) return 'schoolz';
  if (z < .5 && z > STAFFY.back && x > STAFFY.x0 && x < STAFFY.x1) return 'staffy';
  if (z < .3 && z > GO_CAFE.back && x > GO_CAFE.x0 && x < GO_CAFE.x1) return 'cafe';
  return 'sidewalk';
}

/** `traffic`: rectangles that move. A step can't enter one, but can always leave one that rolled up. */
export function slideMove(position, dx, dz, traffic = NONE) {
  const inside = (o, x, z) => x > o.minX - PLAYER_RADIUS && x < o.maxX + PLAYER_RADIUS && z > o.minZ - PLAYER_RADIUS && z < o.maxZ + PLAYER_RADIUS;
  const cars = traffic.filter(o => Math.abs((o.minX + o.maxX) / 2 - position.x) < 8 && Math.abs((o.minZ + o.maxZ) / 2 - position.z) < 8 && !inside(o, position.x, position.z));
  const open = (x, z) => canStand(x, z) && !cars.some(o => inside(o, x, z));
  const distance = Math.hypot(dx, dz);
  const subdivisions = Math.max(1, Math.ceil(distance / .12));
  let { x, z } = position;
  for (let i = 0; i < subdivisions; i++) {
    if (open(x + dx / subdivisions, z)) x += dx / subdivisions;
    if (open(x, z + dz / subdivisions)) z += dz / subdivisions;
  }
  return { x, z };
}

// A small navigation grid keeps click-to-walk paths out of counters and windows.
const CELL = .45;
const ORIGIN_X = bounds.minX;
const ORIGIN_Z = bounds.minZ;
const COLUMNS = Math.ceil((bounds.maxX - bounds.minX) / CELL) + 1;
const ROWS = Math.ceil((bounds.maxZ - bounds.minZ) / CELL) + 1;
const point = (x, z) => ({ x: ORIGIN_X + x * CELL, z: ORIGIN_Z + z * CELL });
const cell = p => ({ x: Math.round((p.x - ORIGIN_X) / CELL), z: Math.round((p.z - ORIGIN_Z) / CELL) });
const standing = new Int8Array(COLUMNS * ROWS); // 0 not looked at yet, 1 open, -1 blocked
const walkable = (x, z) => {
  if (x < 0 || z < 0 || x >= COLUMNS || z >= ROWS) return false;
  const id = z * COLUMNS + x;
  if (!standing[id]) { const p = point(x, z); standing[id] = canStand(p.x, p.z, .34) ? 1 : -1; }
  return standing[id] === 1;
};

// The grid route zigzags in 45° steps every 45 cm, and a walker following it
// slows and swings at each corner, which reads as stutter. String-pulling keeps
// only the corners that matter: from each kept point, jump to the farthest later
// waypoint reachable in a straight line at walking clearance (checked every 5 cm).
function clearLine(a, b, avoid = NONE, radius = .3) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .05));
  for (let i = 1; i <= steps; i++) { const x = a.x + (b.x - a.x) * i / steps, z = a.z + (b.z - a.z) * i / steps; if (!canStand(x, z, radius) || taken(avoid, x, z)) return false; }
  return true;
}
/** Is this spot in someone's way? `avoid` holds the rectangles of people standing about. */
const taken = (avoid, x, z, room = PLAYER_RADIUS + .04) => avoid.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room);
export function smoothPath(start, path, avoid = NONE) {
  const out = [];
  let from = start, i = 0;
  while (i < path.length) {
    let j = path.length - 1;
    while (j > i && !clearLine(from, path[j], avoid)) j--;
    out.push(path[j]); from = path[j]; i = j + 1;
  }
  return out;
}

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** `avoid`: people to walk round, besides everything on the map. */
export function findPath(start, goal, avoid = NONE) {
  if (!canStand(goal.x, goal.z, .34)) return [];
  if (avoid.length) avoid = avoid.filter(o => !taken([o], start.x, start.z) && !taken([o], goal.x, goal.z));
  const first = cell(start), free = (x, z) => { if (!walkable(x, z)) return false; if (!avoid.length) return true; const p = point(x, z); return !taken(avoid, p.x, p.z); };
  let last = cell(goal);
  if (!free(last.x, last.z)) {
    const candidates = [];
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (free(last.x + x, last.z + z)) candidates.push({ x: last.x + x, z: last.z + z, distance: Math.hypot(x, z) });
    candidates.sort((a, b) => a.distance - b.distance);
    if (!candidates.length) return [];
    last = candidates[0];
  }
  // A* over the grid with a binary heap: the map is ~113,000 cells, too many for a sorted list.
  const startId = first.z * COLUMNS + first.x, goalId = last.z * COLUMNS + last.x;
  const parents = new Map(), scores = new Map([[startId, 0]]), closed = new Set(), heap = [[0, startId]];
  const push = item => { let i = heap.push(item) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
  const pop = () => {
    const top = heap[0], end = heap.pop();
    if (heap.length) { heap[0] = end; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
    return top;
  };
  while (heap.length) {
    const id = pop()[1];
    if (closed.has(id)) continue;
    if (id === goalId) {
      const path = [];
      for (let cursor = id; cursor !== startId; cursor = parents.get(cursor)) path.unshift(point(cursor % COLUMNS, Math.floor(cursor / COLUMNS)));
      path.push({ x: goal.x, z: goal.z });
      return smoothPath(start, path, avoid);
    }
    closed.add(id);
    const cx = id % COLUMNS, cz = Math.floor(id / COLUMNS), g0 = scores.get(id);
    for (const [dx, dz] of directions) {
      const x = cx + dx, z = cz + dz, next = z * COLUMNS + x;
      if (!free(x, z) || closed.has(next)) continue;
      if (dx && dz && (!free(cx + dx, cz) || !free(cx, cz + dz))) continue;
      const g = g0 + (dx && dz ? Math.SQRT2 : 1);
      if (g >= (scores.get(next) ?? Infinity)) continue;
      parents.set(next, id); scores.set(next, g);
      push([g + Math.hypot(last.x - x, last.z - z), next]);
    }
  }
  return [];
}

export const destinations = {
  outside: { x: 2.8, z: 5.6, lookX: 0, lookZ: -4 },
  entrance: { x: .2, z: -1.2, lookX: -2.1, lookZ: -1.4 },
  counter: { x: .15, z: -10.7, lookX: 0, lookZ: -14 },
  automation: { x: -2.85, z: -5.8, lookX: -5.4, lookZ: -7.0 },
  studio: { x: -1.85, z: -17, lookX: -4.8, lookZ: -18.2 },
  arcade: { x: ARCADE_NOOK.standingX, z: ARCADE_NOOK.standingZ, lookX: -4.975, lookZ: ARCADE_NOOK.z },
  schoolz: { x: 12.3, z: -5.2, lookX: 12.3, lookZ: -12 },
  schoolzDoor: { x: 12.3, z: 2.4, lookX: 12.3, lookZ: -6 },
  staffy: { x: -12.425, z: -5.2, lookX: -12.425, lookZ: -12 },
  staffyDoor: { x: -12.425, z: 2.4, lookX: -12.425, lookZ: -6 },
  cafe: { x: -22.4, z: -5.5, lookX: -22.4, lookZ: -9 },
  cafeDoor: { x: -21.1, z: 2.4, lookX: -21.1, lookZ: -6 },
  park: { x: 0, z: 86.4, lookX: 0, lookZ: 96.6 },
  yard: { x: 9.4, z: 41.9, lookX: 1.6, lookZ: 41.9 },
  corner: { x: 38, z: 12, lookX: 48, lookZ: 4 },
  secondBlock: { x: 72, z: 3, lookX: 72, lookZ: 0 },
  acrossTheStreet: { x: 1.5, z: 21.4, lookX: 0, lookZ: 0 },
};
