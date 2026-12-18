import * as THREE from "three";
import {
  createConcreteMaterial,
  createBrushedMetalMaterial,
  createServerPerforatedMaterial,
  createMonitorScreenMaterial,
} from "../materials/pbr-factory.js";
import { createVolumetricCone } from "../lighting/lighting-rigs.js";
import { addMesh, addInstanced } from "./env-base.js";

/**
 * Underground Server Facility:
 * Restricted entry door, 42U instanced racks, overhead patch cable bundles,
 * wall electrical power meter (4.20 kW), animated cooling fans, and pulled empty drive bay.
 */
export function buildUndergroundServerFacility() {
  const root = new THREE.Group();
  root.name = "underground-server-facility";

  const floorMat = createBrushedMetalMaterial({ color: "#1b1f26", roughness: 0.34, metalness: 0.65 });
  const wallMat = createConcreteMaterial({ color: "#252930", repeat: [6, 2] });
  const rackFrameMat = createBrushedMetalMaterial({ color: "#15181e", roughness: 0.42, metalness: 0.78 });
  const grillMat = createServerPerforatedMaterial();
  const cableMat = createBrushedMetalMaterial({ color: "#2e343f", roughness: 0.55, metalness: 0.6 });
  const meterMat = createMonitorScreenMaterial({ mode: "meter", accent: "#D02102", emissiveIntensity: 1.2 });

  // Raised floor, ceiling, walls
  addMesh(root, new THREE.PlaneGeometry(14, 24), floorMat, [0, 0, -4], [-Math.PI / 2, 0, 0]);
  addMesh(root, new THREE.PlaneGeometry(14, 24), wallMat, [0, 4.2, -4], [Math.PI / 2, 0, 0], false);
  addMesh(root, new THREE.PlaneGeometry(24, 4.2), wallMat, [-5.2, 2.1, -4], [0, Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(24, 4.2), wallMat, [5.2, 2.1, -4], [0, -Math.PI / 2, 0]);
  addMesh(root, new THREE.PlaneGeometry(10.4, 4.2), wallMat, [0, 2.1, -15.5]);

  // Safety aisle strips
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#3E5DE6", emissive: "#3E5DE6", emissiveIntensity: 0.45, roughness: 0.4 });
  addMesh(root, new THREE.BoxGeometry(0.05, 0.008, 18), stripeMat, [-1.15, 0.004, -5], [0, 0, 0], false);
  addMesh(root, new THREE.BoxGeometry(0.05, 0.008, 18), stripeMat, [1.15, 0.004, -5], [0, 0, 0], false);

  // Instanced 42U server racks along both sides
  const rackFrames = [];
  const rackDoors = [];
  const ledTransforms = [];
  for (let i = 0; i < 8; i++) {
    const z = 1.0 - i * 1.85;
    for (const side of [-1, 1]) {
      const x = side * 2.15;
      rackFrames.push({ pos: [x, 1.15, z] });
      // Leave Rack 14 (i=4, side=1) open on the lower-mid bay to show pulled empty drive slots!
      if (!(i === 4 && side === 1)) {
        rackDoors.push({ pos: [x - side * 0.49, 1.15, z] });
      }
      for (let u = 0; u < 7; u++) {
        const isRogue = i === 4 && side === 1;
        ledTransforms.push({
          pos: [x - side * 0.51, 0.38 + u * 0.24, z + (u % 2 === 0 ? 0.18 : -0.18)],
          color: isRogue ? "#D02102" : (u % 3 === 0 ? "#3E5DE6" : "#6ea8d8"),
        });
      }
    }
  }
  addInstanced(root, new THREE.BoxGeometry(0.95, 2.3, 1.15), rackFrameMat, rackFrames);
  addInstanced(root, new THREE.BoxGeometry(0.04, 2.18, 1.06), grillMat, rackDoors);
  addInstanced(root, new THREE.BoxGeometry(0.02, 0.035, 0.08), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), ledTransforms, false);

  // Detailed Rack 14 interior: empty drive bay slots + pulled sled + cooling fans + glowing patch cables
  const rack14Z = 1.0 - 4 * 1.85; // -6.4
  const bayMat = new THREE.MeshStandardMaterial({ color: "#090a0d", roughness: 0.7 });
  addMesh(root, new THREE.BoxGeometry(0.55, 0.65, 0.92), bayMat, [1.85, 1.25, rack14Z]);
  // Pulled-out empty drive sled resting slightly extended
  addMesh(root, new THREE.BoxGeometry(0.32, 0.05, 0.24), rackFrameMat, [1.56, 1.12, rack14Z]);
  addMesh(root, new THREE.BoxGeometry(0.02, 0.02, 0.04), new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false }), [1.62, 1.38, rack14Z - 0.3], [0, 0, 0], false);

  // Animated cooling fan rotor on Rack 14 side
  const fanRotor = new THREE.Group();
  fanRotor.position.set(1.64, 1.72, rack14Z);
  for (let b = 0; b < 5; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.035), cableMat);
    blade.rotation.x = (b / 5) * Math.PI * 2;
    fanRotor.add(blade);
  }
  root.add(fanRotor);

  // Sweeping red/blue fiber patch cable bundle from ceiling tray into Rack 14
  const fiberRed = new THREE.MeshStandardMaterial({ color: "#D02102", roughness: 0.35 });
  const fiberBlue = new THREE.MeshStandardMaterial({ color: "#3E5DE6", roughness: 0.35 });
  for (let c = 0; c < 4; c++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.65, 2.75, rack14Z - 0.2 + c * 0.12),
      new THREE.Vector3(1.42, 2.25, rack14Z - 0.1 + c * 0.08),
      new THREE.Vector3(1.62, 1.65 - c * 0.08, rack14Z + 0.15),
    ]);
    addMesh(root, new THREE.TubeGeometry(curve, 16, 0.014, 6, false), c % 2 === 0 ? fiberRed : fiberBlue);
  }

  // Wall-mounted electrical meter panel showing 4.20 kW draw (left wall near Rack 14)
  addMesh(root, new THREE.BoxGeometry(0.18, 0.85, 1.1), rackFrameMat, [-1.65, 1.45, rack14Z + 0.4]);
  const meterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.55), meterMat);
  meterScreen.position.set(-1.55, 1.48, rack14Z + 0.4);
  meterScreen.rotation.y = Math.PI / 2;
  root.add(meterScreen);

  // Overhead cable trays
  addMesh(root, new THREE.BoxGeometry(0.7, 0.08, 18), cableMat, [-2.15, 2.75, -5.5]);
  addMesh(root, new THREE.BoxGeometry(0.7, 0.08, 18), cableMat, [2.15, 2.75, -5.5]);

  // Overhead cool lights & restrained rogue spotlight
  const fixtureMat = new THREE.MeshBasicMaterial({ color: "#b6d4f5", toneMapped: false });
  for (let i = 0; i < 4; i++) {
    const z = 0.5 - i * 3.8;
    addMesh(root, new THREE.BoxGeometry(0.9, 0.04, 0.18), fixtureMat, [0, 4.14, z], [0, 0, 0], false);
    const cone = createVolumetricCone({ topRadius: 0.18, bottomRadius: 1.4, height: 3.8, color: i === 2 ? "#D02102" : "#5a88c8", opacity: i === 2 ? 0.11 : 0.065 });
    cone.position.set(0, 4.10, z);
    root.add(cone);
  }

  const rogueLight = new THREE.PointLight("#D02102", 2.8, 5.5, 1.6);
  rogueLight.position.set(1.3, 1.4, rack14Z);
  root.add(rogueLight);

  const bayInspectLight = new THREE.PointLight("#bcd2eb", 2.4, 4.2, 1.5);
  bayInspectLight.position.set(1.05, 1.45, rack14Z + 0.35);
  root.add(bayInspectLight);

  return {
    root,
    lightingPreset: "coldServerRoom",
    bounds: { minX: -1.5, maxX: 1.5, minY: 0.35, maxY: 3.6, minZ: -14.0, maxZ: 5.5 },
    update(t) {
      fanRotor.rotation.x = t * 14.0;
      rogueLight.intensity = 3.1 + Math.sin(t * 5.0) * 0.6;
    },
  };
}
