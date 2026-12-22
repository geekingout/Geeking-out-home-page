const intents = {
  w: 'forward', keyw: 'forward', arrowup: 'forward',
  s: 'backward', keys: 'backward', arrowdown: 'backward',
  a: 'left', keya: 'left', arrowleft: 'left',
  d: 'right', keyd: 'right', arrowright: 'right',
};

// With the mouse doing the looking, A and D step sideways, as in any first-person game. The arrows still turn.
const sidesteps = { a: 'sideLeft', keya: 'sideLeft', d: 'sideRight', keyd: 'sideRight' };

export function walkingIntentForKey(key, { looking = false } = {}) {
  const id = String(key).toLowerCase();
  return (looking && sidesteps[id]) || intents[id] || null;
}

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
    turn: clampAxis(Number(has('left')) - Number(has('right')) + (stick?.turn || 0)),
    side: clampAxis(Number(has('sideRight')) - Number(has('sideLeft'))),
  };
}

/**
 * The phone joystick: the knob's offset from the centre (screen pixels, y down) becomes
 * analog axes. Up walks forward, sideways turns, and the further the push the faster.
 * A small dead zone stops a resting thumb from drifting, and the turn is eased so a
 * mostly-forward push walks straight instead of swerving.
 */
export function joystickAxes(dx, dy, reach, deadzone = .15) {
  const distance = Math.hypot(dx, dy);
  if (!(reach > 0) || distance <= deadzone * reach) return { forward: 0, turn: 0 };
  const strength = Math.min(1, (distance / reach - deadzone) / (1 - deadzone));
  const turn = -dx / distance * strength;
  return {
    forward: clampAxis(-dy / distance * strength),
    turn: clampAxis(Math.sign(turn) * Math.abs(turn) ** 1.5),
  };
}

/** Brisk rather than lifelike (a real stroll is ~1.4 m/s): visitors are here to reach the stations. */
export const WALK_SPEED = 2.75;
/** Holding Shift: two blocks is a long way at a walk. */
export const RUN_SPEED = 5.2;
export const TURN_SPEED = 1.6;

/** No stored velocity: releasing a key produces an exactly zero movement step. */
export function walkStep(axes, yaw, dt, speed = WALK_SPEED, turnSpeed = TURN_SPEED) {
  const seconds = Math.max(0, Math.min(.1, dt));
  const nextYaw = yaw + axes.turn * turnSpeed * seconds;
  const side = axes.side || 0;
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
