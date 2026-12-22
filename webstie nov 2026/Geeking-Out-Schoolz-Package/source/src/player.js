import * as THREE from 'three';
import { EYE_HEIGHT, createHands, createRobot } from './robot.js';
import { canStand, zoneAt } from './navigation.js';
import { AVENUES, STREET } from './city/plan.js';

/**
 * The visitor is a robot. This module owns its body, the hands in front of its eyes and the
 * camera, which is always in one of three places: `meet` (the opening picture, with the robot
 * standing in it), `eyes` (looking out of it) or `chase` (just behind it, the V key). Where the
 * robot stands and which way it looks is decided in walk-scene.js; here that becomes a picture.
 */
const { clamp, lerp, damp, smoothstep } = THREE.MathUtils, TAU = Math.PI * 2, turnTo = (a, b) => THREE.MathUtils.euclideanModulo(b - a + Math.PI, TAU) - Math.PI;
const EASE = t => t * t * t * (t * (t * 6 - 15) + 10);

/** Height of the ground: the roads lie a step below the sidewalks. */
export function groundAt(x, z) {
  const onAvenue = AVENUES.some(a => x > a.x0 + a.walk && x < a.x1 - a.walk), onStreet = z > STREET.northCurb && z < STREET.southCurb;
  return (onStreet && (x > AVENUES[0].x0 + AVENUES[0].walk)) || onAvenue ? STREET.roadY : 0;
}

