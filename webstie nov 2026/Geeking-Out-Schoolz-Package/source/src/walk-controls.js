const intents = {
  w: 'forward', keyw: 'forward', arrowup: 'forward',
  s: 'backward', keys: 'backward', arrowdown: 'backward',
  // A and D go left and right in the picture, as in any game seen from behind. The arrows turn the camera.
  a: 'sideLeft', keya: 'sideLeft', d: 'sideRight', keyd: 'sideRight',
  arrowleft: 'left', arrowright: 'right',
};

export const walkingIntentForKey = key => intents[String(key).toLowerCase()] || null;

/** Scene keys belong only to its canvas or an unclaimed page body. */
export function canClaimSceneKeys({ visible, released, focus, modified = false }) {
  return visible && !released && !modified && (focus === 'canvas' || focus === 'body');
}

const clampAxis = value => Math.max(-1, Math.min(1, value)) || 0;

/** Keys, the touch buttons and the phone joystick add up; each axis stays within -1..1. */
export function readWalkAxes(keys, touches = new Set(), stick = null) {
  const has = intent => keys.has(intent) || touches.has(intent);
  return {
    forward: clampAxis(Number(has('forward')) - Number(has('backward')) + (stick?.forward || 0)),
    turn: clampAxis(Number(has('left')) - Number(has('right'))),
    side: clampAxis(Number(has('sideRight')) - Number(has('sideLeft')) + (stick?.side || 0)),
  };
}

/**
 * The phone joystick: the knob's offset from the centre (screen pixels, y down) becomes
 * analog axes. The robot goes where the knob points, as seen in the picture, and the further
 * the push the faster. A small dead zone stops a resting thumb from drifting, and a push that
 * is nearly straight up goes straight.
 */
export function joystickAxes(dx, dy, reach, deadzone = .15) {
  const distance = Math.hypot(dx, dy);
  if (!(reach > 0) || distance <= deadzone * reach) return { forward: 0, side: 0 };
  const strength = Math.min(1, (distance / reach - deadzone) / (1 - deadzone)), side = dx / distance;
  return { forward: clampAxis(-dy / distance * strength), side: clampAxis(Math.sign(side) * Math.max(0, Math.abs(side) - .12) / .88 * strength) };
}

/** Brisk rather than lifelike (a real stroll is ~1.4 m/s): visitors are here to reach the stations. */
export const WALK_SPEED = 2.75;
/** Holding Shift: two blocks is a long way at a walk. */
export const RUN_SPEED = 5.2;
export const TURN_SPEED = 1.7;
/** How fast the camera comes round behind someone walking sideways. Walking toward it, it stays put. */
export const FOLLOW_SPEED = 1.25;

/** `yaw` is the camera's, and the step is taken in its frame. No stored velocity: releasing a key produces an exactly zero movement step. */
export function walkStep(axes, yaw, dt, speed = WALK_SPEED, follow = 0) {
  const seconds = Math.max(0, Math.min(.1, dt)), side = axes.side || 0;
  const nextYaw = yaw + (axes.turn * TURN_SPEED - side * follow) * seconds;
  if (!axes.forward && !side) return { yaw: nextYaw, dx: 0, dz: 0 };
  const reach = speed * seconds / Math.max(1, Math.hypot(axes.forward, side)); // a diagonal is no faster than straight ahead
  return {
    yaw: nextYaw,
    dx: (-Math.sin(nextYaw) * axes.forward + Math.cos(nextYaw) * side) * reach,
    dz: (-Math.cos(nextYaw) * axes.forward - Math.sin(nextYaw) * side) * reach,
  };
}

/** Mouse travel to a turn of the head. Up and down stop short of straight up and straight down. */
export const LOOK_SPEED = .0021, LOOK_DOWN = -1.32, LOOK_UP = 1.05;
export function mouseLook(yaw, pitch, movementX, movementY) {
  const limit = value => Math.max(-160, Math.min(160, value || 0)); // some browsers report one huge jump when the pointer is caught
  return { yaw: yaw - limit(movementX) * LOOK_SPEED, pitch: Math.max(LOOK_DOWN, Math.min(LOOK_UP, pitch - limit(movementY) * LOOK_SPEED)) };
}
