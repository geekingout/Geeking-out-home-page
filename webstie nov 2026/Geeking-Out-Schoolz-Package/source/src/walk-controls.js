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

export function readWalkAxes(keys, touches = new Set()) {
  const has = intent => keys.has(intent) || touches.has(intent);
  return {
    forward: Number(has('forward')) - Number(has('backward')),
    turn: Number(has('left')) - Number(has('right')),
  };
}

/** Brisk rather than lifelike (a real stroll is ~1.4 m/s): visitors are here to reach the stations. */
export const WALK_SPEED = 2.75;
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
