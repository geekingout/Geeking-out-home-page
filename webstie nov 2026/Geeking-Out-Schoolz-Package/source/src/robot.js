import * as THREE from 'three';
import { DISPLAY, INK, ORANGE, PAPER, drawMark, markWidth } from './brand.js';
import { GRAPHITE, SHELL, STONE, assemble, ball, blinker, disc, markDecal, pillow, ring, robotMaterials, setDetail, stroke, turned } from './robot-parts.js';

/** Where the visitor sees from: this robot's eyes. A head shorter than most people, on purpose. */
export const EYE_HEIGHT = 1.62;
const HIP = .775, THIGH = .355, SHIN = .335, ANKLE = .085, SHOULDER = [.222, 1.235], UPPER = .262, FORE = .255;
const NOZZLE = [.062, .045, -.135]; // on the chest, under the pack
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;

const sitAt = new THREE.Vector3(0, HIP, 0);

function skeleton(armsOnly) {
  const bones = {}, bone = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = `Robot_${name}`; b.position.set(x, y, z); if (parent) bones[parent].add(b); bones[name] = b; return b; };
  bone('root', null, 0, 0, 0);
  if (!armsOnly) { bone('pelvis', 'root', 0, HIP, 0); bone('chest', 'pelvis', 0, .125, 0); bone('head', 'chest', 0, .43, 0); bone('eyeL', 'head', .078, .205, .19); bone('eyeR', 'head', -.078, .205, .19); }
  for (const [side, s] of [['L', 1], ['R', -1]]) { // facing +Z, so the robot's left is +X
    if (armsOnly) bone(`upper${side}`, 'root', s * SHOULDER[0], SHOULDER[1], 0); else bone(`upper${side}`, 'chest', s * SHOULDER[0], SHOULDER[1] - HIP - .125, 0);
    bone(`fore${side}`, `upper${side}`, 0, -UPPER, 0); bone(`hand${side}`, `fore${side}`, 0, -FORE, 0);
    [[.03, 0], [0, .004], [-.03, 0]].forEach(([z, y], i) => { bone(`finger${i}${side}`, `hand${side}`, 0, -.088 - y, z); bone(`tip${i}${side}`, `finger${i}${side}`, 0, -.036, 0); });
    bone(`thumb${side}`, `hand${side}`, -s * .012, -.036, .037); bone(`thumbTip${side}`, `thumb${side}`, 0, -.034, 0);
    if (!armsOnly) { bone(`thigh${side}`, 'pelvis', s * .098, 0, 0); bone(`shin${side}`, `thigh${side}`, 0, -THIGH, 0); bone(`foot${side}`, `shin${side}`, 0, -SHIN, 0); }
  }
  return bones;
}

