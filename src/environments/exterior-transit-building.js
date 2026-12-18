import * as THREE from "three";
import {
  createConcreteMaterial,
  createBrushedMetalMaterial,
  createWetAsphaltMaterial,
} from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

function createBuildingSignTexture() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#161b24";
  g.fillRect(0, 0, 768, 128);
  g.strokeStyle = "#4f627d";
  g.lineWidth = 4;
  g.strokeRect(4, 4, 760, 120);
  g.fillStyle = "#e8ecf2";
  g.font = "bold 34px sans-serif";
  g.textAlign = "center";
  g.fillText("MUNICIPAL TRANSIT AUTHORITY", 384, 58);
  g.fillStyle = "#8da6c8";
  g.font = "22px monospace";
  g.fillText("HEADQUARTERS  ·  CONCOURSE B", 384, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildParkedVehicle(x, z, ry, bodyColor, metalMat) {
  const v = new THREE.Group();
  v.position.set(x, 0, z);
  v.rotation.y = ry;
  const paint = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.55 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1a2838", roughness: 0.1, metalness: 0.8 });
  const tire = new THREE.MeshStandardMaterial({ color: "#141518", roughness: 0.88 });
  // Lower chassis + cabin
  addMesh(v, new THREE.BoxGeometry(4.4, 0.72, 1.85), paint, [0, 0.62, 0]);
  addMesh(v, new THREE.BoxGeometry(2.35, 0.62, 1.65), paint, [-0.15, 1.24, 0]);
  addMesh(v, new THREE.BoxGeometry(2.2, 0.50, 1.68), glass, [-0.15, 1.24, 0]);
  // Wheels
  for (const wx of [-1.35, 1.35]) {
    for (const wz of [-0.90, 0.90]) {
      addMesh(v, new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16), tire, [wx, 0.32, wz], [Math.PI / 2, 0, 0]);
      addMesh(v, new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12), metalMat, [wx, 0.32, wz], [Math.PI / 2, 0, 0]);
    }
  }
  // Subtle amber marker lights
  const tailMat = new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false });
  addMesh(v, new THREE.BoxGeometry(0.05, 0.12, 0.24), tailMat, [-2.21, 0.70, -0.70], [0, 0, 0], false);
  addMesh(v, new THREE.BoxGeometry(0.05, 0.12, 0.24), tailMat, [-2.21, 0.70, 0.70], [0, 0, 0], false);
  return v;
}

/**
 * Architectural Municipal Transit Building Exterior (Pre-dawn blue hour).
 * Features limestone facade pilasters, recessed interior-lit windows, glass entrance doors,
 * architectural signage, CCTV cameras, pavement, crosswalks, parked vehicles, and surrounding skyline.
 */
