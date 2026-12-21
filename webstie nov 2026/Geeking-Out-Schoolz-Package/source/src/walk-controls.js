const intents = {
  w: 'forward', keyw: 'forward', arrowup: 'forward',
  s: 'backward', keys: 'backward', arrowdown: 'backward',
  a: 'left', keya: 'left', arrowleft: 'left',
  d: 'right', keyd: 'right', arrowright: 'right',
};

export function walkingIntentForKey(key) {
  return intents[String(key).toLowerCase()] || null;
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
  if (!axes.forward) return { yaw: nextYaw, dx: 0, dz: 0 };
  return {
    yaw: nextYaw,
    dx: -Math.sin(nextYaw) * axes.forward * speed * seconds,
    dz: -Math.cos(nextYaw) * axes.forward * speed * seconds,
  };
}
