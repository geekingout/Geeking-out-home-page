import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

/**
 * The people of Gohattan: twelve scanned-looking adults from Microsoft Rocketbox (MIT) and fourteen of its
 * motion clips, packed by scripts/city-assets/pack-people.mjs. They all stand on the same skeleton, so any
 * clip fits anyone. On top of the clips this module blinks, turns heads and eyes toward the visitor, smiles
 * at someone close and waves back; steps are placed by distance walked, so feet never slide.
 */
const HOME = '/people/', loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pictures = new THREE.TextureLoader(), { clamp, damp } = THREE.MathUtils;
const files = new Map(), once = (key, load) => { if (!files.has(key)) files.set(key, load()); return files.get(key); };
const about = () => once('about', () => fetch(`${HOME}people.json`).then(r => { if (!r.ok) throw new Error(`people.json ${r.status}`); return r.json(); }));
const motion = sex => once(`motion-${sex}`, () => loader.loadAsync(`${HOME}motion-${sex}.glb`).then(g => new Map(g.animations.map(clip => [clip.name, clip]))));
const made = [], line = []; let dressing = 0, opened = null;

/** People are fetched three at a time, whoever stands nearest the visitor first. */
function next() {
  while (dressing < 3 && line.length) { line.sort((a, b) => a.away() - b.away()); const job = line.shift(); dressing++; job.run().finally(() => { dressing--; next(); }); }
}
const joinLine = (group, run) => new Promise((resolve, reject) => { line.push({ away: () => Math.hypot(group.position.x + 2, group.position.z - 4), run: () => run().then(resolve, reject) }); opened ||= queueMicrotask(() => { opened = null; next(); }) || true; });