/** One arm, drawn hanging straight down from (x, y, 0) with the palm facing the body. */
function buildArm(put, side, s, x, y, fine) {
  const add = (geometry, material, options) => put(geometry, material, { region: 'upper', ...options });
  const around = fine ? 40 : 24, b = name => name + side;
  add(ball(.05, fine ? 26 : 16), 'rubber', { bone: b('upper'), at: [x, y, 0], tint: GRAPHITE });
  add(turned([[.03, .02], [.049, -.02], [.052, -.075], [.047, -.15], [.041, -.205], [.03, -.222]], { around }), 'shell', { bone: b('upper'), at: [x, y, 0], tint: SHELL });
  add(ring(.0485, .0032, around), 'shell', { bone: b('upper'), at: [x, y - .128, 0], turn: [Math.PI / 2, 0, 0], tint: STONE });
  const elbow = y - UPPER, wrist = elbow - FORE;
  add(ball(.038, fine ? 24 : 14), 'rubber', { bone: b('fore'), at: [x, elbow, 0], tint: GRAPHITE });
  for (const k of [1, -1]) add(disc(.026, .012, around), 'shell', { bone: b('fore'), at: [x + k * .037, elbow, 0], tint: ORANGE });
  // The forearm swells into a soft cuff, like a rolled-up sleeve, with one orange band.
  add(turned([[.028, -.022], [.039, -.045], [.047, -.1], [.053, -.16], [.055, -.2], [.052, -.224], [.04, -.232]], { around, along: 34 }), 'shell', { bone: b('fore'), at: [x, elbow, 0], tint: SHELL });
  add(turned([[.0535, -.156], [.0568, -.164], [.0578, -.178], [.0568, -.192], [.0545, -.2]], { around, along: 12 }), 'shell', { bone: b('fore'), at: [x, elbow, 0], tint: ORANGE });
  add(ring(.0415, .0028, around), 'glow', { bone: b('fore'), at: [x, elbow - .2335, 0], turn: [Math.PI / 2, 0, 0] });
  add(turned([[.028, .012], [.031, 0], [.028, -.012], [.03, -.02]], { around, along: 12 }), 'rubber', { bone: b('hand'), at: [x, wrist, 0], tint: GRAPHITE });
  // Hand: a padded palm, three rounded fingers and a thumb.
  add(pillow(.0215, .043, .046, .72, { around: fine ? 36 : 22, up: fine ? 24 : 14, taper: -.06 }), 'shell', { bone: b('hand'), at: [x, wrist - .053, 0], tint: SHELL });
  add(pillow(.007, .028, .031, .75, { around: 24, up: 14 }), 'rubber', { bone: b('hand'), at: [x - s * .0185, wrist - .055, 0], tint: '#4a4649' });
  add(pillow(.006, .021, .028, .75, { around: 24, up: 14 }), 'shell', { bone: b('hand'), at: [x + s * .0195, wrist - .048, 0], tint: ORANGE });
  const segment = (r, length, tint, part, at, bone, turn) => add(turned([[.0001, .004], [r * .8, .002], [r, -length * .28], [r * .98, -length * .68], [r * .72, -length * .96], [.0001, -length * 1.07]], { around: fine ? 22 : 12, along: fine ? 18 : 10 }), part, { bone, at, turn, tint });
  [[.03, 0], [0, .004], [-.03, 0]].forEach(([z, drop], i) => {
    const top = wrist - .088 - drop; add(ball(.0118, fine ? 14 : 8), 'rubber', { bone: b(`finger${i}`), at: [x, top, z], tint: GRAPHITE }); segment(.0136, .034, SHELL, 'shell', [x, top - .003, z], b(`finger${i}`));
    add(ball(.0108, fine ? 14 : 8), 'rubber', { bone: b(`tip${i}`), at: [x, top - .036, z], tint: GRAPHITE }); segment(.0132, .036, SHELL, 'shell', [x, top - .038, z], b(`tip${i}`));
  });
  const tx = x - s * .012, ty = wrist - .036; add(ball(.0128, fine ? 14 : 8), 'rubber', { bone: b('thumb'), at: [tx, ty, .037], tint: GRAPHITE }); segment(.0146, .032, SHELL, 'shell', [tx, ty - .003, .037], b('thumb'));
  add(ball(.0112, fine ? 14 : 8), 'rubber', { bone: b('thumbTip'), at: [tx, ty - .034, .037], tint: GRAPHITE }); segment(.0142, .035, SHELL, 'shell', [tx, ty - .036, .037], b('thumbTip'));
}

