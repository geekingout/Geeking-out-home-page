import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createSky, LIGHTING } from './look.js';
import { shared } from './materials.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { STREET } from './plan.js';

/**
 * Everything between the scene and the screen: the sky, the sun that follows the visitor,
 * light captured from the street and from inside the shop, the wet road's reflection, and
 * the lens (occlusion, bloom, grade, vignette, grain). Phones get the grade alone.
 */
export function createPicture({ renderer, scene, camera, low, composed }) {
  const sky = createSky(); scene.add(sky.mesh); scene.background = null;
  scene.fog = new THREE.Fog('#b9cad8', 0, 175);
  const sun = new THREE.DirectionalLight('#ffffff', 3), reach = low ? 24 : 36, size = low ? 1024 : 4096;
  sun.castShadow = true; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 150 });
  sun.shadow.bias = -.0002; sun.shadow.normalBias = low ? .06 : .03; sun.shadow.radius = low ? 2 : 3; scene.add(sun, sun.target);
  const pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileCubemapShader();
  const skies = new Map(), loader = new THREE.TextureLoader();
  const skyTexture = name => { if (!skies.has(name)) skies.set(name, loader.loadAsync(`/city/surfaces/${name}${low ? '-2k' : ''}.webp`).then(map => { map.colorSpace = THREE.NoColorSpace; map.wrapS = THREE.RepeatWrapping; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; return map; })); return skies.get(name); };

  let look = LIGHTING.day, disposed = false;
  const direction = new THREE.Vector3(), snapped = new THREE.Vector3(1e9, 0, 0), right = new THREE.Vector3(), above = new THREE.Vector3(), aim = new THREE.Vector3();
  function followSun(force = false) {
    // The shadow map covers the stretch around the visitor, moved in whole texels so its edges never crawl.
    const texel = reach * 2 / size * 16; camera.getWorldDirection(aim); aim.y = 0; aim.normalize().multiplyScalar(reach * .42).add(camera.position); aim.y = 0;
    right.set(0, 1, 0).cross(direction).normalize(); above.copy(direction).cross(right).normalize();
    const a = Math.round(aim.dot(right) / texel) * texel, b = Math.round(aim.dot(above) / texel) * texel, c = aim.dot(direction);
    aim.copy(right).multiplyScalar(a).addScaledVector(above, b).addScaledVector(direction, c);
    if (!force && aim.distanceToSquared(snapped) < 1e-6) return; snapped.copy(aim); sun.target.position.copy(aim); sun.position.copy(aim).addScaledVector(direction, 70); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  }

  // ── Light probes ───────────────────────────────────────────────────────────
  // The street as it is drawn lights the street; the shop's own interior lights the shop.
  // Never under 128: three r181 blurs a smaller probe as if its texture were narrower than it is, and the light comes out black.
  const probeSize = low ? 128 : 256, cube = new THREE.WebGLCubeRenderTarget(probeSize, { type: THREE.HalfFloatType, generateMipmaps: false }), probe = new THREE.CubeCamera(.1, 400, cube); scene.add(probe); probe.coordinateSystem = renderer.coordinateSystem; probe.updateCoordinateSystem();
  // Each face is drawn like the picture itself (half float, 4 samples) and then copied into the cube, so
  // the graphics driver can reuse what it already built for the picture.
  const faceTarget = new THREE.WebGLRenderTarget(probeSize, probeSize, { type: THREE.HalfFloatType, samples: 4 }), copy = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { face: { value: faceTarget.texture } }, vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 at; uniform sampler2D face; void main(){ gl_FragColor = texture2D( face, at ); }', depthTest: false, depthWrite: false }));
  function drawFace(index) { api.lookFrom?.(probe.position); const target = renderer.getRenderTarget(); renderer.setRenderTarget(faceTarget); renderer.clear(); renderer.render(scene, probe.children[index]); renderer.setRenderTarget(cube, index); copy.render(renderer); renderer.setRenderTarget(target); }
  const captured = new Map(); // name → render target
  const passers = new Set(), lightPasser = material => { if (!captured.has('street')) return; material.envMap = scene.environment; material.envMapIntensity = look.environment * (look.night > 0 ? 3 : 1.25); };
  function capture(name, position) {
    const mirrorOn = shared.mirrorOn.value; shared.mirrorOn.value = 0; probe.position.copy(position); probe.updateMatrixWorld(); const autoUpdate = renderer.shadowMap.autoUpdate; renderer.shadowMap.needsUpdate = true;
    for (let face = 0; face < 6; face++) drawFace(face); renderer.shadowMap.autoUpdate = autoUpdate; shared.mirrorOn.value = mirrorOn;
    const next = pmrem.fromCubemap(cube.texture); captured.get(name)?.dispose(); captured.set(name, next); return next.texture;
  }
  const interiors = []; // {name, position, collect(add)}: everything inside a shop, asked again each time because people arrive late
  /** The sky alone, so the street probe sees surfaces that are already lit. Same size as the probes: a different one would mean different shaders. */
  function skyLight() {
    const bare = new THREE.Scene(); bare.add(sky.mesh); sky.mesh.scale.setScalar(50); const plate = new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(look.haze).multiplyScalar(.42) })); plate.position.y = -2; bare.add(plate);
    const first = pmrem.fromScene(bare, 0, .1, 400, { size: probeSize }); scene.add(sky.mesh); plate.geometry.dispose(); plate.material.dispose();
    return first;
  }
  // ── Arrivals ───────────────────────────────────────────────────────────────
  // The first time a material is drawn, the graphics driver stops to build it: about 50 ms each on a
  // machine that has never been here. Drawing the whole street at once would freeze the page for seconds,
  // so new things join a few materials per frame, streets and facades first, at the pace the machine shows
  // it can take. Once the driver has them cached everything is in within a few frames.
  const waiting = [], known = new WeakSet([sky.mesh]), probed = [], pixel = new Uint8Array(4); let batchSize = 3, coreLeft = 0;
  const CORE = /^City_(asphalt|sidewalk|curb|brick|stone|paint|room|shopRoom)|^Store_(black|steel|charcoal)|^(Schoolz|Staffy|Cafe)_front$/, NEXT = /^(City|Store|Schoolz|Staffy|Cafe)_(?!coupe)/;
  const rank = name => CORE.test(name) ? 2 : NEXT.test(name) ? 1 : 0;
  /** Takes in whatever was added to the scene since the last call. */
  function admit() {
    if (disposed) return; const groups = new Map(), first = !coreLeft && !admitted; admitted = true;
    scene.traverse(object => { if (known.has(object) || !(object.isMesh || object.isSprite || object.isPoints || object.isLine)) return; known.add(object); const material = Array.isArray(object.material) ? object.material[0] : object.material, key = `${material.uuid}${object.isInstancedMesh || ''}${object.isSkinnedMesh || ''}`; if (!groups.has(key)) groups.set(key, { material, objects: [], rank: rank(material.name), core: CORE.test(material.name) }); groups.get(key).objects.push([object, object.layers.mask]); object.layers.mask = 0; });
    for (const entry of groups.values()) { waiting.push(entry); if (first && entry.core) coreLeft++; } waiting.sort((a, b) => b.rank - a.rank);
    if (!scene.environment) scene.environment = skyLight().texture;
    // Hands every shader to the browser now, to be compiled side by side while the first frames are drawn.
    const target = renderer.getRenderTarget(); renderer.setRenderTarget(composer.renderTarget2); try { renderer.compile(scene, camera); } finally { renderer.setRenderTarget(target); }
    patience = performance.now() + 4000;
  }
  let admitted = false, patience = 0;
  function letIn() {
    const built = entry => performance.now() > patience || renderer.properties.get(entry.material).currentProgram?.isReady() !== false; let room = batchSize;
    for (let i = 0; i < waiting.length && room > 0;) { const entry = waiting[i]; if (!built(entry)) { i++; continue; } waiting.splice(i, 1); room--; if (entry.core && coreLeft) coreLeft--;
      entry.objects.forEach(([object, mask], k) => { object.layers.mask = mask; if (!k) { api.show?.(object); if (object.frustumCulled) { object.frustumCulled = false; probed.push(object); } } }); } // one of each is drawn even if it is out of view or behind a building, or it would stall the first time the visitor turns
    return batchSize - room;
  }
  // The very first capture is spread out, one cube face a frame: drawing a material for the first time is
  // slow on every graphics driver, and the visitor should be looking at the street while that happens.
  let warm = false, warming = null;
  function* warmUp() {
    followSun(true); for (const room of [{ position: new THREE.Vector3(1.5, 2.6, 11.5) }, ...interiors]) {
      probe.position.copy(room.position); probe.updateMatrixWorld();
      for (let face = 0; face < 6; face++) { drawFace(face); yield; }
    }
    warm = true; relight();
  }
  function relight() {
    if (disposed) return; if (!warm) { warming ||= warmUp(); return; } for (const material of passers) material.envMap = null;
    const first = skyLight();
    scene.environment = first.texture; scene.environmentIntensity = look.environment; for (const room of interiors) { room.materials = new Set(); room.collect(material => room.materials.add(material)); for (const material of room.materials) material.envMap = null; }
    followSun(true); scene.environment = capture('street', new THREE.Vector3(1.5, 2.6, 11.5)); first.dispose();
    // Whoever walks the street gets a little more of its light than the walls do: a face lost in the dark reads as a hole in the picture.
    for (const material of passers) lightPasser(material);
    for (const room of interiors) { api.enterRoom?.(room); const map = capture(room.name, room.position); api.enterRoom?.(null); for (const material of room.materials) { if (!material.envMap) material.needsUpdate = true; material.envMap = map; material.envMapIntensity = look.interior * (room.gain ?? 1) * (material.userData.envScale ??= material.envMapIntensity ?? 1); } }
  }

  // ── The wet road's reflection ──────────────────────────────────────────────
  const mirrorTarget = composed ? new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null, twin = new THREE.PerspectiveCamera();
  let mirrorAllowed = composed; const hiddenInMirror = [];
  const flip = new THREE.Vector3(), look3 = new THREE.Vector3(), rotation = new THREE.Matrix4(), clip = new THREE.Vector4(), plane = new THREE.Plane(), corner = new THREE.Vector4();
  function drawMirror() {
    const y = STREET.roadY; twin.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z);
    rotation.extractRotation(camera.matrixWorld); look3.set(0, 0, -1).applyMatrix4(rotation).add(camera.position); look3.y = 2 * y - look3.y; twin.up.set(0, 1, 0).applyMatrix4(rotation); twin.up.y *= -1; twin.lookAt(look3);
    twin.far = camera.far; twin.near = camera.near; twin.updateMatrixWorld(); twin.projectionMatrix.copy(camera.projectionMatrix);
    // Clip everything below the road with an oblique near plane (Lengyel).
    plane.set(flip.set(0, 1, 0), -y - .02).applyMatrix4(twin.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = twin.projectionMatrix.elements;
    corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(corner)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert();
    api.mirroring?.(true); hiddenInMirror.length = 0; scene.traverse(o => { if (o.visible && o.userData.skipMirror) { o.visible = false; hiddenInMirror.push(o); } });
    const auto = renderer.shadowMap.autoUpdate, target = renderer.getRenderTarget(); renderer.shadowMap.autoUpdate = false; shared.mirrorOn.value = 0; shared.mirror.value = null; renderer.setRenderTarget(mirrorTarget); renderer.clear(); renderer.render(scene, twin); renderer.setRenderTarget(target); renderer.shadowMap.autoUpdate = auto; shared.mirror.value = mirrorTarget.texture; for (const o of hiddenInMirror) o.visible = true; api.mirroring?.(false);
  }

  // ── Lens ───────────────────────────────────────────────────────────────────
  let composer = null, occlusion = null, bloom = null, output = null;
  const AO_BLEND = .9; let aoBlend = 0; // fades in once the street is lit
  {
    // Even without the lens effects the scene is drawn off-screen first: the light probes need
    // that version of every shader anyway, so drawing straight to the screen would build each one twice.
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, ...(composed ? { depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) } : {}) })); composer.addPass(new RenderPass(scene, camera));
    if (composed) {
    occlusion = new GTAOPass(scene, camera, 1, 1); occlusion.blendIntensity = AO_BLEND; occlusion.updateGtaoMaterial({ radius: .55, thickness: 1, distanceExponent: 1.5, samples: 12 }); occlusion.updatePdMaterial({ radius: 6, samples: 12 }); occlusion.setGBuffer(composer.renderTarget2.depthTexture); // occlusion reads the picture's own depth instead of drawing the street twice
    composer.addPass(occlusion);
    bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .3, .72, 1.15); composer.addPass(bloom);
    }
    output = new OutputPass(); output.material.uniforms.grain = output.uniforms.grain = { value: 0 }; output.material.uniforms.aspect = output.uniforms.aspect = { value: 1.6 };
    output.material.fragmentShader = output.material.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv; uniform float grain, aspect; float lensHash( vec2 p ){ p = fract( p * vec2( 443.897, 441.423 ) ); p += dot( p, p.yx + 19.19 ); return fract( ( p.x + p.y ) * p.x ); }')
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );', `vec2 lens = ( vUv - .5 ) * vec2( aspect, 1. ) / max( aspect, 1. ); float edge = dot( lens, lens );
        gl_FragColor = texture2D( tDiffuse, vUv ); gl_FragColor.r = texture2D( tDiffuse, vUv + ( vUv - .5 ) * edge * .0032 ).r; gl_FragColor.b = texture2D( tDiffuse, vUv - ( vUv - .5 ) * edge * .0032 ).b;
        gl_FragColor.rgb *= 1. - smoothstep( .06, .52, edge ) * .42;`)
      .replace(/\}\s*$/, 'float speck = lensHash( vUv * 917. + grain ) - .5; gl_FragColor.rgb += speck * .022 * ( 1. - gl_FragColor.g * .6 );\n}');
    composer.addPass(output);
  }

  function setTheme(day) {
    look = day ? LIGHTING.day : LIGHTING.dark; const u = sky.uniforms;
    u.gain.value = look.skyGain; u.tint.value.setRGB(...look.skyTint); u.turn.value = look.skyTurn; u.haze.value.set(look.haze); u.hazeHeight.value = look.hazeHeight; u.sun.value.set(...look.sun); u.glow.value.setRGB(...look.glow); u.stars.value = look.stars;
    direction.set(...look.sun).normalize(); sun.color.set(look.sunColor); sun.intensity = look.sunIntensity;
    scene.fog.color.set(look.fog); scene.fog.near = Math.atan2(look.sun[2], look.sun[0]); scene.fog.far = look.fogReach;
    shared.wet.value = look.night; if (bloom) bloom.strength = look.bloom;
    return skyTexture(look.sky).then(map => { if (!disposed && look.sky === (day ? LIGHTING.day : LIGHTING.dark).sky) { u.map.value = map; u.map.value.needsUpdate = true; } }).catch(error => console.warn('The sky could not load.', error));
  }

  const buffer = new THREE.Vector2(); let frame = 0, eye = 1;
  const api = {
    sky, sun, composer, occlusion, bloom, interiors, relight, admit, get presentable() { return admitted && coreLeft === 0; }, setTheme, get look() { return look; },
    /** The light inside a room, for someone who walks from one to the next. The street's own is the scene's. */
    lightIn(name) { const room = interiors.find(r => r.name === name), light = room && captured.get(name); return light ? { map: light.texture, intensity: look.interior * (room.gain ?? 1) } : { map: null, intensity: 1 }; },
    /** Someone's material out on the street. */
    lightOutside(material) { passers.add(material); lightPasser(material); },
    adapt: 1, // how far the eye has opened: the brick store is dimmer than the street
    quality: { aoOff: false, get mirror() { return mirrorAllowed; }, dropMirror() { mirrorAllowed = false; shared.mirrorOn.value = 0; } },
    resize(width, height) {
      renderer.getDrawingBufferSize(buffer); shared.screen.value.copy(buffer); if (!composer) return;
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(width, height); output.uniforms.aspect.value = width / height; if (!composed) return; occlusion.setSize(Math.ceil(width * .75), Math.ceil(height * .75)); bloom.setSize(Math.ceil(width * .5), Math.ceil(height * .5)); mirrorTarget.setSize(Math.ceil(buffer.x * .5), Math.ceil(buffer.y * .5)); shared.mirror.value = mirrorTarget.texture;
    },
    /** Occlusion shimmers on a moving camera, so it fades down while walking and back once the view settles. */
    render(dt, moving) {
      let unsettled = false; followSun(); frame++;
      eye += (this.adapt - eye) * Math.min(1, (dt || 1 / 60) * 2.2); if (Math.abs(this.adapt - eye) < .004) eye = this.adapt; renderer.toneMappingExposure = look.exposure * eye;
      if (low) renderer.shadowMap.autoUpdate = frame % 3 === 0;
      if (occlusion) { const target = this.quality.aoOff || !warm ? 0 : moving ? AO_BLEND * .55 : AO_BLEND; aoBlend += (target - aoBlend) * Math.min(1, (dt || 1 / 60) * 4); if (Math.abs(target - aoBlend) < .005) aoBlend = target; occlusion.blendIntensity = aoBlend; occlusion.enabled = aoBlend > .005; unsettled = aoBlend !== target; output.uniforms.grain.value = (frame % 61) / 61; }
      const wet = mirrorAllowed && look.night > 0 && camera.position.y > STREET.roadY; if (wet) { drawMirror(); shared.mirrorOn.value = 1; } else shared.mirrorOn.value = 0;
      composer.readBuffer = composer.renderTarget2; composer.writeBuffer = composer.renderTarget1; // passes switched off leave these swapped, and occlusion reads renderTarget2's depth
      const joined = waiting.length ? letIn() : 0, start = performance.now(); composer.render(dt);
      if (joined) { const gl = renderer.getContext(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); const took = performance.now() - start; batchSize = Math.max(1, Math.min(400, batchSize * 3, Math.round(80 / Math.max(.1, took / joined)))); for (const object of probed.splice(0)) object.frustumCulled = true; }
      if (waiting.length) unsettled = true; else if (warming) { if (warming.next().done) warming = null; unsettled = true; }
      return unsettled || eye !== this.adapt;
    },
    dispose() { disposed = true; for (const target of captured.values()) target.dispose(); for (const promise of skies.values()) promise.then(map => map.dispose()).catch(() => {}); cube.dispose(); faceTarget.dispose(); copy.dispose(); pmrem.dispose(); mirrorTarget?.dispose(); occlusion?.dispose(); bloom?.dispose(); output?.dispose(); composer?.dispose(); },
  };
  return api;
}
