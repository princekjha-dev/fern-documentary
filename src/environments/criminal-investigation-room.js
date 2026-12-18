import * as THREE from "three";
import {
  createConcreteMaterial,
  createBrushedMetalMaterial,
  createDarkWoodMaterial,
  createDocumentMaterial,
} from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced, buildVenetianBlinds, buildDeskChair } from "./env-base.js";

export function buildCriminalInvestigationRoom() {
  const root = new THREE.Group();
  root.name = "criminal-investigation-room";

  const floorMat = createConcreteMaterial({ color: "#222328", repeat: [4, 4] });
  const wallMat = createConcreteMaterial({ color: "#2c2e35", repeat: [3, 2] });
  const woodMat = createDarkWoodMaterial({ color: "#2d1f18" });
  const metalMat = createBrushedMetalMaterial({ color: "#3b424d", roughness: 0.4 });
  const corkMat = new THREE.MeshStandardMaterial({ color: "#4e3c2c", roughness: 0.92 });
  const docMat = createDocumentMaterial("EVIDENCE #01");

  addMesh(root, new THREE.PlaneGeometry(12, 12), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [0, 2.2, -3.0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [-4.5, 2.2, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [4.5, 2.2, 0], [0, -Math.PI / 2, 0]);

  // Evidence cork board on back wall with pinned photos & red string lines
  addMesh(root, new THREE.BoxGeometry(3.4, 1.8, 0.06), metalMat, [0, 1.95, -2.95]);
  addMesh(root, new THREE.BoxGeometry(3.26, 1.66, 0.03), corkMat, [0, 1.95, -2.91]);

  const pinCards = [
    { pos: [-1.05, 2.28, -2.88], rot: [0, 0, -0.05] },
    { pos: [-0.20, 2.38, -2.88], rot: [0, 0, 0.04] },
    { pos: [0.85, 2.18, -2.88], rot: [0, 0, -0.03] },
    { pos: [-0.60, 1.62, -2.88], rot: [0, 0, 0.06] },
    { pos: [0.35, 1.56, -2.88], rot: [0, 0, -0.04] },
    { pos: [1.10, 1.65, -2.88], rot: [0, 0, 0.02] },
  ];
  addInstanced(root, new THREE.BoxGeometry(0.42, 0.50, 0.012), docMat, pinCards);

  // Red string lines connecting board pins
  const stringMat = new THREE.LineBasicMaterial({ color: "#D02102" });
  const pts = [
    new THREE.Vector3(-1.05, 2.28, -2.86),
    new THREE.Vector3(-0.20, 2.38, -2.86),
    new THREE.Vector3(0.85, 2.18, -2.86),
    new THREE.Vector3(0.35, 1.56, -2.86),
    new THREE.Vector3(-0.60, 1.62, -2.86),
    new THREE.Vector3(-1.05, 2.28, -2.86),
  ];
  root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), stringMat));

  // Center steel/wood investigation table + folders + overhead lamp
  addMesh(root, new THREE.BoxGeometry(2.4, 0.08, 1.2), woodMat, [0, 0.76, -0.4]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.74, 1.05), metalMat, [-1.1, 0.37, -0.4]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.74, 1.05), metalMat, [1.1, 0.37, -0.4]);
  addMesh(root, new THREE.BoxGeometry(0.28, 0.02, 0.36), docMat, [-0.35, 0.81, -0.35], [0, 0.25, 0]);
  addMesh(root, new THREE.BoxGeometry(0.28, 0.02, 0.36), docMat, [0.22, 0.81, -0.45], [0, -0.18, 0]);

  // Filing cabinets on right wall
  addInstanced(root, new THREE.BoxGeometry(0.55, 1.45, 0.65), metalMat, [
    { pos: [3.8, 0.725, -2.2] },
    { pos: [3.8, 0.725, -1.45] },
    { pos: [3.8, 0.725, -0.70] },
  ]);

  // Side blinds & overhead volumetric shaft
  const blinds = buildVenetianBlinds(root, 2.4, 2.0, 14, metalMat);
  blinds.position.set(-4.42, 1.9, -0.6);
  blinds.rotation.y = Math.PI / 2;

  const cone = createVolumetricCone({ topRadius: 0.14, bottomRadius: 1.5, height: 3.1, color: "#D9822B", opacity: 0.12 });
  cone.position.set(0, 3.3, -0.4);
  root.add(cone);

  const chair = buildDeskChair(new THREE.MeshStandardMaterial({ color: "#1c2026", roughness: 0.8 }), metalMat);
  chair.position.set(0.15, 0, 0.45);
  chair.rotation.y = Math.PI;
  root.add(chair);

  return {
    root,
    lightingPreset: "corporateDusk",
    bounds: { minX: -3.8, maxX: 3.6, minY: 0.4, maxY: 3.6, minZ: -2.4, maxZ: 4.5 },
    update() {},
  };
}
