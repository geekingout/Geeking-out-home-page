import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { createGuideBot } from './guide-bot.js';

// Realistically textured adult humans from Amazon's Sumerian Hosts collection.
// Geometry, facial rig, UVs, photographic skin/fabric maps, and original PBR maps
// are retained. See public/models/STAFF-ASSET-LICENSE.txt (CC BY-SA 4.0).
// The .glb files are compressed (2026-11-16, 12 MB → 3.7 MB, 7.6 → 2.6 MB on
// the wire): textures resized to ≤1024px and re-encoded as WebP, redundant
// animation keys resampled away, geometry and animation meshopt-compressed —
// hence the decoder. Re-run with @gltf-transform/cli resize → webp →
// resample → meshopt after replacing a model.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const sources = new Map();
const modelUrls = {
  cristine: '/models/staff-real-cristine.glb',
  jay: '/models/staff-real-jay.glb',
  preston: '/models/staff-real-preston.glb',
};
let pedestrianCount = 0, coderCount = 0;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const target = (x, y, z) => new THREE.Vector3(x, y, z);

function loadSource(key) {
  if (!sources.has(key)) sources.set(key, Promise.all([
    loader.loadAsync(modelUrls[key]),
    fetch(`/models/walk-${key}.json`).then(response => { if (!response.ok) throw new Error(`Walk motion HTTP ${response.status}`); return response.json(); }),
  ]).then(([gltf, motion]) => ({ ...gltf, walkingMotion: motion })));
  return sources.get(key);
}
export function preloadCharacters() {
  return Promise.all(Object.keys(modelUrls).map(loadSource));
}
function localPosition(bone, frame, out) {
  bone.getWorldPosition(out);
  return frame.worldToLocal(out);
}
function pointJoint(bone, child, to, frame) {
  if (!bone || !child || !bone.parent) return;
  bone.getWorldPosition(v1); child.getWorldPosition(v2);
  v2.sub(v1).normalize(); frame.localToWorld(v3.copy(to)); v3.sub(v1).normalize();
  if (!Number.isFinite(v2.x + v3.x) || v2.lengthSq() < .5 || v3.lengthSq() < .5) return;
  q1.setFromUnitVectors(v2, v3); bone.getWorldQuaternion(q2); q1.multiply(q2);
  bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q1));
  bone.updateWorldMatrix(false, true);
}