function buildBody(add, low) {
  const fine = low ? { around: 32, up: 20 } : { around: 52, up: 32 }, chest = HIP + .125, head = chest + .43;
  // Legs
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const x = s * .098, knee = HIP - THIGH, ankle = knee - SHIN;
    add(ball(.062), 'rubber', { bone: `thigh${side}`, at: [x, HIP, 0], tint: GRAPHITE });
    add(turned([[.03, -.012], [.066, -.05], [.071, -.12], [.064, -.21], [.053, -.29], [.036, -.312]]), 'shell', { bone: `thigh${side}`, at: [x, HIP, 0], tint: SHELL });
    add(ring(.0672, .0034), 'shell', { bone: `thigh${side}`, at: [x, HIP - .185, 0], turn: [Math.PI / 2, 0, 0], tint: STONE });
    add(ball(.046), 'rubber', { bone: `shin${side}`, at: [x, knee, 0], tint: GRAPHITE });
    for (const k of [1, -1]) add(disc(.031, .014), 'shell', { bone: `shin${side}`, at: [x + k * .044, knee, 0], tint: ORANGE });
    add(turned([[.034, -.03], [.05, -.055], [.062, -.125], [.063, -.18], [.055, -.24], [.045, -.285], [.032, -.3]]), 'shell', { bone: `shin${side}`, at: [x, knee, 0], tint: SHELL });
    add(ball(.034), 'rubber', { bone: `foot${side}`, at: [x, ankle, 0], tint: GRAPHITE });
    add(pillow(.062, .044, .118, .74, { around: 40, up: 22, softUp: .8 }), 'shell', { bone: `foot${side}`, at: [x, ankle - .024, .036], tint: SHELL });
    add(pillow(.0655, .02, .124, .68, { around: 40, up: 12 }), 'shell', { bone: `foot${side}`, at: [x, ankle - .053, .037], tint: ORANGE });
    add(pillow(.063, .01, .121, .68, { around: 40, up: 8 }), 'rubber', { bone: `foot${side}`, at: [x, ankle - .0745, .037], tint: GRAPHITE });
  }
  // Hips and waist
  add(pillow(.128, .07, .1, .72, fine), 'shell', { bone: 'pelvis', at: [0, HIP + .018, 0], tint: SHELL });
  add(pillow(.1295, .013, .1015, .72, { around: 48, up: 10 }), 'shell', { bone: 'pelvis', at: [0, HIP + .02, 0], tint: ORANGE });
  for (let i = 0; i < 4; i++) add(pillow(.094 - Math.abs(i - 1.5) * .002, .0145, .079, .9, { around: 40, up: 10 }), 'rubber', { bone: i < 2 ? 'pelvis' : 'chest', at: [0, HIP + .086 + i * .023, 0], tint: GRAPHITE });
  // Chest: one moulded shell, a seam where it opens, the mark, and a soft light below it.
  add(pillow(.182, .172, .132, .66, { ...fine, taper: .075, softUp: .7 }), 'shell', { bone: 'chest', at: [0, chest + .215, 0], tint: SHELL });
  add(pillow(.1845, .0045, .1345, .66, { around: 56, up: 8 }), 'shell', { bone: 'chest', at: [0, chest + .115, 0], scale: [.965, 1, .965], tint: STONE });
  add(pillow(.03, .0065, .006, .8, { around: 24, up: 10 }), 'glow', { bone: 'chest', at: [0, chest + .168, .1325] });
  // A small orange pack with a carry handle.
  add(pillow(.118, .118, .055, .62, { ...fine, taper: .04 }), 'shell', { bone: 'chest', at: [0, chest + .212, -.128], tint: ORANGE });
  add(pillow(.07, .05, .012, .6, { around: 32, up: 16 }), 'shell', { bone: 'chest', at: [0, chest + .19, -.178], tint: SHELL });
  // Under it, two nozzles: the pack is also what the robot flies with.
  for (const s of [1, -1]) { add(turned([[.02, .03], [.026, .012], [.03, -.012], [.04, -.042], [.043, -.05]], { around: 24, along: 14 }), 'rubber', { bone: 'chest', at: [s * NOZZLE[0], chest + NOZZLE[1] + .05, NOZZLE[2]], tint: GRAPHITE }); add(ring(.0415, .0042, 24), 'glow', { bone: 'chest', at: [s * NOZZLE[0], chest + NOZZLE[1], NOZZLE[2]], turn: [Math.PI / 2, 0, 0] }); }
  add(stroke([[-.045, .335, -.135], [-.036, .362, -.14], [0, .37, -.142], [.036, .362, -.14], [.045, .335, -.135]].map(([x, y, z]) => [x, chest + y, z]), .008), 'rubber', { bone: 'chest', tint: GRAPHITE });
  for (const s of [1, -1]) { add(pillow(.054, .062, .066, .8, { around: 36, up: 22 }), 'shell', { bone: s > 0 ? 'upperL' : 'upperR', at: [s * (SHOULDER[0] + .008), SHOULDER[1] + .012, 0], tint: ORANGE, region: 'upper' }); }
  // Neck and head: the part that is not drawn while the visitor looks out of it.
  const top = (geometry, material, options) => add(geometry, material, { region: 'upper', ...options });
  for (let i = 0; i < 3; i++) top(ring(.05 - i * .002, .0105, 32), 'rubber', { bone: i ? 'head' : 'chest', at: [0, chest + .392 + i * .019, 0], turn: [Math.PI / 2, 0, 0], tint: GRAPHITE });
  const y = head + .19;
  top(pillow(.212, .165, .176, .62, { ...fine, softUp: .66, taper: -.025 }), 'shell', { bone: 'head', at: [0, y, 0], tint: SHELL });
  top(pillow(.2145, .0035, .1785, .62, { around: 56, up: 8 }), 'shell', { bone: 'head', at: [0, y - .098, 0], scale: [.94, 1, .94], tint: STONE });
  top(pillow(.176, .127, .05, .5, { ...fine, softUp: .55 }), 'shell', { bone: 'head', at: [0, y + .002, .1405], tint: ORANGE }); // the frame around the face
  top(pillow(.163, .114, .05, .5, { ...fine, softUp: .55 }), 'face', { bone: 'head', at: [0, y + .002, .1475] });
  for (const s of [1, -1]) {
    top(disc(.066, .036), 'shell', { bone: 'head', at: [s * .214, y - .002, -.004], tint: ORANGE }); top(disc(.047, .046), 'shell', { bone: 'head', at: [s * .217, y - .002, -.004], tint: SHELL });
    top(ring(.034, .0034), 'glow', { bone: 'head', at: [s * .2395, y - .002, -.004], turn: [0, Math.PI / 2, 0] });
  }
  top(turned([[.022, 0], [.02, .008], [.008, .014], [.0055, .03], [.005, .052]], { around: 20, along: 18 }), 'rubber', { bone: 'head', at: [0, y + .16, -.02], tint: GRAPHITE }); top(ball(.0165, 18), 'glow', { bone: 'head', at: [0, y + .223, -.02] });
  // Eyes: open ovals with a catchlight. They sit just proud of the glass.
  for (const [side, s] of [['L', 1], ['R', -1]]) { top(pillow(.0225, .034, .0075, .95, { around: 32, up: 22 }), 'ink', { bone: `eye${side}`, at: [s * .078, y + .015, .1965] }); top(ball(.0068, 12), 'face', { bone: `eye${side}`, at: [s * .078 + .0075, y + .029, .2025], scale: [1, 1, .5] }); }
  top(stroke([[-.044, y - .034, .1985], [-.024, y - .0515, .1995], [0, y - .057, .2], [.024, y - .0515, .1995], [.044, y - .034, .1985]], .0052), 'ink', { bone: 'head' });
}

