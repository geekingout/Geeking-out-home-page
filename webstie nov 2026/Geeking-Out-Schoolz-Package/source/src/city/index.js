import * as THREE from 'three';
import { createMaterials, shared } from './materials.js';
import { createBatch, box } from './batch.js';
import { createStreets } from './streets.js';
import { createBuildings } from './buildings.js';
import { createGroundLight } from './ground-light.js';
import { createTrees } from './trees.js';
import { createVehicles } from './vehicles.js';
import { createPeople } from './people.js';
import { loadProps } from './props.js';
import { createPark } from './park.js';
import { createYard } from './yard.js';
import { createHide } from './hide.js';

/** Four walkable blocks around the shops, plus the avenues and skyline that frame them. */
export function createCity(scene, { low = false, shadowMaterial } = {}) {
  const { M, ready } = createMaterials({ low });
  const batch = createBatch(scene);
  const streets = createStreets(scene, batch, M, { low });
  const buildings = createBuildings(scene, batch, M, { low });
  const trees = createTrees(scene, batch, M, { low }); trees.pits(box);
  createPark(scene, batch, M, { low, solids: buildings.solids }); createYard(scene, batch, M, { low, buildings });
  const hide = createHide(); hide.add(batch.flush('City')); hide.add(buildings.finish()); hide.add(trees.planted);
  const vehicles = createVehicles(scene, { low, signals: streets.state, hide }), people = createPeople(scene, { low, shadowMaterial });
  const groundLight = createGroundLight(scene, { lamps: streets.lampHeads, spill: buildings.spill, sconces: buildings.glow, low });
  const loads = [ready, trees.ready, vehicles.ready, loadProps(scene, { low }).then(stood => hide.add(stood))];
  let night = 0;
  function setNight(value) {
    night = shared.night.value = value;
    M.lampGlow.emissiveIntensity = .35 + value * 7; M.subwayGlobe.emissiveIntensity = .15 + value * 1.6;
    for (const sign of buildings.signs) if (sign.neon) sign.material.color.setScalar(.55 + value * 1.9); else sign.material.emissiveIntensity = sign.day + (sign.night - sign.day) * value;
    groundLight.setNight(value); vehicles.setNight(value); streets.update(0, value);
  }
  setNight(0);
  return {
    M, setNight, loads, people: people.list, get walkers() { return people.rects; }, traffic: vehicles.rects, solids: buildings.solids, lampHeads: streets.lampHeads, signals: streets.state, hide,
    update(time, paused, camera, me = camera?.position, inWay = me ? [me] : []) { shared.time.value = time; const visitor = camera?.position; if (!paused) { streets.update(time, night); vehicles.update(time, camera, inWay); } people.update(time, paused, me); groundLight.update(visitor); },
  };
}
