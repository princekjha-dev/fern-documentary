import * as THREE from "three";
import { createDarkWoodMaterial, createConcreteMaterial, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

export function buildResidentialInterior() {
  const root = new THREE.Group();
  root.name = "residential-interior";

  const woodFloor = createDarkWoodMaterial({ color: "#2b1d14", repeat: [4, 4] });
  const wallMat = createConcreteMaterial({ color: "#2a2b30", repeat: [3, 2], roughness: 0.9 });
  const darkWood = createDarkWoodMaterial({ color: "#1d1410" });
  const metalMat = createBrushedMetalMaterial({ color: "#32363e", roughness: 0.4 });

  addMesh(root, new THREE.PlaneGeometry(11, 11), woodFloor, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(11, 3.8), wallMat, [0, 1.9, -3.0]);
  addMesh(root, new THREE.PlaneGeometry(11, 3.8), wallMat, [-3.8, 1.9, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(11, 3.8), wallMat, [3.8, 1.9, 0], [0, -Math.PI / 2, 0]);

  // Doorway frame + partially open apartment door
  addMesh(root, new THREE.BoxGeometry(1.1, 2.25, 0.14), darkWood, [-1.4, 1.125, -2.92]);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.90, 0, -2.86);
  doorPivot.rotation.y = 0.42;
  addMesh(doorPivot, new THREE.BoxGeometry(0.96, 2.16, 0.05), darkWood, [0.48, 1.08, 0]);
  addMesh(doorPivot, new THREE.SphereGeometry(0.032, 10, 10), metalMat, [0.86, 1.02, 0.05]);
  root.add(doorPivot);

  // Moonlight window on left wall
  const moonGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.6),
    new THREE.MeshBasicMaterial({ color: "#314d75", toneMapped: false })
  );
  moonGlow.position.set(-3.76, 1.8, -0.4);
  moonGlow.rotation.y = Math.PI / 2;
  root.add(moonGlow);

  // Side table + amber floor lamp + armchair + bookshelf
  addMesh(root, new THREE.BoxGeometry(0.65, 0.55, 0.55), darkWood, [1.8, 0.275, -2.2]);
  addMesh(root, new THREE.CylinderGeometry(0.02, 0.02, 1.45, 10), metalMat, [2.5, 0.725, -2.3]);
  addMesh(root, new THREE.CylinderGeometry(0.16, 0.22, 0.26, 16), new THREE.MeshStandardMaterial({ color: "#d8b482", emissive: "#b8742a", emissiveIntensity: 0.7, roughness: 0.9 }), [2.5, 1.52, -2.3]);
  const cone = createVolumetricCone({ topRadius: 0.14, bottomRadius: 1.1, height: 1.6, color: "#D9822B", opacity: 0.14 });
  cone.position.set(2.5, 1.45, -2.3);
  root.add(cone);

  // Bookshelf with instanced books
  addMesh(root, new THREE.BoxGeometry(1.2, 2.1, 0.36), darkWood, [0.6, 1.05, -2.75]);
  const books = [];
  for (let s = 0; s < 4; s++) {
    for (let b = 0; b < 7; b++) {
      books.push({ pos: [0.15 + b * 0.13, 0.45 + s * 0.44, -2.72], scale: [0.07, 0.26, 0.22] });
    }
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), wallMat, books);

  return {
    root,
    lightingPreset: "corporateDusk",
    bounds: { minX: -3.2, maxX: 3.2, minY: 0.35, maxY: 3.4, minZ: -2.5, maxZ: 4.5 },
    update(t) {
      doorPivot.rotation.y = 0.35 + Math.sin(t * 0.45) * 0.12;
    },
  };
}