/** The mark on the chest follows the shell's curve instead of floating in front of it. */
function chestMark(bones) {
  const map = markDecal(); if (!map) return null; const w = .118, h = w / map.userData.aspect, plate = new THREE.PlaneGeometry(w, h, 16, 6), p = plate.attributes.position, rx = .182, rz = .132, soft = .66;
  for (let i = 0; i < p.count; i++) { const X = Math.abs(p.getX(i)) / rx; p.setZ(i, rz * (1 - X ** (2 / soft)) ** (soft / 2)); } plate.computeVertexNormals();
  const mesh = new THREE.Mesh(plate, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.material.name = 'Robot_mark'; mesh.name = 'Robot_mark'; mesh.position.set(0, .243, .0022); mesh.scale.z = 1; mesh.receiveShadow = true; mesh.renderOrder = 1; bones.chest.add(mesh); return mesh;
}

/** Two soft plumes under the pack. They are only light: nothing about them burns. */
function plumes(bones) {
  const glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { power: { value: 0 }, clock: { value: 0 } },
    vertexShader: 'varying float vDown; varying vec3 vN; varying vec3 vV; uniform float power; uniform float clock; void main(){ vDown = -position.y; vec3 p = position; float w = sin( clock * 31. + vDown * 9. ) * .06 * vDown; p.xz *= 1. + w; p.y *= .35 + power * .9 + sin( clock * 47. ) * .05; vec4 mv = modelViewMatrix * vec4( p, 1. ); vN = normalize( normalMatrix * normal ); vV = normalize( -mv.xyz ); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vDown; varying vec3 vN; varying vec3 vV; uniform float power; void main(){ float edge = pow( abs( dot( normalize( vN ), normalize( vV ) ) ), 1.6 ), fall = pow( max( 0., 1. - vDown ), 1.5 ); vec3 c = mix( vec3( 1., .36, .07 ), vec3( 1., .86, .62 ), fall * fall ); gl_FragColor = vec4( c * ( .5 + fall * 2.6 ) * edge * fall * smoothstep( 0., .25, power ), 1. ); }' });
  glow.name = 'Robot_plume'; const cone = new THREE.LatheGeometry([[.0385, 0], [.047, -.12], [.044, -.34], [.028, -.66], [.004, -1]].map(([r, y]) => new THREE.Vector2(r, y)), 20), list = [1, -1].map(s => { const m = new THREE.Mesh(cone, glow); m.position.set(s * NOZZLE[0], NOZZLE[1] - .002, NOZZLE[2]); m.scale.y = .62; m.visible = false; m.frustumCulled = false; m.renderOrder = 4; m.name = 'Robot_plume'; m.userData.skipMirror = true; bones.chest.add(m); return m; });
  return (power, dt) => { glow.uniforms.power.value = power; glow.uniforms.clock.value += dt; for (const m of list) m.visible = power > .02; };
}

/** Fingers curl from flat (0) to a loose fist (1); `point` keeps the first finger straight. */
function curlHand(bones, side, s, curl, spread = 0, point = 0) {
  for (let i = 0; i < 3; i++) { const c = i === 0 ? curl * (1 - point) : curl + point * (1 - curl) * .9; bones[`finger${i}${side}`].rotation.set((i - 1) * -spread, 0, -s * (c * 1.35 + .06)); bones[`tip${i}${side}`].rotation.z = -s * (c * 1.5 + .05); }
  bones[`thumb${side}`].rotation.set(-.62 + curl * .1, 0, -s * (.12 + curl * .6)); bones[`thumbTip${side}`].rotation.set(.16, 0, -s * (.1 + curl * .7));
}

