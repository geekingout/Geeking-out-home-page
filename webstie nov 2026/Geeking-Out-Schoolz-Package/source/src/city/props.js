import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HYDRANTS, CANS, BENCHES, CAFE, PLANTERS, UTILITY, PARKED, STREET, E85, BOARDS, SHRUBS, laneZ } from './plan.js';

/** Scanned street furniture (Poly Haven, CC0): one file, each model drawn once however many stand on the street. */
export function loadProps(scene, { low = false } = {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loader.loadAsync('/city/props.glb').then(gltf => {
    gltf.scene.updateMatrixWorld(true); const place = new THREE.Object3D(), stood = [];
    function stand(name, spots, { cast = true } = {}) {
      const source = gltf.scene.getObjectByName(`prop_${name}`); if (!source || !spots.length) return;
      const cells = new Map(); for (const spot of spots) { const cell = `${Math.floor(spot[0] / 45)}|${Math.floor(spot[1] / 45)}`; if (!cells.has(cell)) cells.set(cell, []); cells.get(cell).push(spot); }
      source.traverse(node => { if (!node.isMesh) return; const material = node.material; material.name = `City_${material.name}`; if (material.map) material.map.anisotropy = 4;
        for (const list of cells.values()) { const mesh = new THREE.InstancedMesh(node.geometry, material, list.length); list.forEach(([x, z, turn = 0, y = 0, scale = 1], i) => { place.position.set(x, y, z); place.rotation.set(0, turn, 0); place.scale.setScalar(scale); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix.clone().multiply(node.matrixWorld)); }); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.name = `Prop_${name}`; mesh.computeBoundingSphere(); scene.add(mesh); stood.push(mesh); } });
    }
    stand('hydrant', HYDRANTS.map(([x, z], i) => [x, z, i * 1.7]));
    stand('can', CANS.map(([x, z], i) => [x, z, i * .9]));
    stand('bag', CANS.slice(0, 4).flatMap(([x, z], i) => [[x + .75, z + .05, i], ...(i % 2 ? [] : [[x + 1.25, z - .12, i + 2]])]));
    stand('bench', BENCHES.map(([x, z, turn]) => [x, z, turn]));
    stand('cafe', CAFE.map(([x, z], i) => [x, z, i * .5 - .4]));
    stand('planter', PLANTERS.map(([x, z]) => [x, z, 0])); stand('shrub', PLANTERS.flatMap(([x, z]) => [[x - .15, z, 0, .24, .62], [x + .2, z, 2.4, .24, .55]]).concat(SHRUBS));
    stand('utility', UTILITY);
    stand('manhole', [[-22, STREET.eastbound, 0, STREET.roadY - .018], [4, STREET.westbound, 1, STREET.roadY - .018], [24, STREET.eastbound + .3, 2, STREET.roadY - .018], [39, 12.4, 0, STREET.roadY - .018], [66, STREET.westbound, 1, STREET.roadY - .018], [88, STREET.eastbound, 0, STREET.roadY - .018], [39, -8, 0, STREET.roadY - .018], [-39, 12, 1, STREET.roadY - .018], [-24, E85.westbound, 0, STREET.roadY - .018], [14, E85.eastbound + .2, 2, STREET.roadY - .018], [62, E85.eastbound, 1, STREET.roadY - .018], [84, E85.westbound, 0, STREET.roadY - .018], [39, 46, 1, STREET.roadY - .018], [-39, 90, 0, STREET.roadY - .018]], { cast: false });
    stand('tarpcar', PARKED.filter(p => p[2] === 'tarp').map(([x, lane, , , street]) => [x, laneZ(lane, street), 0, STREET.roadY]));
    // Sandwich boards outside the places that would have one.
    stand('board', BOARDS);
    if (!low) stand('houseplant', [[-29.2, .7, 0], [17.6, .8, 1.4], [-6.3, .62, .6], [6.3, .62, 2.3]]);
    return stood;
  });
}