export function createPlayer({ scene, camera, picture, low, reduced, meet }) {
  const robot = createRobot({ low }), hands = createHands(robot.materials, { low }), at = new THREE.Vector3();
  hands.holder.visible = false; let bare = false; scene.add(robot.group, camera); camera.add(hands.holder);
  let mode = 'meet', from = null, ground = 0, bodyYaw = 0, bodyPitch = 0, bob = 0, kick = 0, zone = null, lit = null, wasYaw = 0, wasPitch = 0, turnX = 0, turnY = 0, height = EYE_HEIGHT, pointerX = 0, pointerY = 0, aspect = 1.6;
  const position = new THREE.Vector3(), quaternion = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), last = { x: 0, z: 0 };

  /** Where the camera wants to be for a mode. */
  function place(which, yaw, pitch, roll = 0) {
    if (which === 'meet') { const view = meet(); position.set(...view.camera); quaternion.setFromEuler(euler.set(view.pitch, view.yaw, 0)); return; }
    if (which === 'eyes') { position.set(at.x, ground + height + bob, at.z); quaternion.setFromEuler(euler.set(pitch, yaw, roll)); return; }
    // Behind the right shoulder, pulled in when there is a wall or a counter in the way.
    const tilt = clamp(pitch, -.7, .35), sin = Math.sin(yaw), cos = Math.cos(yaw), side = aspect < .8 ? .18 : .42; let reach = .3;
    for (let d = .3; d <= 2.5; d += .1) { if (!canStand(at.x + sin * d + cos * side * d / 2.5, at.z + cos * d - sin * side * d / 2.5, .14)) break; reach = d; }
    position.set(at.x + sin * reach * Math.cos(tilt) + cos * side * reach / 2.5, ground + 1.55 - Math.sin(tilt) * reach + .12 * reach / 2.5, at.z + cos * reach * Math.cos(tilt) - sin * side * reach / 2.5);
    position.y = Math.max(ground + .3, position.y); quaternion.setFromEuler(euler.set(pitch, yaw, 0));
  }
  function change(next) { if (mode === next) return false; from = reduced() ? null : { position: camera.position.clone(), quaternion: camera.quaternion.clone(), t: 0, for: mode === 'meet' || next === 'meet' ? 1.15 : .5 }; mode = next; return true; }

  const api = {
    robot, hands, at, get mode() { return mode; }, get moving() { return Boolean(from) || robot.waving; },
    /** Climb into the robot, step out behind it, or go back to the opening picture. */
    enter() { return mode === 'meet' && change('eyes'); },
    outside(on = mode !== 'chase') { return change(on ? 'chase' : 'eyes'); },
    greet() { change('meet'); from = null; const view = meet(); bodyYaw = view.facing; },
    hello() { if (robot.waving) return false; robot.hello(); hands.hello(); return true; },
    press() { hands.press(); },
    /** On the opening picture the robot looks at the visitor's pointer. */
    notice(x, y) { pointerX = clamp(x, -1, 1); pointerY = clamp(y, -1, 1); },
    fit(width, h) { aspect = width / h; hands.fit(aspect); },
    /** For photographs: straight into the eyes, at a given height. */
    settle(eye = EYE_HEIGHT, empty = false) { bare = empty; robot.group.visible = !bare; height = eye; mode = 'eyes'; from = null; ground = groundAt(at.x, at.z); },

    update(dt, { yaw, pitch, running = false, reaching = false, paused = false }) {
      const still = reduced(), dx = at.x - last.x, dz = at.z - last.z, moved = Math.hypot(dx, dz); last.x = at.x; last.z = at.z;
      if (!paused) {
        const rate = dt > 0 && moved < 1.5 ? 1 / dt : 0, vx = dx * rate, vz = dz * rate; // a jump (reset, reduced motion) is not a stride
        const goal = groundAt(at.x, at.z); ground = rate ? damp(ground, goal, 13, dt) : goal;
        const yawRate = dt > 0 ? turnTo(wasYaw, yaw) / dt : 0; turnX = damp(turnX, clamp(yawRate / 3, -1, 1), 10, dt); turnY = damp(turnY, dt > 0 ? clamp((pitch - wasPitch) / dt / 2.4, -1, 1) : 0, 10, dt); wasYaw = yaw; wasPitch = pitch;
        // The feet follow the head: at once while walking, and only past half a turn of the neck while standing.
        let lookYaw = 0, lookPitch = pitch, shuffle = 0;
        if (mode === 'meet') { const view = meet(); bodyYaw += turnTo(bodyYaw, view.facing) * (1 - Math.exp(-dt * 5)); lookYaw = still ? 0 : -pointerX * .5; lookPitch = still ? 0 : -pointerY * .28 + .05; }
        else { const off = turnTo(bodyYaw, yaw), follow = moved > 1e-4 || Math.abs(off) > .75 || (from && from.t < 1); const turn = follow ? off * (1 - Math.exp(-dt * (from ? 5 : 11))) : 0; bodyYaw += turn; shuffle = dt > 0 && moved < 1e-4 ? clamp(turn / dt * .16, -.7, .7) : 0; lookYaw = clamp(turnTo(bodyYaw, yaw), -.9, .9); }
        bodyPitch = damp(bodyPitch, lookPitch, 9, dt); const sin = Math.sin(bodyYaw), cos = Math.cos(bodyYaw);
        const phase = robot.update(dt, { along: -(vx * sin + vz * cos), across: -(vx * cos - vz * sin) + shuffle, turning: yawRate, lookYaw, lookPitch: bodyPitch, still });
        const quick = running ? 1 : 0, stride = robot.stride; bob = still ? 0 : Math.cos(phase * TAU * 2) * lerp(.011, .021, quick) * stride + Math.sin(performance.now() * .0017) * .0016; kick = damp(kick, still ? 0 : quick * stride, 5, dt);
        hands.update(dt, { phase, stride, run: quick, reaching, turnX, turnY, visible: mode === 'eyes' && !bare && !(from && from.t < .86), still });
        // In the eyes the robot stands a little back, so its neck is where the camera is.
        const back = mode === 'eyes' ? .06 : 0; robot.group.position.set(at.x + sin * back, ground, at.z + cos * back); robot.group.rotation.y = bodyYaw + Math.PI;
        api.roll = still ? 0 : Math.sin(phase * TAU) * .0032 * stride - turnX * .004;
      }
      place(mode, yaw, pitch, api.roll || 0);
      if (from) {
        from.t = Math.min(1, from.t + dt / from.for); const e = EASE(from.t); position.lerpVectors(from.position, position, e); if (from.for > 1) position.y += Math.sin(e * Math.PI) * .16; quaternion.slerpQuaternions(from.quaternion, quaternion, e); if (from.t >= 1) from = null;
      }
      camera.position.copy(position); camera.quaternion.copy(quaternion);
      robot.setInside(mode === 'eyes' ? !from || camera.position.distanceTo(position.set(at.x, ground + height, at.z)) < .42 : camera.position.distanceTo(position.set(at.x, ground + 1.45, at.z)) < .55);
      // The robot is lit by the room it is standing in.
      const here = zoneAt(at.x, at.z), room = here === 'studio' ? 'store' : here; if (room !== zone || lit !== picture.lightIn(room).map) { zone = room; const light = picture.lightIn(room); lit = light.map; for (const material of [...Object.values(robot.materials), robot.mark?.material]) if (material) { material.envMap = light.map; material.envMapIntensity = light.intensity; } }
      return bob;
    },
    /** How much wider the lens opens on a run. */
    get lens() { return 1 + kick * .055; },
  };
  let mirrored = false; picture.mirroring = on => { if (on) { mirrored = robot.inside; if (mirrored) robot.setInside(false); } else if (mirrored) robot.setInside(true); };
  return api;
}