/** The whole robot, standing on y = 0 and facing +Z. `paint` swaps one colour of the kit for another; `whole` is for a robot nobody looks out of. */
export function createRobot({ low = false, name = 'Robot', paint = {}, whole = false, detail = low ? .6 : .85 } = {}) {
  setDetail(detail);
  const materials = robotMaterials(name), bones = skeleton(false), group = new THREE.Group(); group.name = name; group.userData.street = !whole; group.add(bones.root); group.updateMatrixWorld(true);
  const kit = assemble({ materials, bones, name }), put = (geometry, material, options) => kit.add(geometry, material, { ...options, ...(whole ? { region: '' } : {}), tint: paint[options.tint] || options.tint }); buildBody(put, low); for (const [side, s] of [['L', 1], ['R', -1]]) buildArm(put, side, s, s * SHOULDER[0], SHOULDER[1], false);
  // Seen from inside, the head and arms are not drawn, but the ground still shows the whole robot's shadow.
  const meshes = kit.finish(group, { shadow: !whole }), mark = whole ? null : chestMark(bones), plume = whole ? null : plumes(bones), blink = blinker(whole ? name.length * .37 : .7);
  let inside = false, phase = 0, stride = 0, clock = 0, lean = 0, bank = 0, wave = 0, gazeX = 0, gazeY = 0, jet = 0, tiltX = 0, tiltZ = 0; const to = (bone, w, x, y = 0, z = 0) => { const r = bones[bone].rotation; r.x = lerp(r.x, x, w); r.y = lerp(r.y, y, w); r.z = lerp(r.z, z, w); };
  const step = (side, s, p, reach, stance, along, across, amount) => {
    const planted = p < stance, t = planted ? p / stance : (p - stance) / (1 - stance), travel = planted ? .5 - t : -.5 + t * t * (3 - 2 * t), lift = planted ? 0 : Math.sin(Math.PI * t) ** 1.2 * (.075 + reach * .05) * amount;
    const z = travel * reach * along * amount, side3 = travel * reach * across * amount, pitch = (planted ? t < .12 ? -.22 * (1 - t / .12) : t > .72 ? .5 * (t - .72) / .28 : 0 : lerp(.5, -.22, t)) * amount * Math.sign(along || 1);
    const drop = bones.pelvis.position.y, dy = ANKLE + lift - drop, dz = z, d = clamp(Math.hypot(dy, dz), .2, (THIGH + SHIN) * .9985), line = Math.atan2(-dz, -dy), bend = Math.acos(clamp((THIGH ** 2 + d ** 2 - SHIN ** 2) / (2 * THIGH * d), -1, 1)), upper = line - bend, ky = -Math.cos(upper) * THIGH, kz = -Math.sin(upper) * THIGH, lower = Math.atan2(-(dz - kz), -(dy - ky));
    bones[`thigh${side}`].rotation.set(upper, 0, Math.atan2(side3, .7) + s * .035); bones[`shin${side}`].rotation.x = lower - upper; bones[`foot${side}`].rotation.set(Math.max(-.7, pitch) - lower, 0, -Math.atan2(side3, .7) - s * .035);
  };
  const api = {
    group, bones, meshes, mark, materials, head: bones.head,
    /** Inside, the visitor sees their own chest and feet when they look down, and nothing in front of their eyes. */
    setInside(value) { if (inside === value) return; inside = value; for (const mesh of meshes) if (mesh.userData.region === 'upper') mesh.visible = !value; },
    get inside() { return inside; },
    hello() { wave = 2.3; }, get waving() { return wave > 0; }, get stride() { return stride; },
    /**
     * dt seconds; `along`/`across` are the speed in the robot's own frame (m/s); look angles in radians, + is left and up.
     * Feet are placed by distance walked, so they never skate. `sit` (0..1) puts the robot behind a wheel turned by
     * `steer`, or with `astride` onto a motorcycle, hands on the bars; `fly` (0..1) hangs it from its pack, leaning into `along`/`across`, with `thrust` in the nozzles.
     */
    update(dt, { along = 0, across = 0, turning = 0, lookYaw = 0, lookPitch = 0, still = false, sit = 0, astride = 0, steer = 0, fly = 0, thrust = 0 } = {}) {
      const flownAlong = along, flownAcross = across; if (sit || fly) { along *= 1 - Math.max(sit, fly); across *= 1 - Math.max(sit, fly); }
      clock += dt; const speed = Math.hypot(along, across), run = clamp((speed - 3) / 2, 0, 1), cycle = lerp(1.28, 1.95, run) * lerp(.72, 1, clamp(speed / 2, 0, 1)), stance = lerp(.6, .42, run);
      stride += (clamp(speed / .9, 0, 1) - stride) * (1 - Math.exp(-dt * 11)); if (speed > .02) phase = (phase + speed * dt / cycle) % 1; if (stride < .004) phase = .08;
      const breath = still ? 0 : Math.sin(clock * 1.7), dirZ = speed > .02 ? along / speed : 1, dirX = speed > .02 ? across / speed : 0, beat = Math.cos(phase * TAU * 2);
      lean += ((dirZ * (.05 + run * .1)) * stride - lean) * (1 - Math.exp(-dt * 6)); bank += (clamp(turning * -.05, -.09, .09) - bank) * (1 - Math.exp(-dt * 6));
      bones.pelvis.position.set(Math.sin(phase * TAU) * .012 * stride, HIP - .012 - (.02 + run * .02) * stride + beat * (.011 + run * .016) * stride + breath * .0016 * (1 - stride), 0);
      bones.pelvis.rotation.set(lean * .5, Math.sin(phase * TAU) * -.09 * stride * dirZ, bank + Math.sin(phase * TAU) * .03 * stride);
      bones.chest.rotation.set(lean * .6 + breath * .006, Math.sin(phase * TAU) * .16 * stride * dirZ + lookYaw * .25, -bank * .5 - Math.sin(phase * TAU) * .025 * stride);
      bones.head.rotation.set(clamp(-lookPitch * .85, -.5, .55) - lean + breath * .004, clamp(lookYaw * .75, -.9, .9), Math.sin(clock * .6) * .014 * (1 - stride) + (wave > 0 ? .09 : 0));
      const reach = cycle * stance; step('L', 1, phase, reach, stance, dirZ, dirX, stride); step('R', -1, (phase + .5) % 1, reach, stance, dirZ, dirX, stride);
      wave = Math.max(0, wave - dt); const up = THREE.MathUtils.smoothstep(Math.min(wave, 2.3 - wave), 0, .38);
      for (const [side, s, p] of [['L', 1, phase + .5], ['R', -1, phase]]) {
        const swing = Math.sin(p * TAU) * (.46 + run * .36) * stride * dirZ, w = side === 'R' ? up : 0;
        const upper = bones[`upper${side}`], fore = bones[`fore${side}`], hand = bones[`hand${side}`];
        upper.rotation.set(lerp(swing + .03, -.35, w), lerp(0, -s * .3, w), s * lerp(.13 + breath * .008 + run * .06, 2.05, w), 'YXZ');
        fore.rotation.set(lerp(-.24 - stride * (.32 + run * .8) - Math.max(0, -swing) * .35, -.22, w), 0, lerp(0, s * (.62 + Math.sin(clock * 9.5) * .34), w)); hand.rotation.set(0, lerp(0, s * 1.35, w), lerp(-s * .05, s * Math.sin(clock * 9.5 - .7) * .16, w));
        curlHand(bones, side, s, lerp(.34 + run * .25, .02, w), w * .16);
      }
      if (sit > .001) {
        // The angles for the bike were worked out so that palms meet the grips and soles the pegs of city/go-bike.js.
        const on = (car, bike) => lerp(car, bike, astride); bones.pelvis.position.lerp(sitAt, sit); to('pelvis', sit, on(-.16, .16)); to('chest', sit, on(.1, .3), lookYaw * .2 + steer * -.08, steer * on(-.06, .1)); bones.head.rotation.x -= astride * sit * .4;
        for (const [side, s] of [['L', 1], ['R', -1]]) { to(`thigh${side}`, sit, on(-1.36, -1.17), 0, s * on(.1, .307)); to(`shin${side}`, sit, on(1.02, 1.721)); to(`foot${side}`, sit, on(.12, -.62));
          const turn = steer * s * on(.26, -.13), w = side === 'R' ? sit * (1 - up) : sit; to(`upper${side}`, w, on(-.86, -.946) + turn, on(0, s * -.049), s * on(-.1, .297)); to(`fore${side}`, w, on(-.72, -.869) - turn * .6, 0, s * on(-.12, 0)); to(`hand${side}`, w, on(.1, .28), s * on(-.5, -.2), 0); if (w > .5) curlHand(bones, side, s, on(.82, .95)); }
      }
      if (plume) { jet += (thrust * fly - jet) * (1 - Math.exp(-dt * 9)); plume(jet, dt); }
      if (fly > .001) {
        const ease = 1 - Math.exp(-dt * 4.5), hang = Math.sin(clock * 2.1); tiltX += (clamp(flownAlong * .062, -.42, .92) - tiltX) * ease; tiltZ += (clamp(flownAcross * -.045, -.4, .4) - tiltZ) * ease; // arms a little out, legs trailing, the nose down with speed
        bones.pelvis.position.y = lerp(bones.pelvis.position.y, HIP + hang * .018, fly); to('pelvis', fly, tiltX, 0, tiltZ); to('chest', fly, .04 - tiltX * .1, lookYaw * .2, 0); bones.head.rotation.x -= tiltX * .72 * fly;
        for (const [side, s] of [['L', 1], ['R', -1]]) { const drift = Math.sin(clock * 1.9 + s) * .05, w = side === 'R' ? fly * (1 - up) : fly; to(`thigh${side}`, fly, -.16 + tiltX * .3 + drift + (s > 0 ? -.12 : .06), 0, s * .07); to(`shin${side}`, fly, .5 - tiltX * .32 + drift * .6); to(`foot${side}`, fly, .5); to(`upper${side}`, w, .22 + tiltX * .25 - drift, 0, s * (.42 + drift * .5)); to(`fore${side}`, w, -.42, 0, 0); }
      } else { tiltX *= .9; tiltZ *= .9; }
      const open = still ? 1 : blink(clock); gazeX += (clamp(lookYaw * .02, -.012, .012) - gazeX) * Math.min(1, dt * 8); gazeY += (clamp(lookPitch * .02, -.008, .008) - gazeY) * Math.min(1, dt * 8);
      for (const side of ['L', 'R']) { const eye = bones[`eye${side}`]; eye.scale.y = open * (wave > 0 ? .8 : 1); eye.position.set((side === 'L' ? .078 : -.078) + gazeX, .205 + gazeY, .19); }
      return phase;
    },
  };
  api.update(0); return api;
}

