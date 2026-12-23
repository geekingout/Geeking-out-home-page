import * as THREE from 'three';
import { EYE_HEIGHT, createHands, createRobot } from './robot.js';
import { hidesCamera, zoneAt } from './navigation.js';
import { AVENUES, STREET, STREETS } from './city/plan.js';

/**
 * The visitor is a robot. This module owns its body and the camera, which follows a few steps behind it, on foot,
 * at the wheel or in the air, with the whole robot in the picture. The V key looks out of its eyes instead.
 * Where the robot is and which way the camera looks is decided in walk-scene.js; here that becomes a picture.
 */
const { clamp, lerp, damp } = THREE.MathUtils, TAU = Math.PI * 2, turnTo = (a, b) => THREE.MathUtils.euclideanModulo(b - a + Math.PI, TAU) - Math.PI;
const EASE = t => t * t * t * (t * (t * 6 - 15) + 10);
/** Behind a robot that is…: how far back, and how far up it the camera aims. */
const FOLLOW = { walk: [4.3, 1.24], room: [3.3, 1.3], drive: [7.2, 1.25], bike: [5.3, 1.3], fly: [5.6, 1.05] };

/** Height of the ground: the roads lie a step below the sidewalks. */
export function groundAt(x, z) {
  const onAvenue = AVENUES.some(a => x > a.x0 + a.walk && x < a.x1 - a.walk), onStreet = STREETS.some(s => z > s.northCurb && z < s.southCurb);
  return (onStreet && (x > AVENUES[0].x0 + AVENUES[0].walk)) || onAvenue ? STREET.roadY : 0;
}

