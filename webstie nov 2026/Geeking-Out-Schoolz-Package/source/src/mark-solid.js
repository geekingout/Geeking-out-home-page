import * as THREE from 'three';

/** The GO mark as solid letters, `height` tall, centered and facing +z: the same outline brand.js strokes on a canvas. */
export function solidMark(height, depth, { bevel = .012, curve = 48 } = {}) {
  const k = height / 30, gap = .698, low = Math.asin(3 / 9), g = new THREE.Shape(), o = new THREE.Shape(), hole = new THREE.Path();
  g.absarc(0, 0, 15, gap, Math.PI * 2, false); g.lineTo(15, 3); g.lineTo(2, 3); g.lineTo(2, -3); g.lineTo(9 * Math.cos(low), -3); g.absarc(0, 0, 9, Math.PI * 2 - low, gap, true); g.closePath();
  o.absarc(32, 0, 15, 0, Math.PI * 2, false); hole.absarc(32, 0, 9, 0, Math.PI * 2, true); o.holes.push(hole);
  const solid = shape => new THREE.ExtrudeGeometry(shape, { depth: depth / k, bevelEnabled: bevel > 0, bevelSize: bevel / k, bevelThickness: bevel / k, bevelOffset: -bevel / k, bevelSegments: 2, curveSegments: curve }).translate(-16, 0, -depth / k / 2).scale(k, k, k);
  return { g: solid(g), o: solid(o) };
}