/**
 * The visitor's own hands, as the robot sees them. They hang from the camera and are drawn at
 * a fraction of their size and distance, which looks the same through one eye and keeps them out of walls.
 */
export function createHands(materials, { low = false } = {}) {
  setDetail(low ? .7 : 1);
  const bones = skeleton(true), holder = new THREE.Group(), rig = new THREE.Group(); holder.name = 'RobotHands'; holder.userData.street = true; holder.userData.skipMirror = true; bones.root.position.set(0, -SHOULDER[1], 0);
  const kit = assemble({ materials, bones, name: 'RobotHands' }), body = new THREE.Group(); body.add(bones.root); bones.root.position.set(0, 0, 0); body.updateMatrixWorld(true); for (const [side, s] of [['L', 1], ['R', -1]]) buildArm(kit.add, side, s, s * SHOULDER[0], SHOULDER[1], !low); const meshes = kit.finish(body);
  for (const mesh of meshes) { mesh.castShadow = false; mesh.renderOrder = 3; } rig.add(body); rig.rotation.y = Math.PI; body.position.y = -SHOULDER[1]; holder.add(rig); holder.scale.setScalar(.36);
  let clock = 0, ready = 0, press = 0, wave = 0, swayX = 0, swayY = 0, shown = 0, width = 1, drop = 0; const sides = [['L', 1], ['R', -1]];
  return {
    holder, meshes, bones,
    /** Narrow screens bring the hands closer together so both stay in the picture. */
    fit(aspect) { width = clamp(aspect / 1.5, .47, 1.2); drop = aspect < .8 ? .125 : .028; holder.scale.setScalar(aspect < .8 ? .32 : .345); },
    press() { press = 1; }, hello() { wave = 2.3; },
    update(dt, { phase = 0, stride = 0, run = 0, reaching = false, turnX = 0, turnY = 0, visible = true, still = false } = {}) {
      clock += dt; const smooth = rate => 1 - Math.exp(-dt * rate); ready += ((reaching ? 1 : 0) - ready) * smooth(7); press = Math.max(0, press - dt * 2.6); wave = Math.max(0, wave - dt); shown += ((visible ? 1 : 0) - shown) * smooth(8); if (still) shown = visible ? 1 : 0;
      swayX += (clamp(turnX, -1, 1) - swayX) * smooth(9); swayY += (clamp(turnY, -1, 1) - swayY) * smooth(9); holder.visible = shown > .02; if (!holder.visible) return;
      const breath = still ? 0 : Math.sin(clock * 1.7), up = THREE.MathUtils.smoothstep(Math.min(wave, 2.3 - wave), 0, .36), tap = Math.sin(Math.min(1, (1 - press) * 1.25) * Math.PI) * (press > 0 ? 1 : 0);
      rig.position.set(swayX * .035, -.085 - up * .045 - drop * (1 - up) - (1 - shown) * .32 + breath * .003 - swayY * .03 - Math.abs(Math.sin(phase * TAU)) * .008 * stride, .03 + run * -.03 - up * .11); rig.rotation.z = swayX * -.03;
      for (const [side, s] of sides) {
        const p = (side === 'L' ? phase + .5 : phase) * TAU, swing = Math.sin(p) * stride * (.13 + run * .2), right = side === 'R', w = right ? up : 0, r = right ? ready * (1 - w) : 0;
        const upper = bones[`upper${side}`], fore = bones[`fore${side}`], hand = bones[`hand${side}`]; upper.position.x = s * lerp(lerp(.235, .2, r) * width, width < .7 ? .048 : .17, w); upper.position.z = 0;
        upper.rotation.set(lerp(lerp(-.74 + swing + run * .1, -.98 - tap * .3, r), -1.12, w), lerp(0, s * .1, r), s * lerp(lerp(.03, .0, r), .1, w), 'YXZ');
        fore.rotation.set(lerp(lerp(-1.2 + swing * .5 - run * .2, -1.02 + tap * .28, r), -1.72, w), 0, lerp(s * -.1, s * (Math.sin(clock * 9.5) * .3 - .08), w));
        hand.rotation.set(lerp(lerp(.08, .1, r), -.1, w), lerp(lerp(s * -1.0, s * -1.25, r), s * 1.45, w), lerp(s * -.1, s * Math.sin(clock * 9.5 - .7) * .15, w), 'YXZ');
        curlHand(bones, side, s, lerp(lerp(.24 + run * .3 + breath * .012, .46, r), .02, w), w * .16, r);
      }
    },
  };
}

