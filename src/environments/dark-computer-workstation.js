import * as THREE from "three";
import {
  createConcreteMaterial,
  createBrushedMetalMaterial,
  createDarkWoodMaterial,
  createDocumentMaterial,
  createMonitorScreenMaterial,
} from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced, buildVenetianBlinds, buildDeskChair } from "./env-base.js";

/**
 * Dark Computer Workstation:
 * Restrained natural tungsten + cool ambient lighting with focused crimson alert indicator.
 * Detailed dual monitors, PC tower, cables, mechanical keycaps, mousepad, mug, and case files.
 */
export function buildDarkComputerWorkstation() {
  const root = new THREE.Group();
  root.name = "dark-computer-workstation";

  const floorMat = createConcreteMaterial({ color: "#1d1f24", repeat: [4, 4] });
  const wallMat = createConcreteMaterial({ color: "#292c33", repeat: [3, 2] });
  const woodMat = createDarkWoodMaterial({ color: "#261b14" });
  const metalMat = createBrushedMetalMaterial({ color: "#323741", roughness: 0.36 });
  const trimMat = createBrushedMetalMaterial({ color: "#14161a", roughness: 0.46 });
  const screenLeftMat = createMonitorScreenMaterial({ mode: "terminal", accent: "#D02102", emissiveIntensity: 1.05 });
  const screenRightMat = createMonitorScreenMaterial({ mode: "map", accent: "#3E5DE6", emissiveIntensity: 1.0 });
  const docMat = createDocumentMaterial("TRANSIT LOG #409");

  // Room architecture
  addMesh(root, new THREE.PlaneGeometry(12, 12), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [0, 2.2, -2.6]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [-4.4, 2.2, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.4), wallMat, [4.4, 2.2, 0], [0, -Math.PI / 2, 0]);

  // Subtle cool-amber night window behind venetian blinds (no harsh neon red wash!)
  const glowBack = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.4),
    new THREE.MeshBasicMaterial({ color: "#2a3b52", toneMapped: false })
  );
  glowBack.position.set(-0.4, 1.9, -2.56);
  root.add(glowBack);
  const blinds = buildVenetianBlinds(root, 3.8, 2.4, 18, trimMat);
  blinds.position.set(-0.4, 1.9, -2.42);

  // Executive workstation desk
  addMesh(root, new THREE.BoxGeometry(2.7, 0.07, 1.15), woodMat, [0, 0.76, -0.5]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.74, 1.02), metalMat, [-1.22, 0.37, -0.5]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.74, 1.02), metalMat, [1.22, 0.37, -0.5]);
  addMesh(root, new THREE.BoxGeometry(2.38, 0.56, 0.05), trimMat, [0, 0.38, -0.98]);

  // Dual beveled monitors with articulated stands
  const mkMonitor = (x, z, ry, sMat) => {
    const g = new THREE.Group();
    g.position.set(x, 0.80, z);
    g.rotation.y = ry;
    addMesh(g, new THREE.BoxGeometry(0.24, 0.018, 0.19), metalMat, [0, 0.01, 0]);
    addMesh(g, new THREE.BoxGeometry(0.045, 0.25, 0.045), metalMat, [0, 0.135, -0.05]);
    addMesh(g, new THREE.BoxGeometry(0.80, 0.47, 0.032), trimMat, [0, 0.36, 0]);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.42), sMat);
    scr.position.set(0, 0.36, 0.018);
    g.add(scr);
    root.add(g);
  };
  mkMonitor(-0.43, -0.78, 0.16, screenLeftMat);
  mkMonitor(0.43, -0.78, -0.16, screenRightMat);

  // Detailed PC Tower on right side of desk + cooling grill + LED strip
  addMesh(root, new THREE.BoxGeometry(0.23, 0.48, 0.46), trimMat, [1.04, 1.04, -0.68]);
  addMesh(root, new THREE.BoxGeometry(0.21, 0.38, 0.015), metalMat, [1.04, 1.04, -0.445]);
  addMesh(root, new THREE.BoxGeometry(0.015, 0.32, 0.01), new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false }), [0.95, 1.04, -0.44], [0, 0, 0], false);

  // Cables connecting monitors & keyboard to PC tower
  for (const [x0, z0, x1, z1] of [[-0.43, -0.82, 0.96, -0.82], [0.43, -0.82, 0.96, -0.82], [0, -0.32, 0.96, -0.68]]) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, 0.82, z0),
      new THREE.Vector3((x0 + x1) / 2, 0.78, Math.min(z0, z1) - 0.12),
      new THREE.Vector3(x1, 0.85, z1)
    );
    addMesh(root, new THREE.TubeGeometry(curve, 14, 0.008, 6, false), trimMat, [0, 0, 0], [0, 0, 0], false);
  }

  // Desk mat + mechanical keyboard with individual keycap rows + mouse
  addMesh(root, new THREE.BoxGeometry(0.84, 0.005, 0.34), new THREE.MeshStandardMaterial({ color: "#121316", roughness: 0.9 }), [0.06, 0.798, -0.25]);
  addMesh(root, new THREE.BoxGeometry(0.44, 0.02, 0.15), trimMat, [-0.02, 0.808, -0.25]);
  const keycaps = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 13; c++) {
      keycaps.push({ pos: [-0.20 + c * 0.03, 0.822, -0.30 + r * 0.032] });
    }
  }
  addInstanced(root, new THREE.BoxGeometry(0.022, 0.01, 0.022), metalMat, keycaps);
  addMesh(root, new THREE.BoxGeometry(0.065, 0.032, 0.108), trimMat, [0.34, 0.814, -0.25]);

  // Case documents, sticky note, and ceramic coffee mug
  addMesh(root, new THREE.BoxGeometry(0.24, 0.012, 0.31), docMat, [-0.88, 0.802, -0.32], [0, 0.18, 0]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.004, 0.08), new THREE.MeshStandardMaterial({ color: "#d6b85a", roughness: 0.85 }), [-0.62, 0.80, -0.22], [0, -0.14, 0]);
  addMesh(root, new THREE.CylinderGeometry(0.042, 0.038, 0.10, 16), new THREE.MeshStandardMaterial({ color: "#8c929c", roughness: 0.35 }), [0.68, 0.848, -0.28]);

  // Warm tungsten desk lamp + subtle volumetric cone
  addMesh(root, new THREE.CylinderGeometry(0.09, 0.10, 0.02, 16), metalMat, [-1.05, 0.805, -0.72]);
  addMesh(root, new THREE.CylinderGeometry(0.014, 0.014, 0.48, 10), metalMat, [-1.02, 1.04, -0.72], [0, 0, -0.2]);
  addMesh(root, new THREE.ConeGeometry(0.11, 0.14, 18), metalMat, [-0.90, 1.24, -0.68], [0, 0, -0.5]);
  const cone = createVolumetricCone({ topRadius: 0.06, bottomRadius: 0.78, height: 1.45, color: "#e8a85a", opacity: 0.11 });
  cone.position.set(-0.88, 1.20, -0.65);
  cone.rotation.z = -0.35;
  root.add(cone);

  const deskLamp = new THREE.PointLight("#e8a85a", 2.2, 3.8, 1.6);
  deskLamp.position.set(-0.85, 1.15, -0.55);
  root.add(deskLamp);

  const chair = buildDeskChair(new THREE.MeshStandardMaterial({ color: "#15171c", roughness: 0.85 }), metalMat);
  chair.position.set(0, 0, 0.24);
  root.add(chair);

  return {
    root,
    lightingPreset: "crimsonWorkstation",
    bounds: { minX: -3.8, maxX: 3.8, minY: 0.45, maxY: 3.8, minZ: -2.2, maxZ: 4.5 },
    update(t) {
      deskLamp.intensity = 2.15 + Math.sin(t * 4.2) * 0.08;
    },
  };
}
