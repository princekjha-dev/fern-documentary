import * as THREE from "three";
import { createConcreteMaterial, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

export function buildUndergroundCorridor() {
  const root = new THREE.Group();
  root.name = "underground-corridor";

  const floorMat = createConcreteMaterial({ color: "#1e2024", repeat: [3, 12] });
  const wallMat = createConcreteMaterial({ color: "#2b2e33", repeat: [6, 2] });
  const pipeMat = createBrushedMetalMaterial({ color: "#414852", roughness: 0.44 });
  const doorMat = createBrushedMetalMaterial({ color: "#252930", roughness: 0.36 });

  addMesh(root, new THREE.PlaneGeometry(3.6, 24), floorMat, [0, 0, -8], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(3.6, 24), wallMat, [0, 3.2, -8], [Math.PI / 2, 0, 0], false);
  addMesh(root, new THREE.PlaneGeometry(24, 3.2), wallMat, [-1.8, 1.6, -8], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(24, 3.2), wallMat, [1.8, 1.6, -8], [0, -Math.PI / 2, 0]);

  // Ribbed concrete tunnel frames + wall pipe runs
  const ribs = [];
  for (let i = 0; i < 9; i++) {
    const z = 2.0 - i * 2.4;
    ribs.push({ pos: [-1.72, 1.6, z], scale: [0.16, 3.2, 0.22] });
    ribs.push({ pos: [1.72, 1.6, z], scale: [0.16, 3.2, 0.22] });
    ribs.push({ pos: [0, 3.12, z], scale: [3.6, 0.16, 0.22] });
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), wallMat, ribs);
  addMesh(root, new THREE.CylinderGeometry(0.05, 0.05, 22, 10), pipeMat, [-1.62, 2.45, -8], [Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.CylinderGeometry(0.035, 0.035, 22, 10), pipeMat, [-1.62, 2.25, -8], [Math.PI / 2, 0, 0]);

  // Heavy blast door at far end
  addMesh(root, new THREE.BoxGeometry(1.8, 2.4, 0.18), doorMat, [0, 1.2, -19.2]);
  addMesh(root, new THREE.BoxGeometry(0.14, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false }), [0.7, 1.35, -19.08], [0, 0, 0], false);

  // Rhythmic bulkhead ceiling lights
  for (let i = 0; i < 5; i++) {
    const z = 0.8 - i * 4.4;
    const isRed = i === 4;
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.05, 0.14),
      new THREE.MeshBasicMaterial({ color: isRed ? "#D02102" : "#cfdbe6", toneMapped: false })
    );
    bulb.position.set(0, 3.04, z);
    root.add(bulb);
    const cone = createVolumetricCone({ topRadius: 0.14, bottomRadius: 1.3, height: 2.9, color: isRed ? "#D02102" : "#9db6cf", opacity: isRed ? 0.18 : 0.10 });
    cone.position.set(0, 3.0, z);
    root.add(cone);
  }

  return {
    root,
    lightingPreset: "undergroundCorridor",
    bounds: { minX: -1.45, maxX: 1.45, minY: 0.35, maxY: 2.9, minZ: -18.5, maxZ: 4.5 },
    update() {},
  };
}
