import * as THREE from "three";
import { createConcreteMaterial, createBrushedMetalMaterial, createDarkWoodMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

export function buildWarehouse() {
  const root = new THREE.Group();
  root.name = "warehouse";

  const floorMat = createConcreteMaterial({ color: "#23252a", repeat: [8, 8] });
  const wallMat = createConcreteMaterial({ color: "#2b2e34", repeat: [5, 3] });
  const steelMat = createBrushedMetalMaterial({ color: "#3b424c", roughness: 0.42 });
  const crateMat = createDarkWoodMaterial({ color: "#4c3824" });

  addMesh(root, new THREE.PlaneGeometry(24, 28), floorMat, [0, 0, -4], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(24, 7.5), wallMat, [0, 3.75, -16]);
  addMesh(root, new THREE.PlaneGeometry(28, 7.5), wallMat, [-9.5, 3.75, -4], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(28, 7.5), wallMat, [9.5, 3.75, -4], [0, -Math.PI / 2, 0]);

  // Steel I-beam columns & roof trusses
  const cols = [];
  const trusses = [];
  for (let i = 0; i < 5; i++) {
    const z = 3.0 - i * 4.5;
    cols.push({ pos: [-7.5, 3.5, z] }, { pos: [7.5, 3.5, z] });
    trusses.push({ pos: [0, 6.8, z] });
  }
  addInstanced(root, new THREE.BoxGeometry(0.32, 7.0, 0.32), steelMat, cols);
  addInstanced(root, new THREE.BoxGeometry(16.0, 0.36, 0.28), steelMat, trusses);

  // Pallet rack bays & wooden crates
  const crates = [];
  for (const side of [-1, 1]) {
    const rx = side * 4.2;
    addMesh(root, new THREE.BoxGeometry(1.4, 3.6, 12.0), steelMat, [rx, 1.8, -5.0]);
    for (let z = -10; z <= 0; z += 2.2) {
      crates.push({ pos: [rx, 0.52, z], scale: [1.1, 0.95, 1.1] });
      crates.push({ pos: [rx, 2.2, z], scale: [1.0, 0.85, 1.05], rot: [0, 0.08 * side, 0] });
    }
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), crateMat, crates);

  // High clerestory volumetric shafts
  for (const [x, z, col] of [[-1.5, -2.5, "#8db4db"], [1.2, -7.5, "#D02102"]]) {
    const cone = createVolumetricCone({ topRadius: 0.35, bottomRadius: 2.3, height: 6.4, color: col, opacity: 0.12 });
    cone.position.set(x, 6.5, z);
    cone.rotation.z = 0.18;
    root.add(cone);
  }

  return {
    root,
    lightingPreset: "undergroundCorridor",
    bounds: { minX: -6.8, maxX: 6.8, minY: 0.4, maxY: 6.2, minZ: -14.5, maxZ: 7.0 },
    update() {},
  };
}
