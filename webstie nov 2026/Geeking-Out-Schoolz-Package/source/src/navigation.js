export const PLAYER_RADIUS = 0.26;
export const bounds = { minX: -19, maxX: 19, minZ: -19.1, maxZ: 21.8 };

// Shared with the physical cabinets so walking collisions match their footprint.
export const ARCADE_NOOK = {
  cabinetXs: [-5.45, -4.5], z: -15.15, width: .84, depth: .90,
  standingX: -4.75, standingZ: -13.65,
};

// Axis-aligned walking obstacles share dimensions with the visible architecture.
export const obstacles = [
  { minX: -7.35, maxX: -6.85, minZ: -20.4, maxZ: 0.25 },
  { minX: 6.85, maxX: 7.35, minZ: -20.4, maxZ: 0.25 },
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
  { minX: -19.5, maxX: -7.4, minZ: -21, maxZ: 0 },
  { minX: 7.4, maxX: 19.5, minZ: -21, maxZ: 0 },
  { minX: -10.8, maxX: -9.2, minZ: 5.8, maxZ: 7.4 },
  { minX: 10.2, maxX: 11.8, minZ: 5.8, maxZ: 7.4 },
  ...ARCADE_NOOK.cabinetXs.map((x,index)=>({
    id: `arcade-cabinet-${index+1}`,
    minX: x-ARCADE_NOOK.width/2, maxX: x+ARCADE_NOOK.width/2,
    minZ: ARCADE_NOOK.z-ARCADE_NOOK.depth/2, maxZ: ARCADE_NOOK.z+ARCADE_NOOK.depth/2,
  })),
];

export function canStand(x, z, radius = PLAYER_RADIUS) {
  if (x < bounds.minX + radius || x > bounds.maxX - radius || z < bounds.minZ + radius || z > bounds.maxZ - radius) return false;
  return !obstacles.some(o => x > o.minX - radius && x < o.maxX + radius && z > o.minZ - radius && z < o.maxZ + radius);
}

export function slideMove(position, dx, dz) {
  const distance = Math.hypot(dx, dz);
  const subdivisions = Math.max(1, Math.ceil(distance / .12));
  let { x, z } = position;
  for (let i = 0; i < subdivisions; i++) {
    if (canStand(x + dx / subdivisions, z)) x += dx / subdivisions;
    if (canStand(x, z + dz / subdivisions)) z += dz / subdivisions;
  }
  return { x, z };
}

// A small navigation grid keeps click-to-walk paths out of counters and windows.
const CELL = .45;
const ORIGIN_X = -19;
const ORIGIN_Z = -20;
const key = (x, z) => `${x},${z}`;
const point = (x, z) => ({ x: ORIGIN_X + x * CELL, z: ORIGIN_Z + z * CELL });
const cell = p => ({ x: Math.round((p.x - ORIGIN_X) / CELL), z: Math.round((p.z - ORIGIN_Z) / CELL) });
const walkable = (x, z) => { const p = point(x, z); return canStand(p.x, p.z, .34); };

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
  const open = [{ ...first, g: 0, f: 0 }];
  const parents = new Map();
  const scores = new Map([[key(first.x, first.z), 0]]);
  const closed = new Set();
  const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let explored = 0;
  while (open.length && explored++ < 12000) {
    open.sort((a,b) => a.f - b.f);
    const current = open.shift();
    const ck = key(current.x, current.z);
    if (closed.has(ck)) continue;
    if (current.x === last.x && current.z === last.z) {
      const path = [];
      let cursor = ck;
      while (cursor !== key(first.x, first.z)) {
        const [x,z] = cursor.split(',').map(Number);
        path.unshift(point(x,z));
        cursor = parents.get(cursor);
        if (!cursor) return [];
      }
      path.push({ x: goal.x, z: goal.z });
      return smoothPath(start, path);
    }
    closed.add(ck);
    for (const [dx,dz] of directions) {
      const x = current.x + dx, z = current.z + dz, nk = key(x,z);
      if (closed.has(nk) || !walkable(x,z)) continue;
      if (dx && dz && (!walkable(current.x + dx,current.z) || !walkable(current.x,current.z + dz))) continue;
      const g = current.g + Math.hypot(dx,dz);
      if (g >= (scores.get(nk) ?? Infinity)) continue;
      parents.set(nk,ck); scores.set(nk,g);
      open.push({ x,z,g,f:g + Math.hypot(last.x-x,last.z-z) });
    }
  }
  return [];
}

export const destinations = {
  outside: { x: 2.8, z: 10.5, lookX: 0, lookZ: -4 },
  entrance: { x: .2, z: -1.2, lookX: -2.1, lookZ: -1.4 },
  counter: { x: .15, z: -10.7, lookX: 0, lookZ: -14 },
  automation: { x: -2.85, z: -5.8, lookX: -5.4, lookZ: -7.0 },
  studio: { x: -1.85, z: -17, lookX: -4.8, lookZ: -18.2 },
  arcade: { x: ARCADE_NOOK.standingX, z: ARCADE_NOOK.standingZ, lookX: -4.975, lookZ: ARCADE_NOOK.z },
};
