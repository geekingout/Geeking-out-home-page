import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// A bright, compact hover companion. Its open-eye icon and smile are deliberately
// nonhuman: no optical lenses, pupils, teeth or dark visor. The assembly faces +Z.
export function createGuideBot() {
  const group = new THREE.Group();
  group.name = 'GeekingOut_FriendlyHoverGuide';
  group.userData.assetReady = true;
  group.userData.assetKey = 'geekingout-guide-bot';
  const body = new THREE.Group();
  body.name = 'GuideBot_FloatingAssembly';
  const guideCenterY = 1.40;
  body.position.y = guideCenterY;
  body.scale.setScalar(.5);
  group.add(body);
  // Scale around the companion's own center, while the outer group's origin
  // stays on the ground for visitor-facing math, proximity and click raycasts.
  const assembly = new THREE.Group();
  assembly.name = 'GuideBot_CenteredHalfScaleModel';
  assembly.position.y = -1.45;
  body.add(assembly);

  const orange = new THREE.MeshPhysicalMaterial({
    name: 'GuideBot_BrandOrangeShell', color: '#ff5a1f',
    roughness: .40, metalness: 0, clearcoat: .28, clearcoatRoughness: .34,
  });
  const peach = new THREE.MeshPhysicalMaterial({
    name: 'GuideBot_SoftPeachShell', color: '#edcdb9',
    roughness: .56, metalness: 0, clearcoat: .10, clearcoatRoughness: .55,
  });
  const faceMaterial = new THREE.MeshStandardMaterial({
    name: 'GuideBot_FriendlyFaceSurface', color: '#f6dccb', roughness: .64, metalness: 0,
  });
  const expression = new THREE.MeshStandardMaterial({
    name: 'GuideBot_ExpressionGraphite', color: '#30343d', roughness: .62, metalness: 0,
  });
  const hoverAccent = new THREE.MeshStandardMaterial({
    name: 'GuideBot_SoftHoverAccent', color: '#ff5a1f',
    emissive: '#ff5a1f', emissiveIntensity: .13, roughness: .54, metalness: 0,
  });

  function rounded(name, size, position, material, radius, parent = assembly) {
    const [w, h, d] = size;
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 3, h / 3, d / 3)), material);
    mesh.name = name; mesh.position.set(...position);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  }
  function softOval(name, size, position, material, parent = assembly) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material);
    mesh.name = name; mesh.scale.set(...size); mesh.position.set(...position);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  }

  // Broad and softly rounded, rather than a tall industrial enclosure.
  rounded('GuideBot_OrangeOuterShell', [.80, .58, .48], [0, 1.45, 0], orange, .16);
  softOval('GuideBot_PeachLowerShell', [.29, .10, .20], [0, 1.18, 0], peach);
  softOval('GuideBot_HoverBase', [.19, .038, .145], [0, 1.105, 0], peach);
  softOval('GuideBot_HoverAccent', [.13, .014, .10], [0, 1.072, 0], hoverAccent);

  // An actual rounded panel preserves its wide corner radius at shallow depth.
  const width = .65, height = .365, radius = .115;
  const shape = new THREE.Shape();
  const x = -width / 2, y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
    depth: .018, bevelEnabled: true, bevelSegments: 3,
    bevelSize: .006, bevelThickness: .005, curveSegments: 18,
  }), faceMaterial);
  face.name = 'GuideBot_BroadPeachFace';
  face.position.set(0, 1.47, .239); face.receiveShadow = true; assembly.add(face);

  // Vertical open oval outlines, not pupils, squinting LEDs or flashing lights.
  const eyeGeometry = new THREE.TorusGeometry(.026, .0065, 10, 40);
  for (const [side, eyeX] of [['Left', -.135], ['Right', .135]]) {
    const eye = new THREE.Mesh(eyeGeometry, expression);
    eye.name = `GuideBot_${side}OpenEye`;
    eye.position.set(eyeX, 1.512, .272); eye.scale.set(1, 1.44, .72);
    assembly.add(eye);
  }
  const smileCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-.088, 1.406, .272),
    new THREE.Vector3(-.052, 1.346, .272),
    new THREE.Vector3(.052, 1.346, .272),
    new THREE.Vector3(.088, 1.406, .272),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 28, .0075, 10, false), expression);
  smile.name = 'GuideBot_SoftSmile'; assembly.add(smile);
  for (const smileX of [-.088, .088]) softOval('GuideBot_SmileRoundEnd', [.0075, .0075, .0075], [smileX, 1.406, .272], expression);

  // Rounded side fins make a soft greeting gesture without human arms or hands.
  const leftArm = new THREE.Group(), rightArm = new THREE.Group();
  leftArm.name = 'GuideBot_LeftFinAnchor'; leftArm.position.set(-.39, 1.37, -.015);
  rightArm.name = 'GuideBot_RightFinAnchor'; rightArm.position.set(.39, 1.37, -.015);
  assembly.add(leftArm, rightArm);
  softOval('GuideBot_LeftFin', [.075, .115, .085], [-.035, -.015, 0], peach, leftArm);
  softOval('GuideBot_RightFin', [.075, .115, .085], [.035, -.015, 0], peach, rightArm);
  const leftLeg = new THREE.Group(), rightLeg = new THREE.Group();
  leftLeg.name = 'GuideBot_LowerLeftAnchor'; rightLeg.name = 'GuideBot_LowerRightAnchor';
  leftLeg.visible = rightLeg.visible = false; assembly.add(leftLeg, rightLeg);

  // A small, real brand tile on the lower shell leaves the friendly face intact.
  rounded('GuideBot_LowerBrandTile', [.10, .10, .012], [0, 1.229, .238], orange, .012);
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const paint = () => {
      const context = canvas.getContext('2d'); context.clearRect(0, 0, 128, 128);
      context.textAlign = 'center'; context.textBaseline = 'middle';
      context.fillStyle = '#25252b'; context.font = '500 54px "IBM Plex Mono", monospace';
      context.fillText('g/', 64, 68);
    };
    paint();
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(.09, .09), new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, toneMapped:false}));
    brand.name = 'GuideBot_BrandGlyph'; brand.position.set(0, 1.229, .245); assembly.add(brand);
    document.fonts?.load('500 54px "IBM Plex Mono"').then(() => {paint(); map.needsUpdate = true;}).catch(() => {});
  }

  const ready = Promise.resolve(body);
  group.userData.ready = ready;
  let elapsed = 0, previousTime = null, wasPaused = false;
  return {
    group, body, leftArm, rightArm, leftLeg, rightLeg, role: 'greeter', ready,
    update(time, paused = false) {
      const dt = previousTime === null || !Number.isFinite(time) ? 0 : Math.max(0, Math.min(.1, time - previousTime));
      previousTime = time;
      if (!paused && !wasPaused) elapsed += dt;
      body.position.y = guideCenterY + Math.sin(elapsed * .74) * .009;
      body.rotation.z = Math.sin(elapsed * .43) * .006;
      leftArm.rotation.z = -.12 + Math.sin(elapsed * .82) * .035;
      rightArm.rotation.z = .21 + Math.sin(elapsed * .82 + .6) * .075;
      wasPaused = paused;
    },
  };
}
