import * as THREE from "three";
import {
  createConcreteMaterial,
  createBrushedMetalMaterial,
  createDarkWoodMaterial,
  createMonitorScreenMaterial,
} from "../materials/pbr-factory.js";
import { addMesh, addInstanced, buildVenetianBlinds, buildDeskChair } from "./env-base.js";

export function buildCorporateOffice() {
  const root = new THREE.Group();
  root.name = "corporate-office";

  const floorMat = createConcreteMaterial({ color: "#1c1f24", repeat: [4, 4], roughness: 0.7 });
  const wallMat = createConcreteMaterial({ color: "#272b33", repeat: [3, 2] });
  const woodMat = createDarkWoodMaterial({ color: "#342218" });
  const metalMat = createBrushedMetalMaterial({ color: "#3f4752", roughness: 0.34 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: "#7ba0c4", roughness: 0.12, metalness: 0.1, transmission: 0.65, transparent: true, opacity: 0.45 });
  const screenMat = createMonitorScreenMaterial({ mode: "map", accent: "#3E5DE6" });

  addMesh(root, new THREE.PlaneGeometry(14, 14), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(14, 4.4), wallMat, [-5.0, 2.2, 0], [0, Math.PI / 2, 0]);

  // Back glass facade + mullions + dusk skyline glow
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 4.0),
    new THREE.MeshBasicMaterial({ color: "#121a28", toneMapped: false })
  );
  skyPlane.position.set(0, 2.0, -3.5);
  root.add(skyPlane);
  addMesh(root, new THREE.PlaneGeometry(10, 3.8), glassMat, [0, 2.0, -3.2], [0, 0, 0], false);
  addInstanced(root, new THREE.BoxGeometry(0.08, 3.8, 0.12), metalMat, [
    { pos: [-3.2, 2.0, -3.2] }, { pos: [-1.1, 2.0, -3.2] }, { pos: [1.1, 2.0, -3.2] }, { pos: [3.2, 2.0, -3.2] },
  ]);
  const blinds = buildVenetianBlinds(root, 4.4, 2.8, 16, metalMat);
  blinds.position.set(2.2, 2.1, -3.05);

  // Executive desk + open laptop + monitor
  addMesh(root, new THREE.BoxGeometry(2.6, 0.08, 1.1), woodMat, [0, 0.76, -0.6]);
  addMesh(root, new THREE.BoxGeometry(0.10, 0.74, 0.96), metalMat, [-1.15, 0.37, -0.6]);
  addMesh(root, new THREE.BoxGeometry(0.10, 0.74, 0.96), metalMat, [1.15, 0.37, -0.6]);
  addMesh(root, new THREE.BoxGeometry(0.38, 0.015, 0.26), metalMat, [0, 0.808, -0.42]);
  addMesh(root, new THREE.BoxGeometry(0.38, 0.24, 0.012), metalMat, [0, 0.92, -0.55], [-0.2, 0, 0]);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.21), screenMat);
  scr.position.set(0, 0.92, -0.542);
  scr.rotation.x = -0.2;
  root.add(scr);

  const chair = buildDeskChair(new THREE.MeshStandardMaterial({ color: "#191c22", roughness: 0.7 }), metalMat);
  chair.position.set(0, 0, 0.22);
  root.add(chair);

  return {
    root,
    lightingPreset: "corporateDusk",
    bounds: { minX: -4.2, maxX: 4.2, minY: 0.4, maxY: 3.6, minZ: -2.6, maxZ: 4.6 },
    update() {},
  };
}
