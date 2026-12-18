import * as THREE from "three";
import { createConcreteMaterial, createDarkWoodMaterial, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh } from "./env-base.js";

export function buildPoliceInterrogationRoom() {
  const root = new THREE.Group();
  root.name = "police-interrogation-room";

  const floorMat = createConcreteMaterial({ color: "#282a2d", repeat: [4, 4] });
  const wallMat = createConcreteMaterial({ color: "#383b3e", repeat: [3, 2] });
  const metalMat = createBrushedMetalMaterial({ color: "#5c646d", roughness: 0.35 });
  const darkMetal = createBrushedMetalMaterial({ color: "#1c2026", roughness: 0.45 });
  const tableMat = createDarkWoodMaterial({ color: "#2e2c2a" });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: "#1a242c", roughness: 0.08, metalness: 0.92 });

  addMesh(root, new THREE.PlaneGeometry(10, 10), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(10, 3.8), wallMat, [0, 1.9, -2.8]);
  addMesh(root, new THREE.PlaneGeometry(10, 3.8), wallMat, [-3.6, 1.9, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(10, 3.8), wallMat, [3.6, 1.9, 0], [0, -Math.PI / 2, 0]);

  // One-way mirror on back wall
  addMesh(root, new THREE.BoxGeometry(3.2, 1.4, 0.06), darkMetal, [0, 1.85, -2.76]);
  addMesh(root, new THREE.PlaneGeometry(3.0, 1.2), mirrorMat, [0, 1.85, -2.72]);

  // Bolted interrogation table & two stark metal chairs
  addMesh(root, new THREE.BoxGeometry(1.75, 0.06, 0.95), tableMat, [0, 0.76, 0]);
  addMesh(root, new THREE.CylinderGeometry(0.05, 0.05, 0.74, 12), darkMetal, [-0.65, 0.37, 0]);
  addMesh(root, new THREE.CylinderGeometry(0.05, 0.05, 0.74, 12), darkMetal, [0.65, 0.37, 0]);
  // Recorder & binder
  addMesh(root, new THREE.BoxGeometry(0.18, 0.04, 0.12), darkMetal, [-0.28, 0.81, 0.12]);
  addMesh(root, new THREE.BoxGeometry(0.28, 0.02, 0.34), new THREE.MeshStandardMaterial({ color: "#b59d70", roughness: 0.8 }), [0.22, 0.80, -0.08], [0, 0.14, 0]);

  for (const [z, ry] of [[-0.68, 0], [0.68, Math.PI]]) {
    const ch = new THREE.Group();
    ch.position.set(0, 0, z);
    ch.rotation.y = ry;
    addMesh(ch, new THREE.BoxGeometry(0.46, 0.04, 0.44), metalMat, [0, 0.46, 0]);
    addMesh(ch, new THREE.BoxGeometry(0.46, 0.44, 0.04), metalMat, [0, 0.70, -0.20]);
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.18, 0.18]) {
        addMesh(ch, new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8), darkMetal, [sx, 0.23, sz]);
      }
    }
    root.add(ch);
  }

  // Hanging harsh overhead cage lamp + volumetric cone
  addMesh(root, new THREE.CylinderGeometry(0.012, 0.012, 1.4, 8), darkMetal, [0, 3.1, 0]);
  addMesh(root, new THREE.ConeGeometry(0.26, 0.18, 20), darkMetal, [0, 2.38, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: "#f5f8ff", toneMapped: false }));
  bulb.position.set(0, 2.30, 0);
  root.add(bulb);
  const cone = createVolumetricCone({ topRadius: 0.15, bottomRadius: 1.6, height: 2.3, color: "#dce8f5", opacity: 0.14 });
  cone.position.set(0, 2.32, 0);
  root.add(cone);

  return {
    root,
    lightingPreset: "interrogationOverhead",
    bounds: { minX: -3.1, maxX: 3.1, minY: 0.4, maxY: 3.4, minZ: -2.4, maxZ: 3.8 },
    update() {},
  };
}