/** Light that comes round the edge of a cheek or an ear: skin lets some through, warm first. */
function skinLight(material, { top = null, bottom = null } = {}) {
  // Other clothes for the same body: whatever is not skin takes a new colour and keeps its folds. Everyone shares one program.
  const dye = color => { const c = new THREE.Color(color || '#000'); return { value: new THREE.Vector4(c.r, c.g, c.b, color ? 1 : 0) }; }, clothes = { personTop: dye(top), personBottom: dye(bottom) };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, clothes);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float personHeight;').replace('#include <begin_vertex>', '#include <begin_vertex>\n personHeight = position.y;'); // the rest pose, from -1 at the soles to 1 at the crown
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nfloat personSkin = 0.; varying float personHeight; uniform vec4 personTop, personBottom;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_ROUGHNESSMAP\n personSkin = texelRoughness.b;\n#endif\n vec4 personDye = mix( personBottom, personTop, smoothstep( .13, .17, personHeight ) ); float personFold = dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) );\n diffuseColor.rgb = mix( diffuseColor.rgb, personDye.rgb * ( .42 + 3.2 * personFold ), personDye.a * ( 1. - smoothstep( .15, .5, personSkin ) ) * ( 1. - smoothstep( .64, .7, personHeight ) ) * smoothstep( -.93, -.88, personHeight ) );')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `float personTurn = dot( geometryNormal, directLight.direction );
        vec3 personWrap = saturate( ( vec3( personTurn ) + vec3( .34, .14, .07 ) ) / vec3( 1.34, 1.14, 1.07 ) );
        reflectedLight.directDiffuse += mix( irradiance, personWrap * directLight.color, personSkin ) * BRDF_Lambert( material.diffuseColor );`));
  };
  material.customProgramCacheKey = () => 'person'; return material;
}

/** `outfit`: this person's own materials over the shared pictures, in other colours if it names any. */
function surface(who, low, hasHair, outfit) {
  const pictured = once(`pictures-${who}`, async () => {
    const size = low ? '-low' : '', load = async (name, color) => { const map = await pictures.loadAsync(`${HOME}${who}-${name}.webp`); if (color) map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = low ? 2 : 8; return map; };
    const [map, normalMap, roughnessMap, hair] = await Promise.all([load(`color${size}`, true), load(`normal${size}`), load('surface'), hasHair ? load(`hair${size}`, true) : null]);
    return { map, normalMap, roughnessMap, hair };
  }), made = async () => {
    const { map, normalMap, roughnessMap, hair } = await pictured, body = skinLight(new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0 }), outfit || {}); body.name = `Person_${who}`; body.userData.envScale = 1.45; body.normalScale.set(.9, -.9); // these pictures count green upward, and three reads them against a picture that is not flipped
    // Hair cards are drawn twice: the solid part cut out, so it sorts and casts a shadow, then the loose ends blended over it.
    const strand = extra => { const m = new THREE.MeshStandardMaterial({ map: hair, color: outfit?.hair || '#ffffff', side: THREE.DoubleSide, roughness: .88, metalness: 0, ...extra }); m.name = `Person_${who}_hair`; m.userData.envScale = 1.3; return m; };
    return { body, strands: hair ? strand({ alphaTest: .6 }) : null, ends: hair && !low ? strand({ alphaTest: .02, transparent: true, depthWrite: false }) : null };
  };
  return outfit ? made() : once(`surface-${who}`, made);
}

// How far the joints of a face travel, in meters, from the clips' own blink and smile.
const BLINK = { LEyeBlinkTop: [-.0113, .0029, 0], REyeBlinkTop: [-.0113, .0029, 0], LEyeBlinkBottom: [.0035, -.0009, 0], REyeBlinkBottom: [.0035, -.0009, 0] };
const SMILE = { LMouthCorner: [.0092, -.0052, .0052], RMouthCorner: [.0092, -.0052, -.0052], LEyeBlinkBottom: [.0016, 0, 0], REyeBlinkBottom: [.0016, 0, 0] };

/** Puts something in a right hand: a phone lies across the palm, a tablet hangs from the fingers. */
const props = {};
function hold(bones, kind) {
  const at = name => bones[name].getWorldPosition(new THREE.Vector3()), hand = bones.R_Hand; hand.updateWorldMatrix(true, true); const wrist = at('R_Hand'), middle = at('R_Finger2'), index = at('R_Finger1'), little = at('R_Finger4');
  const along = middle.clone().sub(wrist).normalize(), across = index.clone().sub(little).normalize(), palm = across.clone().cross(along).normalize(); across.crossVectors(along, palm).normalize();
  if (!props[kind]) { const phone = kind === 'phone', [w, h, d] = phone ? [.071, .148, .008] : [.176, .25, .008], shape = new THREE.Shape(), r = phone ? .011 : .012, x = w / 2, y = h / 2; shape.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
    const shell = new THREE.MeshStandardMaterial({ color: phone ? '#23262b' : '#F26A1B', roughness: .42, metalness: phone ? .4 : 0 }), glass = new THREE.MeshStandardMaterial({ color: '#0c0e12', roughness: .12, metalness: 0, emissive: '#dfe9ff', emissiveIntensity: phone ? .16 : .1 }); shell.name = `Person_${kind}`; glass.name = `Person_${kind}_glass`;
    const back = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: .001, bevelThickness: .001, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2); props[kind] = { back, front: new THREE.ShapeGeometry(shape, 6).scale(.94, .96, 1).translate(0, 0, d / 2 + .0014), shell, glass, h }; }
  const p = props[kind], thing = new THREE.Group(); thing.name = `Person_${kind}`; for (const [geometry, material] of [[p.back, p.shell], [p.front, p.glass]]) { const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = geometry === p.back; mesh.receiveShadow = true; thing.add(mesh); }
  // Long side across the palm, screen away from it.
  const world = new THREE.Matrix4().makeBasis(kind === 'phone' ? along.clone().negate() : across.clone(), kind === 'phone' ? across : along, palm).setPosition(middle.clone().addScaledVector(palm, .026).addScaledVector(along, kind === 'phone' ? .012 : .13)); thing.applyMatrix4(hand.matrixWorld.clone().invert().multiply(world)); hand.add(thing);
}

/** What everyone does when nobody is asking anything of them. */
const HABITS = {
  stand: { f: ['fIdle', 'fRest'], m: ['mIdle', 'mRest'] }, host: { f: ['fIdle', 'fRest'], m: ['mRest', 'mIdle'], near: { f: 'fTalk', m: 'mTalk' } }, sit: { f: ['fSit'], m: ['mSit'] },
  talk: { f: ['fTalk'], m: ['mTalk'] }, call: { f: ['fTalk'], m: ['mCall'] }, walk: { f: ['fWalk'], m: ['mWalk'] }, stride: { f: ['fStride'], m: ['mWalk'] },
};
/** The arm that holds a phone keeps holding it, whatever the rest of the body does. */
const PHONE_ARM = /_R_(Clavicle|UpperArm|Fore|Hand|Finger|UpArm)/, partOf = new Map();
const part = (clip, arm) => { const key = `${clip.name}|${arm}`; if (!partOf.has(key)) partOf.set(key, new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.filter(track => PHONE_ARM.test(track.name) === arm))); return partOf.get(key); };
const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const wrap = a => THREE.MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI;

/**
 * `who`: one of the twelve in people.json. `habit`: what they do (see HABITS). `roams`: they also walk about, and
 * `act()` changes what they do when they get there. `height` in meters, with shoes and hair.
 * `outfit`: { top, bottom, hair } colours, for someone whose likeness is also seen elsewhere.
 * The group stands on y = 0 and faces +Z. `ready` resolves once they are dressed; until then nobody is there.
 */
export function character({ who = 'producer', habit = 'stand', height, low = false, holds = null, room = null, roams = false, outfit = null, seed = made.length } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(); group.name = `Person_${who}`; group.add(body); group.userData.who = who;
  let mixer = null, bones = null, actions = null, current = null, base = [], sex = 'f', info = null, gait = null, stride = null, doing = habit, walked = seed * .37, last = null, clock = seed * 1.7, swap = 6 + seed % 5, wave = 0, waveIn = -1, smile = 0, gaze = 0, gazeUp = 0, turn = 0, nextBlink = 1 + seed % 4, near = false, skip = 0, nod = 0; const loose = [];
  const still = matchMedia?.('(prefers-reduced-motion: reduce)');
  const play = (name, fade = .5, once = false) => { const next = actions.get(name); if (!next || next === current) return; next.reset(); next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); next.clampWhenFinished = once; next.enabled = true; next.setEffectiveWeight(1); if (current) current.crossFadeTo(next.play(), fade, false); else next.play(); current = next; };
  const rest = () => base[Math.floor(clock / 23) % base.length];

  const ready = joinLine(group, async () => {
    const { people, clips } = await about(); info = people[who]; sex = info.sex;
    const [model, moves, { body: skin, strands, ends }] = await Promise.all([once(`model-${who}`, () => loader.loadAsync(`${HOME}${who}.glb`)), motion(sex), surface(who, low, info.hair, outfit)]);
    const figure = clone(model.scene); figure.traverse(o => { if (!o.isSkinnedMesh) return; const hair = o.material.name === 'hair'; o.material = hair ? strands : skin; o.name = `Person_${who}_${hair ? 'hair' : 'body'}`; o.castShadow = o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.35); });
    if (ends) { const cut = []; figure.traverse(o => { if (o.isSkinnedMesh && o.material === strands) cut.push(o); }); for (const mesh of cut) { const soft = mesh.clone(); soft.material = ends; soft.castShadow = false; soft.renderOrder = 1; soft.userData.skipMirror = true; loose.push(soft); mesh.parent.add(soft); soft.bind(mesh.skeleton, mesh.bindMatrix); } }
    figure.scale.setScalar(height ? height / info.height : 1); body.add(figure);
    bones = {}; figure.traverse(o => { if (o.isBone) bones[o.name.replace('Bip01_', '')] = o; }); for (const name of [...Object.keys(BLINK), ...Object.keys(SMILE)]) if (bones[name]) bones[name].userData.rest = bones[name].position.clone();
    mixer = new THREE.AnimationMixer(figure); actions = new Map(); const wanted = HABITS[habit], walks = roams || /walk|stride/.test(habit), names = new Set([...wanted[sex], ...(wanted.near ? [wanted.near[sex]] : []), ...(habit === 'sit' && !roams ? [] : [`${sex}Wave`]), ...(walks ? [`${sex}Idle`] : []), ...(roams ? [`${sex}Walk`, `${sex}Rest`, `${sex}Talk`] : [])]), phone = holds === 'phone' && moves.has(`${sex}Call`);
    for (const name of names) if (moves.has(name)) actions.set(name, mixer.clipAction(phone ? part(moves.get(name), false) : moves.get(name))); if (phone) mixer.clipAction(part(moves.get(`${sex}Call`), true)).play();
    base = HABITS[doing][sex]; gait = walks ? /walk|stride/.test(habit) ? wanted[sex][0] : `${sex}Walk` : null; stride = gait ? { length: clips[gait].stride * figure.scale.x, seconds: clips[gait].seconds } : null;
    play(base[0], 0); if (base[0] !== gait) current.time = (seed * 2.31) % clips[base[0]].seconds; if (holds) hold(bones, holds); mixer.update(0); return api;
  });

  // The mixer only writes a joint again when its clip has moved it, so what was added last frame is taken off first, or eyes and necks would creep round.
  const turned = ['Neck', 'Head', 'LEye', 'REye'], clean = new Map(), advance = step => { for (const [bone, pose] of clean) bone.quaternion.copy(pose); mixer.update(step); for (const name of turned) { const bone = bones[name]; if (!bone) continue; if (!clean.has(bone)) clean.set(bone, new THREE.Quaternion()); clean.get(bone).copy(bone.quaternion); } };
  /** Turns a joint about the person's own axes, whatever way the clip has left its parent. */
  const nudge = (bone, yaw, pitch) => { if (!bone) return; bone.parent.getWorldQuaternion(q1); group.getWorldQuaternion(q3); side.set(1, 0, 0).applyQuaternion(q3); q2.setFromAxisAngle(up, yaw).multiply(q3.setFromAxisAngle(side, -pitch)); bone.quaternion.premultiply(q1.clone().invert().multiply(q2).multiply(q1)); bone.updateMatrixWorld(true); };

  const api = {
    group, body, who, room, /** How far a joint has been turned away from its clip, for a check. */ strain: name => { const bone = bones?.[name]; return bone && clean.has(bone) ? bone.quaternion.angleTo(clean.get(bone)) : 0; }, ready, get seated() { return doing === 'sit'; }, /** Something else to do, once they are standing still. */ act(next) { if (next === doing || !HABITS[next]) return; doing = next; if (sex && actions) base = HABITS[doing][sex]; swap = clock + 14; }, get bones() { return bones; }, get waving() { return wave > 0 || waveIn >= 0; }, get near() { return near; },
    /** Waves back, a moment after being greeted. */
    hello(delay = .35) { if (!mixer || wave > 0 || waveIn >= 0) return; waveIn = delay; },
    /** `pace`: meters a second for someone walking. `visitor`: who they may notice. */
    update(time, paused = false, pace = 0, visitor = null) {
      const dt = last === null ? 0 : clamp(time - last, 0, .1); last = time; if (!mixer) return;
      const far = visitor ? Math.hypot(visitor.x - group.position.x, visitor.z - group.position.z) : 0; // rooms stand at the origin, so a place in one is a place in the world
      for (const mesh of loose) mesh.visible = far < 11; skip += dt; if (far > 26 && skip < .06) return; const step = skip; skip = 0; if (paused || still?.matches) return;
      clock += step; if (waveIn >= 0 && (waveIn -= step) < 0) if (holds || doing === 'sit') nod = 1.5; /* hands full: a look and a nod */ else if (actions.has(`${sex}Wave`)) { wave = Math.min(3.2, actions.get(`${sex}Wave`).getClip().duration - .25); play(`${sex}Wave`, .3, true); }
      if (wave > 0) { wave -= step; if (wave <= 0) play(stride && pace > .02 ? gait : base[0] === gait ? `${sex}Idle` : rest(), .45); }
      else if (stride && pace > .02) play(gait, .35);
      else if (base[0] === gait) play(`${sex}Idle`, .35);
      else if (current === actions.get(gait) || !base.some(name => current === actions.get(name)) && current !== actions.get(HABITS[doing].near?.[sex])) play(rest(), doing === 'sit' ? .9 : .45);
      else { near = far < 3.4; const habitNear = HABITS[doing].near?.[sex]; if (habitNear && near !== (current === actions.get(habitNear))) play(near ? habitNear : rest(), .7); else if (!near && clock > swap && base.length > 1) { swap = clock + 14; play(rest(), 1.1); } }
      if (stride && pace > .02) { walked += pace * step; actions.get(gait).time = (walked / stride.length * stride.seconds) % stride.seconds; }
      const running = stride && pace > .02 ? actions.get(gait) : null; if (running) running.timeScale = 0; advance(step); pose(step, far, visitor);
    },
  };
  function pose(dt, far, visitor) {
    nod = Math.max(0, nod - dt); const close = visitor && far < 7.5; let toYaw = 0, toPitch = 0;
    if (close || turn || gaze) {
      const heading = group.rotation.y; if (close) { toYaw = wrap(Math.atan2(visitor.x - group.position.x, visitor.z - group.position.z) - heading); toPitch = clamp(Math.atan2(1.58 - (group.position.y + (api.seated ? 1.2 : 1.62)), Math.max(.6, far)), -.35, .3); if (Math.abs(toYaw) > 1.75) { toYaw = 0; toPitch = 0; } }
      const wantTurn = wave > 0 ? clamp(toYaw, -1.2, 1.2) : 0; turn = dt ? damp(turn, wantTurn, 5, dt) : wantTurn; if (Math.abs(turn) < .001 && !wantTurn) turn = 0; body.rotation.y = turn;
      const wanted = clamp(toYaw - turn, -1.05, 1.05) * (close ? 1 : 0); gaze = dt ? damp(gaze, wanted, 3.4, dt) : wanted; gazeUp = dt ? damp(gazeUp, toPitch, 3.4, dt) : toPitch;
      if (Math.abs(gaze) > .004 || Math.abs(gazeUp) > .004) { body.updateMatrixWorld(true); nudge(bones.Neck, gaze * .34, gazeUp * .3); nudge(bones.Head, gaze * .48, gazeUp * .5 - (nod > 0 ? Math.sin(nod / 1.5 * Math.PI * 2) ** 2 * .2 : 0)); nudge(bones.LEye, gaze * .16, gazeUp * .2); nudge(bones.REye, gaze * .16, gazeUp * .2); }
    }
    if (far > 14) return; // a face is a few pixels beyond that
    smile = dt ? damp(smile, wave > 0 || nod > 0 ? .8 : close && far < 4.2 ? .5 : .08, 3, dt) : .2; if (clock > nextBlink + .2) nextBlink = clock + 1.9 + (Math.sin(clock * 7.3 + seed) * .5 + .5) * 3.4; const t = (clock - nextBlink) / .2, shut = t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI);
    for (const name of new Set([...Object.keys(BLINK), ...Object.keys(SMILE)])) { const bone = bones[name]; if (!bone) continue; const b = BLINK[name], s = SMILE[name], at = bone.userData.rest; v1.set(0, 0, 0); if (b) v1.add(v2.fromArray(b).multiplyScalar(shut)); if (s) v1.add(v2.fromArray(s).multiplyScalar(smile)); bone.position.copy(at).add(v1); }
  }
  made.push(api); return api;
}

/** Fetches what every person needs before the first of them is asked for. */
export const preloadCharacters = () => Promise.all([about(), motion('f'), motion('m')]);

/** The nearest person along a line of sight, within reach of a greeting. */
export function personOnRay(list, ray, visitor, reach = 7) {
  let best = null, nearest = Infinity; for (const person of list) {
    if (!person.bones || !person.group.visible) continue; const at = person.group.position, away = Math.hypot(at.x - visitor.x, at.z - visitor.z); if (away > reach || away > nearest) continue;
    v1.set(at.x, at.y + .15, at.z); v2.set(at.x, at.y + 1.75, at.z); if (ray.distanceSqToSegment(v1, v2) < .085) { best = person; nearest = away; }
  } return best;
}
