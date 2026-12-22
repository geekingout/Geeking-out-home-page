import { OPEN, SCHOOLZ, STAFFY, cityObstacles } from './city/plan.js';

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
const around = ({ x, z }, w, d) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

/** Where people and robots stand still, so nobody walks through them. The ones who walk are kept clear of by `personRect`. */
export const STANDING = {
  greeter: { x: -.75, z: -.85 }, producer: { x: 4.8, z: -14.2 }, planner: { x: 4.75, z: -18.9 }, coderA: { x: -5, z: -17.2 }, coderB: { x: 2, z: -17.2 }, caller: { x: 6.75, z: 1.05 },
};
export const personRect = ({ x, z }, size = .3) => around({ x, z }, size, size);

// Axis-aligned walking obstacles share dimensions with the visible architecture.
export const obstacles = [
  { minX: STAFFY.x1, maxX: -6.85, minZ: -20.4, maxZ: 0.25 },
  { minX: 6.85, maxX: SCHOOLZ.x0, minZ: -20.4, maxZ: 0.25 },
  { minX: -7.35, maxX: 7.35, minZ: -20.4, maxZ: -19.65 },
  { minX: -7.35, maxX: -1.65, minZ: -0.22, maxZ: 0.22 },
  { minX: 1.65, maxX: 7.35, minZ: -0.22, maxZ: 0.22 },
  { minX: -2.65, maxX: 2.65, minZ: -13.9, maxZ: -12.55 },
  { minX: -6.7, maxX: -4.15, minZ: -7.5, maxZ: -4.55 },
  { minX: -6.7, maxX: -4.15, minZ: -11.4, maxZ: -8.6 },
  { minX: 4.15, maxX: 6.7, minZ: -7.5, maxZ: -4.55 },
  { minX: 4.15, maxX: 6.7, minZ: -11.4, maxZ: -8.6 },
  { minX: -4.6, maxX: -2.2, minZ: -3.75, maxZ: -2.3 },
  { minX: 2.2, maxX: 4.6, minZ: -3.75, maxZ: -2.3 },
  { minX: -7, maxX: -2.65, minZ: -16.15, maxZ: -15.85 },
  { minX: -1.15, maxX: 7, minZ: -16.15, maxZ: -15.85 },
  { minX: -6.3, maxX: -3.7, minZ: -18.8, maxZ: -17.6 },
  { minX: .7, maxX: 3.3, minZ: -18.8, maxZ: -17.6 },
  ...ARCADE_NOOK.cabinetXs.map((x, index) => ({
    id: `arcade-cabinet-${index + 1}`,
    minX: x - ARCADE_NOOK.width / 2, maxX: x + ARCADE_NOOK.width / 2,
    minZ: ARCADE_NOOK.z - ARCADE_NOOK.depth / 2, maxZ: ARCADE_NOOK.z + ARCADE_NOOK.depth / 2,
  })),
  // The Schoolz shop: its east wall, its front either side of the door, its furniture.
  { minX: SCHOOLZ.x1, maxX: 17.6, minZ: SCHOOLZ.back, maxZ: .25 },
  { minX: SCHOOLZ.x0, maxX: SCHOOLZ.doorX0, minZ: -.22, maxZ: .22 },
  { minX: SCHOOLZ.doorX1, maxX: SCHOOLZ.x1, minZ: -.22, maxZ: .22 },
  around(SCHOOLZ_PLAN.counter, SCHOOLZ_PLAN.counter.width, SCHOOLZ_PLAN.counter.depth),
  ...SCHOOLZ_PLAN.tables.map(table => around(table, 2, 1.1)),
  around(SCHOOLZ_PLAN.sunny, .9, .8),
  around(SCHOOLZ_PLAN.reading, 1.9, 1.5),
  // The Staffy shop: its front either side of the door, its furniture and its stages.
  { minX: STAFFY.x0, maxX: STAFFY.doorX0, minZ: -.22, maxZ: .22 },
  { minX: STAFFY.doorX1, maxX: STAFFY.x1, minZ: -.22, maxZ: .22 },
  around(STAFFY_PLAN.counter, STAFFY_PLAN.counter.width, STAFFY_PLAN.counter.depth),
  ...STAFFY_PLAN.tables.map(table => around(table, 2, 1.1)),
  ...[STAFFY_PLAN.guitar, STAFFY_PLAN.drums].map(stage => around(stage, 2, 1.1)),
  around(STAFFY_PLAN.booth, 1.1, 1.3),
  ...Object.values(STANDING).map(spot => personRect(spot)),
  ...cityObstacles,
];

// Two blocks hold a couple of hundred obstacles; an 8 m grid keeps a step's check to the few nearby.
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

/** Where the visitor is: inside one of the shops, the studio at the back, or out on the street. */
export function zoneAt(x, z) {
  if (z < .8 && z > -20.4 && x > -7.1 && x < 7.1) return z < -15.5 ? 'studio' : 'store';
  if (z < .5 && z > SCHOOLZ.back && x > SCHOOLZ.x0 && x < SCHOOLZ.x1) return 'schoolz';
  if (z < .5 && z > STAFFY.back && x > STAFFY.x0 && x < STAFFY.x1) return 'staffy';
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
function clearLine(a, b, radius = .3) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .05));
  for (let i = 1; i <= steps; i++) if (!canStand(a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps, radius)) return false;
  return true;
}
export function smoothPath(start, path) {
  const out = [];
  let from = start, i = 0;
  while (i < path.length) {
    let j = path.length - 1;
    while (j > i && !clearLine(from, path[j])) j--;
    out.push(path[j]); from = path[j]; i = j + 1;
  }
  return out;
}

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function findPath(start, goal) {
  if (!canStand(goal.x, goal.z, .34)) return [];
  const first = cell(start);
  let last = cell(goal);
  if (!walkable(last.x, last.z)) {
    const candidates = [];
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (walkable(last.x + x, last.z + z)) candidates.push({ x: last.x + x, z: last.z + z, distance: Math.hypot(x, z) });
    candidates.sort((a, b) => a.distance - b.distance);
    if (!candidates.length) return [];
    last = candidates[0];
  }
  // A* over the grid with a binary heap: the map is ~65,000 cells, too many for a sorted list.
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
      return smoothPath(start, path);
    }
    closed.add(id);
    const cx = id % COLUMNS, cz = Math.floor(id / COLUMNS), g0 = scores.get(id);
    for (const [dx, dz] of directions) {
      const x = cx + dx, z = cz + dz, next = z * COLUMNS + x;
      if (!walkable(x, z) || closed.has(next)) continue;
      if (dx && dz && (!walkable(cx + dx, cz) || !walkable(cx, cz + dz))) continue;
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
  corner: { x: 38, z: 12, lookX: 48, lookZ: 4 },
  secondBlock: { x: 72, z: 3, lookX: 72, lookZ: 0 },
  acrossTheStreet: { x: 1.5, z: 21.4, lookX: 0, lookZ: 0 },
};