/** A cream name tag for the chest: the GO mark, and a name when there is one. */
function nameTag(bones, name) {
  const w = name ? .19 : .125, h = .068, tag = new THREE.Mesh(pillow(w / 2, h / 2, .006, .3, { around: 40, up: 12 }), new THREE.MeshStandardMaterial({ color: PAPER, roughness: .5 })); tag.material.name = 'Helper_tag'; tag.name = 'Helper_tag'; tag.position.set(0, .262, .1335); tag.castShadow = tag.receiveShadow = true; bones.chest.add(tag);
  if (typeof document === 'undefined') return; const H = 136, W = Math.round(H * w / h), canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d'), mark = name ? 54 : 74, wide = markWidth(mark);
  if (!name) drawMark(c, (W - wide) / 2, (H - mark) / 2, mark); else { c.font = `400 74px ${DISPLAY}`; c.letterSpacing = '2px'; const letters = c.measureText(name).width, x = (W - wide - 22 - letters) / 2; drawMark(c, x, (H - mark) / 2, mark); c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText(name, x + wide + 22, H / 2 + 4); }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const print = new THREE.Mesh(new THREE.PlaneGeometry(w * .96, h * .96), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); print.material.name = 'Helper_print'; print.name = 'Helper_print'; print.position.z = .0066; print.renderOrder = 1; tag.add(print);
}

