import * as THREE from "three";
import { createWetAsphaltMaterial, createConcreteMaterial, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

export function buildCityStreetNight() {
  const root = new THREE.Group();
  root.name = "city-street-night";

  const asphaltMat = createWetAsphaltMaterial([8, 12]);
  const concreteMat = createConcreteMaterial({ color: "#323741", repeat: [4, 4] });
  const facadeMat = createConcreteMaterial({ color: "#272c36", repeat: [3, 6] });
  const poleMat = createBrushedMetalMaterial({ color: "#222730", roughness: 0.42 });

  // Road + raised sidewalks + crosswalk
  addMesh(root, new THREE.PlaneGeometry(20, 44), asphaltMat, [0, 0, -12], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.BoxGeometry(5.0, 0.16, 44), concreteMat, [-6.2, 0.08, -12]);
  addMesh(root, new THREE.BoxGeometry(5.0, 0.16, 44), concreteMat, [6.2, 0.08, -12]);

  const stripes = [];
  for (let i = 0; i < 12; i++) {
    stripes.push({ pos: [0, 0.008, 4 - i * 3.2], scale: [0.14, 0.01, 1.4] });
  }
  for (let x = -2.8; x <= 2.8; x += 0.9) {
    stripes.push({ pos: [x, 0.008, -3.5], scale: [0.42, 0.01, 2.0] });
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#aeb2ba", roughness: 0.78 }), stripes, false);

  // Dawn/night sky backdrop
  addMesh(root, new THREE.PlaneGeometry(60, 26), new THREE.MeshBasicMaterial({ color: "#131e33", toneMapped: false }), [0, 12, -32], [0, 0, 0], false);

  // Urban building facades on both sides + warm & cool lit office windows
  const buildings = [];
  const winGlows = [];
  for (let i = 0; i < 6; i++) {
    const z = 2 - i * 5.8;
    const hL = 9 + (i % 3) * 2.5;
    const hR = 10 + ((i + 1) % 3) * 2.2;
    buildings.push({ pos: [-7.8, hL / 2, z], scale: [4.8, hL, 5.4] });
    buildings.push({ pos: [7.8, hR / 2, z], scale: [4.8, hR, 5.4] });
    for (let wy = 2.2; wy < 7.2; wy += 1.9) {
      winGlows.push({ pos: [-5.36, wy, z + ((i % 2) ? 0.9 : -0.9)], scale: [0.05, 1.0, 0.75], color: "#cfa064" });
      winGlows.push({ pos: [5.36, wy, z - ((i % 2) ? 0.8 : -0.8)], scale: [0.05, 1.0, 0.75], color: "#5f85b5" });
    }
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), facadeMat, buildings);
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), winGlows, false);

  // Streetlamps with warm sodium cones + point lights
  const poles = [];
  for (let i = 0; i < 4; i++) {
    const z = 1 - i * 7.5;
    poles.push({ pos: [-3.9, 2.4, z] });
    addMesh(root, new THREE.BoxGeometry(0.95, 0.08, 0.14), poleMat, [-3.45, 4.75, z]);
    const cone = createVolumetricCone({ topRadius: 0.16, bottomRadius: 2.3, height: 4.7, color: "#e8a048", opacity: 0.12 });
    cone.position.set(-3.05, 4.7, z);
    root.add(cone);
    const pt = new THREE.PointLight("#e8a048", 2.8, 10.5, 1.6);
    pt.position.set(-3.05, 4.4, z);
    root.add(pt);
  }
  addInstanced(root, new THREE.CylinderGeometry(0.06, 0.09, 4.8, 10), poleMat, poles);

  return {
    root,
    lightingPreset: "nightStreetSodium",
    bounds: { minX: -4.2, maxX: 4.2, minY: 0.4, maxY: 6.5, minZ: -26, maxZ: 8 },
    update() {},
  };
}
