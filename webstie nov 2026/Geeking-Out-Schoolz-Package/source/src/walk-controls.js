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

/** No stored velocity: releasing a key produces an exactly zero movement step. */
export function walkStep(axes, yaw, dt, speed = 1.9, turnSpeed = 1.25) {
  const seconds = Math.max(0, Math.min(.1, dt));
  const nextYaw = yaw + axes.turn * turnSpeed * seconds;
  if (!axes.forward) return { yaw: nextYaw, dx: 0, dz: 0 };
  return {
    yaw: nextYaw,
    dx: -Math.sin(nextYaw) * axes.forward * speed * seconds,
    dz: -Math.cos(nextYaw) * axes.forward * speed * seconds,
  };
}
