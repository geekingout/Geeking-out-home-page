import { OPEN } from './city/plan.js';

// The jetpack: up, down and anywhere over the two blocks. Walls stop it, roofs can be landed on.
// `ground(x, z)` is the street's height and `open(x, z)` says whether one can stand there; both come from walking.
export const CEILING = 46, FLY_SPEED = 8.5, FLY_FAST = 15, CLIMB = 6;
/** Below this, benches, lamp posts and parked cars count. */
export const LOW = 2.3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export const takeOff = body => Object.assign(body, { vx: body.vx || 0, vy: 4.6, vz: body.vz || 0, air: 0 });

/** One step of flight. `ways`: forward, side and lift, each -1..1, seen along `yaw`. Returns whether the feet touched down. */
export function flyStep(body, { forward = 0, side = 0, lift = 0, fast = false } = {}, yaw, dt, { solids, ground, open }) {
  dt = clamp(dt, 0, .05); body.air = (body.air || 0) + dt;
  const speed = fast ? FLY_FAST : FLY_SPEED, size = Math.max(1, Math.hypot(forward, side)), wantX = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) / size * speed, wantZ = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) / size * speed;
  const steer = ease(forward || side ? 2.6 : 1.9, dt); body.vx += (wantX - body.vx) * steer; body.vz += (wantZ - body.vz) * steer;
  // The first moment of a take-off carries itself; after that the pack holds its height until told otherwise.
  const rising = body.air < .55 && lift >= 0; if (!rising) body.vy += (lift * CLIMB - body.vy) * ease(lift ? 3.4 : 2.8, dt);
  const free = (x, z, y) => x > OPEN.minX + .6 && x < OPEN.maxX - .6 && z > OPEN.minZ + .6 && z < OPEN.maxZ - .6 && !solids.blocked(x, z, y, 1.75, .34);
  const x = body.x + body.vx * dt, z = body.z + body.vz * dt; if (free(x, body.z, body.y)) body.x = x; else body.vx *= -.15; if (free(body.x, z, body.y)) body.z = z; else body.vz *= -.15;
  const roof = solids.roofBelow(body.x, body.z, body.y), floor = roof > -Infinity ? roof : ground(body.x, body.z); let y = body.y + body.vy * dt;
  if (y > CEILING) { y = CEILING; body.vy = Math.min(0, body.vy); }
  // Coming down over a bench or a parked car: drift to the nearest place with room for two feet.
  if (roof === -Infinity && y < floor + LOW && body.vy <= 0 && !open(body.x, body.z)) {
    y = Math.max(y, Math.min(body.y, floor + LOW)); for (let r = .3; r < 4; r += .3) { let found = null; for (let a = 0; a < 16 && !found; a++) { const px = body.x + Math.cos(a / 8 * Math.PI) * r, pz = body.z + Math.sin(a / 8 * Math.PI) * r; if (open(px, pz)) found = [px - body.x, pz - body.z]; } if (found) { const d = Math.hypot(...found), k = Math.min(1, 2.6 * dt / d); body.x += found[0] * k; body.z += found[1] * k; break; } }
  }
  if (y <= floor + .02 && body.vy <= 0) { body.y = floor; body.vy = body.vx = body.vz = 0; return true; }
  body.y = Math.max(y, floor); return false;
}

/** Walking about on a roof. Returns true once the feet have left its edge. */
export function roofStep(body, dx, dz, solids) {
  const free = (x, z) => x > OPEN.minX + .5 && x < OPEN.maxX - .5 && z > OPEN.minZ + .5 && z < OPEN.maxZ - .5 && !solids.blocked(x, z, body.y, 1.7, .3);
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); for (let i = 0; i < steps; i++) { if (free(body.x + dx / steps, body.z)) body.x += dx / steps; if (free(body.x, body.z + dz / steps)) body.z += dz / steps; }
  const roof = solids.roofBelow(body.x, body.z, body.y); if (roof > -Infinity && body.y - roof < 1.2) { body.y = roof; return false; } return true;
}