/** An ink apron round the hips, with the mark on it, for whoever works behind a counter. */
function tieApron(bones) {
  const cloth = new THREE.MeshStandardMaterial({ color: INK, roughness: .95, side: THREE.DoubleSide }); cloth.name = 'Helper_apron'; const wide = 2.5, skirt = new THREE.Mesh(new THREE.CylinderGeometry(.176, .236, .4, 36, 1, true, -wide / 2, wide), cloth), belt = new THREE.Mesh(new THREE.CylinderGeometry(.178, .178, .035, 44, 1, true), cloth); skirt.name = belt.name = 'Helper_apron'; skirt.position.set(0, -.14, .01); belt.position.set(0, .05, .01); skirt.castShadow = skirt.receiveShadow = true; bones.pelvis.add(skirt, belt);
  if (typeof document === 'undefined') return; const canvas = document.createElement('canvas'); canvas.width = 496; canvas.height = 240; drawMark(canvas.getContext('2d'), 0, 0, 240, { g: PAPER }); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const print = new THREE.Mesh(new THREE.CylinderGeometry(.2, .212, .08, 16, 1, true, -.4, .8), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 })); print.material.name = print.name = 'Helper_print'; print.position.set(0, -.12, .013); print.renderOrder = 1; bones.pelvis.add(print);
}

/**
 * Geeking Out's own robots, in brand orange: one at the door, and Olivia at the desk. They look at
 * the visitor, turn to face them, and wave when someone comes in or says hello.
 */
export function createHelper({ name = '', low = false, facing = 0, turns = Math.PI, notice = 14, apron = false } = {}) {
  let along = 0;
  const robot = createRobot({ low, name: name || 'Greeter', whole: true, detail: low ? .5 : .75, paint: { [SHELL]: ORANGE, [ORANGE]: name ? '#C24A10' : SHELL, [STONE]: '#C24A10' } }), group = robot.group; robot.materials.face.color.set(name ? '#FFD9BD' : PAPER); nameTag(robot.bones, name.toUpperCase()); if (apron) tieApron(robot.bones); group.rotation.y = facing;
  let last = null, met = false, waiting = -1; const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null, wrap = a => THREE.MathUtils.euclideanModulo(a + Math.PI, TAU) - Math.PI;
  return {
    group, robot, role: 'robot', ready: Promise.resolve(),
    hello(delay = .3) { if (!robot.waving && waiting < 0) waiting = delay; },
    /** Which way to stand when nobody is near, for a robot on its rounds. */ set facing(value) { facing = value; },
    update(time, paused = false, pace = 0, visitor = null) {
      const dt = last === null ? 0 : clamp(time - last, 0, .1); last = time; if (paused || (dt === 0 && met !== false)) return; const still = Boolean(reduced?.matches);
      let look = 0, pitch = 0, turning = 0; along = pace; if (pace > .02) { const error = wrap(facing - group.rotation.y); turning = clamp(error * 6, -4, 4); group.rotation.y += turning * dt; if (visitor) { const there = wrap(Math.atan2(visitor.x - group.position.x, visitor.z - group.position.z) - group.rotation.y); if (Math.abs(there) < 1.5 && Math.hypot(visitor.x - group.position.x, visitor.z - group.position.z) < notice) look = clamp(there, -.95, .95); } } else if (visitor) {
        const dx = visitor.x - group.position.x, dz = visitor.z - group.position.z, away = Math.hypot(dx, dz), there = Math.atan2(dx, dz), seen = away < notice;
        const goal = seen && away > .45 ? facing + clamp(wrap(there - facing), -turns, turns) : facing, error = wrap(goal - group.rotation.y); if (Math.abs(error) > .1 || turning) turning = clamp(error * 3, -2, 2); group.rotation.y += still ? 0 : turning * dt;
        if (seen) { look = clamp(wrap(there - group.rotation.y), -.95, .95); pitch = clamp(Math.atan2(1.62 - group.position.y - 1.62, away), -.3, .3); } if (away < 5.5 && !met) { met = true; if (!still) waiting = .5; } if (away > 12) met = false;
      }
      if (waiting >= 0 && (waiting -= dt) < 0) robot.hello(); robot.update(dt, { along, turning, lookYaw: look, lookPitch: pitch, still });
    },
  };
}