export function buildExteriorTransitBuilding() {
  const root = new THREE.Group();
  root.name = "exterior-transit-building";

  const asphaltMat = createWetAsphaltMaterial([10, 10]);
  const pavementMat = createConcreteMaterial({ color: "#454a54", repeat: [8, 3] });
  const facadeMat = createConcreteMaterial({ color: "#4b5361", repeat: [5, 3] });
  const neighborMat = createConcreteMaterial({ color: "#2d333d", repeat: [4, 4] });
  const steelMat = createBrushedMetalMaterial({ color: "#343b46", roughness: 0.38 });
  const darkMetal = createBrushedMetalMaterial({ color: "#1c2026", roughness: 0.48 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#1f344d", roughness: 0.12, metalness: 0.76, transparent: true, opacity: 0.62 });

  // Blue-hour gradient sky backdrop behind skyline
  const skyC = document.createElement("canvas");
  skyC.width = 64; skyC.height = 256;
  const sg = skyC.getContext("2d");
  const sgrad = sg.createLinearGradient(0, 0, 0, 256);
  sgrad.addColorStop(0, "#0c1424");
  sgrad.addColorStop(0.55, "#192a47");
  sgrad.addColorStop(1, "#2a3b58");
  sg.fillStyle = sgrad;
  sg.fillRect(0, 0, 64, 256);
  const skyTex = new THREE.CanvasTexture(skyC);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  addMesh(root, new THREE.PlaneGeometry(80, 32), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }), [0, 14, -28], [0, 0, 0], false);

  // Road + lane markings + crosswalk + raised concrete sidewalk pavement
  addMesh(root, new THREE.PlaneGeometry(54, 42), asphaltMat, [0, 0, 4], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.BoxGeometry(38, 0.20, 9.5), pavementMat, [0, 0.10, -4.8]);
  addMesh(root, new THREE.BoxGeometry(38, 0.22, 0.26), createConcreteMaterial({ color: "#606773", repeat: [12, 1] }), [0, 0.11, -0.05]);

  const markings = [];
  for (let x = -18; x <= 18; x += 3.6) markings.push({ pos: [x, 0.01, 4.2], scale: [1.8, 0.01, 0.14] });
  for (let z = 1.2; z <= 7.2; z += 1.0) markings.push({ pos: [-9.5, 0.01, z], scale: [2.2, 0.01, 0.42] });
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#c2c5cc", roughness: 0.75 }), markings, false);

  // Main Municipal Transit Headquarters facade + structural pilasters
  addMesh(root, new THREE.BoxGeometry(20, 10.2, 8.5), facadeMat, [0, 5.1, -11.5]);
  const pilasters = [];
  for (let x = -9; x <= 9; x += 3) {
    if (x === 0) continue; // Keep central entrance canopy & signage completely unobstructed
    pilasters.push({ pos: [x, 5.1, -7.15] });
  }
  addInstanced(root, new THREE.BoxGeometry(0.55, 10.2, 0.45), neighborMat, pilasters);

  // Illuminated ground-floor glass lobby + double entrance doors + canopy + architectural signage
  addMesh(root, new THREE.BoxGeometry(9.0, 3.6, 0.4), new THREE.MeshStandardMaterial({ color: "#283546", emissive: "#557196", emissiveIntensity: 0.35, roughness: 0.8 }), [0, 2.0, -7.6], [0, 0, 0], false);
  addMesh(root, new THREE.BoxGeometry(9.2, 3.8, 0.12), glassMat, [0, 2.0, -7.2], [0, 0, 0], false);
  // Entrance door frames
  for (const dx of [-1.2, 0, 1.2]) {
    addMesh(root, new THREE.BoxGeometry(0.08, 2.8, 0.18), steelMat, [dx, 1.5, -7.14]);
  }
  // Canopy & signage
  addMesh(root, new THREE.BoxGeometry(11.4, 0.34, 3.2), darkMetal, [0, 4.05, -5.8]);
  const signTex = createBuildingSignTexture();
  addMesh(root, new THREE.BoxGeometry(6.8, 1.1, 0.16), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: "#ffffff", emissiveIntensity: 0.82, roughness: 0.35 }), [0, 4.92, -6.82]);

  // Upper floor recessed windows with warm/cool interior rooms behind glass mullions
  const winRooms = [];
  const winFrames = [];
  for (let row = 0; row < 2; row++) {
    for (let col = -3; col <= 3; col++) {
      if (col === 0 && row === 0) continue;
      const wx = col * 2.55;
      const wy = 5.9 + row * 2.25;
      const isLit = (row === 1 && (col === -2 || col === 1)) || (row === 0 && col === 2);
      winRooms.push({
        pos: [wx, wy, -7.28],
        color: isLit ? "#d8a866" : "#22344d",
      });
      winFrames.push({ pos: [wx, wy, -7.14] });
    }
  }
  addInstanced(root, new THREE.BoxGeometry(1.7, 1.35, 0.08), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), winRooms, false);
  addInstanced(root, new THREE.BoxGeometry(1.82, 1.48, 0.12), darkMetal, winFrames);

  // Corner CCTV security cameras
  for (const cx of [-8.8, 8.8]) {
    addMesh(root, new THREE.BoxGeometry(0.14, 0.12, 0.34), steelMat, [cx, 4.3, -6.95], [0.35, cx < 0 ? 0.35 : -0.35, 0]);
    addMesh(root, new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false }), [cx, 4.24, -6.82], [0, 0, 0], false);
  }

  // Surrounding neighboring city buildings for authentic urban context
  addMesh(root, new THREE.BoxGeometry(12, 14, 10), neighborMat, [-17.5, 7.0, -12.5]);
  addMesh(root, new THREE.BoxGeometry(13, 12.5, 10), neighborMat, [18.0, 6.25, -12.0]);

  // Sublevel B2 ventilation grate & stairwell railing beside building base
  addMesh(root, new THREE.BoxGeometry(2.4, 0.85, 0.35), steelMat, [6.2, 0.62, -7.1]);
  const ventGlow = new THREE.PointLight("#D02102", 2.6, 5.5, 1.6);
  ventGlow.position.set(6.2, 0.85, -6.3);
  root.add(ventGlow);

  // Parked vehicles on street curb
  root.add(buildParkedVehicle(-6.4, 1.3, 0.04, "#242a34", steelMat));
  root.add(buildParkedVehicle(7.2, 1.4, -0.02, "#353b45", steelMat));

  // Flanking streetlamps casting warm sodium light pools (keeping central facade sign unobstructed)
  for (const lx of [-9.2, 9.2]) {
    addMesh(root, new THREE.CylinderGeometry(0.07, 0.10, 5.8, 10), darkMetal, [lx, 2.9, -0.4]);
    addMesh(root, new THREE.BoxGeometry(0.55, 0.10, 0.22), steelMat, [lx, 5.75, -0.15]);
    const cone = createVolumetricCone({ topRadius: 0.18, bottomRadius: 2.7, height: 5.6, color: "#e5a65c", opacity: 0.11 });
    cone.position.set(lx, 5.7, 0.0);
    root.add(cone);
    const stLight = new THREE.PointLight("#e5a65c", 2.5, 11, 1.6);
    stLight.position.set(lx, 5.3, 0.2);
    root.add(stLight);
  }

  return {
    root,
    lightingPreset: "exteriorDawn",
    bounds: { minX: -16, maxX: 16, minY: 0.5, maxY: 13, minZ: -5.5, maxZ: 18 },
    update(t) {
      ventGlow.intensity = 2.4 + Math.sin(t * 3.8) * 0.45;
    },
  };
}
