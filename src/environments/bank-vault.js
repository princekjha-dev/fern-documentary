import * as THREE from "three";
import { createConcreteMaterial, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

export function buildBankVault() {
  const root = new THREE.Group();
  root.name = "bank-vault";

  const floorMat = createConcreteMaterial({ color: "#262a30", repeat: [4, 4], roughness: 0.55 });
  const wallMat = createConcreteMaterial({ color: "#32373f", repeat: [4, 2] });
  const steelMat = createBrushedMetalMaterial({ color: "#687684", roughness: 0.3, metalness: 0.88 });
  const darkSteelMat = createBrushedMetalMaterial({ color: "#252b33", roughness: 0.38, metalness: 0.82 });
  const brassMat = createBrushedMetalMaterial({ color: "#b68b44", roughness: 0.35, metalness: 0.85 });

  addMesh(root, new THREE.PlaneGeometry(14, 14), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(14, 4.8), wallMat, [0, 2.4, -4.0]);
  addMesh(root, new THREE.PlaneGeometry(14, 4.8), wallMat, [-4.8, 2.4, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(14, 4.8), wallMat, [4.8, 2.4, 0], [0, -Math.PI / 2, 0]);

  // Heavy circular steel vault door + locking bolts + wheel
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 1.55, -3.75);
  addMesh(doorGroup, new THREE.CylinderGeometry(1.45, 1.45, 0.34, 40), darkSteelMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(doorGroup, new THREE.CylinderGeometry(1.24, 1.24, 0.38, 36), steelMat, [0, 0, 0.04], [Math.PI / 2, 0, 0]);
  addMesh(doorGroup, new THREE.TorusGeometry(0.42, 0.035, 12, 28), brassMat, [0.24, 0, 0.28]);
  addMesh(doorGroup, new THREE.BoxGeometry(0.84, 0.04, 0.04), brassMat, [0.24, 0, 0.28]);
  addMesh(doorGroup, new THREE.BoxGeometry(0.04, 0.84, 0.04), brassMat, [0.24, 0, 0.28]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(doorGroup, new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), steelMat, [Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0.05], [0, 0, a]);
  }
  root.add(doorGroup);

  // Safety deposit box banks on side walls
  const boxTransforms = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 8; col++) {
        boxTransforms.push({ pos: [side * 4.55, 0.45 + row * 0.38, -3.0 + col * 0.72] });
      }
    }
  }
  addInstanced(root, new THREE.BoxGeometry(0.35, 0.32, 0.64), steelMat, boxTransforms);

  // Red security laser tripwire across corridor
  const laserMat = new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false });
  addMesh(root, new THREE.CylinderGeometry(0.008, 0.008, 8.8, 8), laserMat, [0, 0.92, -1.2], [0, 0, Math.PI / 2], false);
  const cone = createVolumetricCone({ topRadius: 0.14, bottomRadius: 1.7, height: 3.6, color: "#80b4e8", opacity: 0.11 });
  cone.position.set(0, 3.8, -2.5);
  root.add(cone);

  return {
    root,
    lightingPreset: "vaultSecurity",
    bounds: { minX: -4.0, maxX: 4.0, minY: 0.35, maxY: 4.0, minZ: -3.1, maxZ: 4.8 },
    update() {},
  };
}