export function character({ height = 1.78, role = 'staff', female = false, variant } = {}) {
  if (role === 'greeter') return createGuideBot();
  const group = new THREE.Group(), body = new THREE.Group();
  group.name = `Staff_${role}`; group.add(body);
  const leftArm = new THREE.Group(), rightArm = new THREE.Group();
  const leftLeg = new THREE.Group(), rightLeg = new THREE.Group();
  body.add(leftArm, rightArm, leftLeg, rightLeg); leftArm.visible = false;
  let kind = female ? 'cristine' : 'preston';
  if (role === 'board') kind = 'cristine';
  if (role === 'typing') kind = coderCount++ % 2 === 0 ? 'jay' : 'preston';
  if (role === 'walking') kind = 'jay';
  if (role === 'pedestrian') kind = ['cristine', 'jay', 'preston'][(variant ?? pedestrianCount++) % 3];
  if (typeof variant === 'string' && modelUrls[variant]) kind = variant;
  group.userData.assetReady = false; group.userData.assetKey = kind;
  let model = null, mixer = null, bones = {}, blink = null;
  let idleAction = null, walkAction = null, walkingMotion = null;
  let distanceTravelled = 0, walkWeight = 0, supportFoot = null;
  const footOffset = new THREE.Vector3(), lockedFoot = new THREE.Vector3();
  const priorWorldPosition = new THREE.Vector3(), priorWorldQuaternion = new THREE.Quaternion();
  let hadWorldPosition = false;
  const movingRole = role === 'walking' || role === 'pedestrian';
  let previousTime = null, previousPaused = false, blinkCountdown = 3.3;
  const phase = role === 'typing' ? 1.6 : 2.2;
  const startPhase = kind === 'jay' ? .31 : kind === 'preston' ? .67 : 0;

  function pose(time) {
    if (!model) return;
    group.updateWorldMatrix(true, true);
    // Standing staff keep the original, relaxed idle arm pose.
    // No perpetual wave or outstretched arm is layered over the human animation.
    if (role === 'typing') {
      // Matches the existing scene's -.28m seated offset with real bent limbs.
      body.position.y = -.08;
      pointJoint(bones.thighL, bones.kneeL, target(.12, 1.04, .42), body);
      pointJoint(bones.thighR, bones.kneeR, target(-.12, 1.04, .42), body);
      pointJoint(bones.kneeL, bones.footL, target(.14, .48, .46), body);
      pointJoint(bones.kneeR, bones.footR, target(-.14, .48, .46), body);
      // Seated people rest their original relaxed hands naturally at the lap.
      // Keep the source's wrists/fingers rather than imposing a flat typing reach.
    }
    // Walking comes from a complete, retargeted authored clip. No per-frame
    // reaching targets, artificial knee swings, or sine-driven body bob.

    group.updateWorldMatrix(true, true);
    if (bones.handL) {
      localPosition(bones.handL, body, leftArm.position);
      leftArm.position.y += .34; leftArm.position.z -= .1;
      leftArm.rotation.set(-.15, 0, 0); leftArm.visible = true;
    }
  }

  function groundContact(dt, cyclePhase, speed) {
    if (!movingRole) return;
    const worldPosition = group.getWorldPosition(new THREE.Vector3());
    const worldQuaternion = group.getWorldQuaternion(new THREE.Quaternion());
    const teleported = hadWorldPosition && (worldPosition.distanceTo(priorWorldPosition) > .6 || Math.abs(worldQuaternion.dot(priorWorldQuaternion)) < .98);
    priorWorldPosition.copy(worldPosition); priorWorldQuaternion.copy(worldQuaternion); hadWorldPosition = true;
    const halfPhase = (cyclePhase * 2) % 1;
    const side = cyclePhase < .5 ? 'L' : 'R';
    // Heel strike and toe-off remain free. During the central stance, pin the
    // source animation's planted ball of the foot in world space to avoid slide.
    const inStance = halfPhase > .20 && halfPhase < .92 && walkWeight > .92 && speed > .04 && !teleported;
    if (!inStance) {
      supportFoot = null;
      footOffset.multiplyScalar(Math.exp(-dt * 10));
    }
    body.position.set(footOffset.x, 0, footOffset.z);
    group.updateWorldMatrix(true, true);
    const contact = bones[`ball${side}`] || bones[`foot${side}`];
    if (inStance && contact) {
      const foot = contact.getWorldPosition(new THREE.Vector3());
      if (supportFoot !== side) { lockedFoot.copy(foot); supportFoot = side; }
      else {
        const correction = lockedFoot.clone().sub(foot); correction.y = 0;
        correction.applyQuaternion(worldQuaternion.clone().invert());
        footOffset.add(correction);
        // Bound offsets prevent accumulation across turns or a route reset.
        footOffset.clampLength(0, .14);
        body.position.set(footOffset.x, 0, footOffset.z);
        group.updateWorldMatrix(true, true);
      }
    }
    group.userData.locomotion = { speed, phase: cyclePhase, weight: walkWeight, support: supportFoot, correction: footOffset.length() };
  }

  const ready = loadSource(kind).then(gltf => {
    model = cloneSkeleton(gltf.scene); model.name = `Sumerian_${kind}`;
    const named = {};
    model.traverse(node => {
      if (node.name) named[node.name] = node;
      if (!node.isMesh) return;
      const prepare = original => {
        const material = original.clone();
        // Keep the source's skin, hair, textiles, normal and packed PBR maps.
        // Retain original tints: the source's transparent cornea is black, not
        // white. Whitening that layer washed out the irises and pupils.
        if (kind === 'cristine' && /pants_mat/.test(material.name)) material.color.set('#3d3b3d');
        material.envMapIntensity = .52;
        if (/eyes_outer/.test(material.name)) {
          material.color.copy(original.color); material.transparent = true;
          material.depthWrite = false; material.metalness = 0;
          material.roughness = .24; material.envMapIntensity = .20;
        }
        material.flatShading = false;
        if (!/eyes_outer|lense/.test(material.name)) material.metalness = Math.min(material.metalness, .12);
        for (const name of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (material[name]) material[name].anisotropy = 4;
        return material;
      };
      node.material = Array.isArray(node.material) ? node.material.map(prepare) : prepare(node.material);
      node.castShadow = true; node.receiveShadow = true;
      if (node.isSkinnedMesh) node.frustumCulled = false;
    });
    const bone = suffix => named[`chardef_${suffix}`] || null;
    bones = {
      upperL: bone('l_shoulder'), lowerL: bone('l_elbow'), handL: bone('l_wrist'),
      upperR: bone('r_shoulder'), lowerR: bone('r_elbow'), handR: bone('r_wrist'),
      thighL: bone('l_thigh'), kneeL: bone('l_knee'), footL: bone('l_ankle'), ballL: bone('l_ball'),
      thighR: bone('r_thigh'), kneeR: bone('r_knee'), footR: bone('r_ankle'), ballR: bone('r_ball'),
      torso: bone('c_spineD'), head: bone('c_neckB'),
    };
    mixer = new THREE.AnimationMixer(model);
    const idle = gltf.animations.find(clip => clip.name === 'stand_idle');
    if (idle) idleAction = mixer.clipAction(idle).play();
    // The official collection layers a per-person bind-pose offset additively
    // over shared adult animation. Preserve that setup for the actual anatomy.
    const sourceOffset = gltf.animations.find(clip => clip.name === 'bindpose_offset');
    if (sourceOffset) {
      const offset = sourceOffset.clone(); THREE.AnimationUtils.makeClipAdditive(offset);
      const still = THREE.AnimationUtils.subclip(offset, 'proportion-offset', 1, 2, 30);
      if (still.tracks.length) mixer.clipAction(still).play();
    }
    const sourceBlink = gltf.animations.find(clip => clip.name === 'blink_fast');
    if (sourceBlink) {
      const clip = sourceBlink.clone(); THREE.AnimationUtils.makeClipAdditive(clip);
      blink = mixer.clipAction(clip); blink.setLoop(THREE.LoopOnce, 1); blink.clampWhenFinished = false;
    }
    walkingMotion = gltf.walkingMotion;
    if (movingRole && walkingMotion?.clip) {
      walkAction = mixer.clipAction(THREE.AnimationClip.parse(walkingMotion.clip));
      walkAction.setEffectiveWeight(0).play();
      walkAction.paused = true; // time is advanced by actual distance, below.
    }
    mixer.setTime(movingRole ? walkingMotion.referencePoseTime : phase); model.updateMatrixWorld(true);
    model.traverse(node => { if (node.isSkinnedMesh) node.computeBoundingBox(); });
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
    const scale = height / size.y, center = box.getCenter(new THREE.Vector3());
    model.scale.setScalar(scale); model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    body.add(model);
    pose(phase); group.userData.assetReady = true; group.dispatchEvent({ type: 'staff-ready' });
    return model;
  }).catch(error => {
    group.userData.assetError = true; console.warn(`Staff character could not load: ${modelUrls[kind]}`, error); return null;
  });
  group.userData.ready = ready;
  return {
    group, body, leftArm, rightArm, leftLeg, rightLeg, role, ready,
    update(time, paused = false, actualSpeed = 0) {
      if (!model) { previousTime = time; previousPaused = paused; return; }
      const dt = previousTime === null ? 0 : Math.max(0, Math.min(.06, time - previousTime)); previousTime = time;
      if (!paused && !previousPaused && mixer) {
        const speed = movingRole && Number.isFinite(actualSpeed) ? Math.max(0, Math.min(2.5, actualSpeed)) : 0;
        const targetWeight = speed > .04 ? 1 : 0;
        walkWeight = THREE.MathUtils.lerp(walkWeight, targetWeight, 1 - Math.exp(-dt * 12));
        const cycleDistance = (walkingMotion?.cycleDistance || 1.35) * height / 1.78;
        distanceTravelled += speed * dt;
        const cyclePhase = (distanceTravelled / cycleDistance + startPhase) % 1;
        if (walkAction) {
          walkAction.setEffectiveWeight(walkWeight);
          walkAction.time = cyclePhase * walkAction.getClip().duration;
          if (idleAction) {
            // The additive walk was calibrated on this exact relaxed reference;
            // freezing it keeps the source's independent idle sway from sliding feet.
            idleAction.paused = walkWeight > .005;
            if (idleAction.paused) idleAction.time = walkingMotion.referencePoseTime;
          }
        }
        mixer.update(dt * .75); blinkCountdown -= dt;
        if (blink && blinkCountdown <= 0) { blink.reset().play(); blinkCountdown = 3.3 + (kind === 'jay' ? .8 : 1.4); }
        pose(time);
        groundContact(dt, cyclePhase, speed);
      }
      previousPaused = paused;
    },
  };
}