export function createPlayer({ scene, camera, picture, low, reduced, solids }) {
  const robot = createRobot({ low }), hands = createHands(robot.materials, { low }), at = new THREE.Vector3();
  hands.holder.visible = false; let bare = false; scene.add(robot.group, camera); camera.add(hands.holder);
  // `way`: how the robot is getting about: walk, roof, drive or fly.
  let mode = 'chase', way = 'walk', from = null, ground = 0, bodyYaw = 0, bodyPitch = 0, kick = 0, zone = null, lit = null, wasYaw = 0, wasPitch = 0, turnX = 0, turnY = 0, height = EYE_HEIGHT, aspect = 1.6, press = 0;
  let reach = FOLLOW.walk[0], back = FOLLOW.walk[0], aim = FOLLOW.walk[1], aside = 0, sit = 0, astride = 0, fly = 0, low0 = 0, greeting = -1, speed = 0;
  const position = new THREE.Vector3(), quaternion = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), last = { x: 0, y: 0, z: 0 }, pivot = new THREE.Vector3(), ray = new THREE.Vector3(), seatAt = new THREE.Vector3(), probe = new THREE.Vector3();

  const walled = (x, y, z) => solids.hides(x, z, y) || (y < 4.4 && hidesCamera(x, z, y));
  /** Where the camera wants to be. `side` is how far it stands to the robot's right. */
  function place(dt, yaw, pitch) {
    if (mode === 'eyes') { position.set(at.x, ground + height, at.z); quaternion.setFromEuler(euler.set(pitch, yaw, 0)); return; }
    const inside = way === 'walk' && zoneAt(at.x, at.z) !== 'sidewalk', [wantBack, wantAim] = FOLLOW[way === 'roof' ? 'walk' : inside ? 'room' : way === 'drive' && astride ? 'bike' : way], jump = !dt, sin = Math.sin(yaw), cos = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    back = jump ? wantBack : damp(back, wantBack, 3, dt); aim = jump ? wantAim : damp(aim, wantAim, 3, dt); pivot.set(at.x, ground + aim - low0, at.z); ray.set(sin * cp + cos * aside / back, -sp, cos * cp - sin * aside / back);
    // Pulled in at once when something would stand between them, let out again gently.
    let clear = .5; for (let d = .5; d <= back + .001; d += .12) { probe.copy(pivot).addScaledVector(ray, d); if (walled(probe.x, probe.y, probe.z)) break; clear = d; } reach = jump || clear < reach ? clear : damp(reach, clear, 3.2, dt);
    position.copy(pivot).addScaledVector(ray, reach); position.y += (1 - reach / back) * .42; const floor = way === 'fly' || way === 'roof' ? ground - 1.2 : ground; position.y = Math.max(position.y, Math.max(floor, groundAt(position.x, position.z)) + .3); if (inside) position.y = Math.min(position.y, 2.95);
    quaternion.setFromEuler(euler.set(pitch, yaw, 0));
  }
  function change(next) { if (mode === next) return false; from = reduced() ? null : { position: camera.position.clone(), quaternion: camera.quaternion.clone(), t: 0, for: .55 }; mode = next; return true; }

  const api = {
    robot, hands, at, get mode() { return mode; }, get way() { return way; }, get facing() { return bodyYaw; }, get speed() { return speed; }, get moving() { return Boolean(from) || robot.waving || greeting >= 0 || way === 'drive' || way === 'fly' || Math.abs(back - reach) > .02; },
    /** See out of the robot's eyes, or step back out behind it. */
    outside(on = mode !== 'chase') { return change(on || way === 'drive' || way === 'fly' ? 'chase' : 'eyes'); },
    /** A new way of getting about. The camera glides from wherever it is. `bike`: at the bars, not behind a wheel. */
    travel(next, bike = false) { astride = Number(bike); if (way === next) return; way = next; if (next === 'drive' || next === 'fly') change('chase'); if (!reduced() && next !== 'roof') from ||= { position: camera.position.clone(), quaternion: camera.quaternion.clone(), t: 0, for: .7 }; },
    /** The start: the robot in front of the store, turning round for a moment to say hello. */
    greet(facing) { mode = 'chase'; way = 'walk'; from = null; bodyYaw = facing; greeting = reduced() ? -1 : 0; sit = fly = 0; last.x = at.x; last.z = at.z; },
    enter() { greeting = -1; },
    hello() { if (robot.waving) return false; robot.hello(); hands.hello(); return true; },
    press() { hands.press(); press = 1; },
    fit(width, h) { aspect = width / h; hands.fit(aspect); },
    /** For photographs: straight into the eyes, at a given height. */
    settle(eye = EYE_HEIGHT, empty = false) { bare = empty; robot.group.visible = !bare; height = eye; mode = 'eyes'; way = 'walk'; from = null; greeting = -1; ground = groundAt(at.x, at.z); },
    /** Straight to where the camera belongs, with no glide. */
    snap(yaw, pitch) { from = null; ground = way === 'fly' || way === 'roof' ? at.y : groundAt(at.x, at.z); api.update(0, { yaw, pitch }); },

    /** How far back the camera could stand from a robot at x, z before something came between them. */
    room(x, z, yaw, side = 0) { const [far, up] = FOLLOW[zoneAt(x, z) === 'sidewalk' ? 'walk' : 'room'], y = groundAt(x, z) + up; for (let d = .5; d <= far; d += .12) if (walled(x + (Math.sin(yaw) + Math.cos(yaw) * side / far) * d, y, z + (Math.cos(yaw) - Math.sin(yaw) * side / far) * d)) return d / far; return 1; },
    /**
     * `face`: which way to stand when nobody is steering. `shoulder`: how far to the side of the robot the camera
     * looks past it, so that it never stands in front of what it is looking at. `lowered`: aims below the robot, which lifts it in the picture.
     */
    update(dt, { yaw, pitch, running = false, paused = false, face = null, shoulder = 0, lowered = 0, seat = null, steer = 0, lift = 0 }) {
      const still = reduced(), dx = at.x - last.x, dz = at.z - last.z, moved = Math.hypot(dx, dz); last.x = at.x; last.z = at.z;
      if (!paused) {
        const rate = dt > 0 && moved < 1.5 ? 1 / dt : 0, vx = dx * rate, vz = dz * rate; speed = Math.hypot(vx, vz); // a jump (reset, reduced motion) is not a stride
        const goal = way === 'fly' || way === 'roof' ? at.y : groundAt(at.x, at.z); ground = way === 'fly' || !rate ? goal : damp(ground, goal, 13, dt);
        const yawRate = dt > 0 ? turnTo(wasYaw, yaw) / dt : 0; turnX = damp(turnX, clamp(yawRate / 3, -1, 1), 10, dt); turnY = damp(turnY, dt > 0 ? clamp((pitch - wasPitch) / dt / 2.4, -1, 1) : 0, 10, dt); wasYaw = yaw; wasPitch = pitch;
        aside = dt ? damp(aside, shoulder, 2.6, dt) : shoulder; low0 = dt ? damp(low0, lowered, 2.4, dt) : lowered; sit = way === 'drive' ? (still || !dt ? 1 : Math.min(1, sit + dt * 3)) : 0; fly = still || !dt ? Number(way === 'fly') : clamp(fly + (way === 'fly' ? dt : -dt) * 3.2, 0, 1);
        let lookYaw = 0, lookPitch = pitch, turn = 0, shuffle = 0, turning = yawRate;
        if (mode === 'eyes') { // the feet follow the head: at once while walking, and only past half a turn of the neck while standing
          const off = turnTo(bodyYaw, yaw), follow = moved > 1e-4 || Math.abs(off) > .75; turn = follow ? off * (1 - Math.exp(-dt * 11)) : 0;
        } else { // seen from behind, the robot turns to go where it is going
          let goalYaw = null; if (greeting >= 0) { greeting += dt; if (greeting > .9 && greeting < 1.2 && !robot.waving) robot.hello(); goalYaw = greeting > .5 && greeting < 3.9 ? yaw + Math.PI - .32 : yaw; if (greeting > 5) greeting = -1; } else if (speed > .12) goalYaw = Math.atan2(-vx, -vz); else if (face !== null) goalYaw = face;
          if (way === 'fly' && speed < 1.2 && goalYaw === null) goalYaw = yaw; if (goalYaw !== null) turn = turnTo(bodyYaw, goalYaw) * (1 - Math.exp(-dt * (greeting >= 0 ? 4.6 : way === 'fly' ? 5 : 10))); turning = dt > 0 ? turn / dt : 0;
        }
        bodyYaw += turn; shuffle = dt > 0 && moved < 1e-4 && way !== 'fly' ? clamp(turn / dt * .16, -.7, .7) : 0; const off = turnTo(bodyYaw, yaw); lookYaw = Math.abs(off) < 2 ? clamp(off, -.9, .9) : 0; if (greeting >= 0 && Math.abs(off) > 2) lookPitch = .1; if (way === 'drive') lookYaw = clamp(-steer * .5, -.4, .4); if (mode === 'chase') lookPitch = clamp(lookPitch + .1, -.3, .35);
        bodyPitch = damp(bodyPitch, lookPitch, 9, dt); const sin = Math.sin(bodyYaw), cos = Math.cos(bodyYaw);
        const phase = robot.update(dt, { along: -(vx * sin + vz * cos), across: -(vx * cos - vz * sin) + shuffle, turning, lookYaw, lookPitch: bodyPitch, still, sit, astride, steer, fly, thrust: way === 'fly' ? .55 + Math.max(0, lift) * .4 + Math.min(.3, speed * .025) : 0 });
        const quick = running ? 1 : 0; kick = damp(kick, still ? 0 : way === 'fly' ? clamp((speed - 7) / 8, 0, 1) * 1.6 : way === 'drive' ? clamp((speed - 6) / 9, 0, 1) * 1.7 : quick * robot.stride, 4, dt); press = Math.max(0, press - dt);
        // Looking out of the eyes the hands stay down, out of the way, except to wave or to press something.
        hands.update(dt, { phase: 0, stride: 0, run: 0, reaching: press > 0, turnX, turnY, visible: mode === 'eyes' && !bare && (robot.waving || press > 0) && !from, still });
        if (seat && way === 'drive') { seat.getWorldPosition(seatAt); seat.getWorldQuaternion(robot.group.quaternion); robot.group.position.copy(seatAt); bodyYaw = yaw; }
        else { const set = mode === 'eyes' ? .06 : 0; robot.group.position.set(at.x + sin * set, ground, at.z + cos * set); robot.group.rotation.set(0, bodyYaw + Math.PI, 0); }
      }
      place(dt, yaw, pitch);
      if (from) { from.t = Math.min(1, from.t + dt / from.for); const e = EASE(from.t); position.lerpVectors(from.position, position, e); quaternion.slerpQuaternions(from.quaternion, quaternion, e); if (from.t >= 1) from = null; }
      camera.position.copy(position); camera.quaternion.copy(quaternion);
      robot.setInside(mode === 'eyes' ? !from || camera.position.distanceTo(probe.set(at.x, ground + height, at.z)) < .42 : camera.position.distanceTo(probe.set(at.x, ground + 1.45, at.z)) < .6);
      // The robot is lit by the room it is standing in.
      const here = way === 'walk' ? zoneAt(at.x, at.z) : 'sidewalk', room = here === 'studio' ? 'store' : here; if (room !== zone || lit !== picture.lightIn(room).map) { zone = room; const light = picture.lightIn(room); lit = light.map; for (const material of [...Object.values(robot.materials), robot.mark?.material]) if (material) { material.envMap = light.map; material.envMapIntensity = light.intensity; } }
    },
    /** How much wider the lens opens with speed. */
    get lens() { return 1 + kick * .055; },
  };
  let mirrored = false; picture.mirroring = on => { if (on) { mirrored = robot.inside; if (mirrored) robot.setInside(false); } else if (mirrored) robot.setInside(true); };
  return api;
}
