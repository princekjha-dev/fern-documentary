import * as THREE from "three";
import { createConcreteMaterial, createBrushedMetalMaterial, createMonitorScreenMaterial } from "../materials/pbr-factory.js";
import { addMesh, addInstanced, buildDeskChair } from "./env-base.js";

export function buildSecurityControlRoom() {
  const root = new THREE.Group();
  root.name = "security-control-room";

  const floorMat = createConcreteMaterial({ color: "#191c22", repeat: [4, 4] });
  const wallMat = createConcreteMaterial({ color: "#23272f", repeat: [3, 2] });
  const metalMat = createBrushedMetalMaterial({ color: "#272d36", roughness: 0.38 });
  const cctvMat = createMonitorScreenMaterial({ mode: "cctv", accent: "#D02102" });
  const termMat = createMonitorScreenMaterial({ mode: "terminal", accent: "#3E5DE6" });

  addMesh(root, new THREE.PlaneGeometry(12, 12), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.2), wallMat, [0, 2.1, -2.8]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.2), wallMat, [-4.5, 2.1, 0], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(12, 4.2), wallMat, [4.5, 2.1, 0], [0, -Math.PI / 2, 0]);

  // Curved CCTV wall (3x2 grid of monitors)
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const x = col * 1.18;
      const y = 1.45 + row * 0.72;
      const z = -2.45 + Math.abs(col) * 0.16;
      const ry = -col * 0.18;
      const frame = new THREE.Group();
      frame.position.set(x, y, z);
      frame.rotation.y = ry;
      addMesh(frame, new THREE.BoxGeometry(1.06, 0.62, 0.06), metalMat, [0, 0, 0]);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.54), (row + col) % 2 === 0 ? cctvMat : termMat);
      scr.position.z = 0.036;
      frame.add(scr);
      root.add(frame);
    }
  }

  // Console desk & switchboard LEDs
  addMesh(root, new THREE.BoxGeometry(3.2, 0.78, 0.85), metalMat, [0, 0.39, -1.2]);
  const ledRow = [];
  for (let i = -8; i <= 8; i++) {
    ledRow.push({ pos: [i * 0.14, 0.80, -1.0], color: i % 4 === 0 ? "#D02102" : "#3E5DE6" });
  }
  addInstanced(root, new THREE.BoxGeometry(0.04, 0.02, 0.04), new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }), ledRow, false);

  const chair = buildDeskChair(new THREE.MeshStandardMaterial({ color: "#14161a", roughness: 0.82 }), metalMat);
  chair.position.set(0, 0, -0.35);
  root.add(chair);

  return {
    root,
    lightingPreset: "coldServerRoom",
    bounds: { minX: -3.8, maxX: 3.8, minY: 0.4, maxY: 3.5, minZ: -2.0, maxZ: 4.5 },
    update() {},
  };
}
