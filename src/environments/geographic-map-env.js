import * as THREE from "three";
import { createRng, createBrushedMetalMaterial } from "../materials/pbr-factory.js";
import { addMesh, addInstanced } from "./env-base.js";

/**
 * Geographic Map Environment (3D tactical relief & glowing network/route arcs)
 */
export function buildGeographicMapEnv() {
  const root = new THREE.Group();
  root.name = "geographic-map-env";

  const rng = createRng("geo-map");
  const baseMat = createBrushedMetalMaterial({ color: "#1c2433", roughness: 0.48, metalness: 0.45 });
  const blockMat = new THREE.MeshStandardMaterial({ color: "#2e3b52", roughness: 0.62, metalness: 0.22 });
  const harborMat = new THREE.MeshStandardMaterial({ color: "#162d4d", emissive: "#0d2240", emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.65 });
  const accentMat = new THREE.MeshBasicMaterial({ color: "#D02102", toneMapped: false });
  const blueMat = new THREE.MeshBasicMaterial({ color: "#4e73ff", toneMapped: false });

  // Tactical map relief table + harbor channel + bright vector grid
  addMesh(root, new THREE.BoxGeometry(15, 0.25, 11), baseMat, [0, -0.15, 0]);
  addMesh(root, new THREE.PlaneGeometry(15, 2.4), harborMat, [0, 0.004, -1.7], [-Math.PI / 2, 0, 0.14], false);
  const grid = new THREE.GridHelper(15, 30, "#4e73ff", "#25344d");
  grid.position.y = 0.01;
  root.add(grid);

  // Extruded procedural city/terrain blocks for topological depth
  const blocks = [];
  for (let i = 0; i < 110; i++) {
    const x = (rng() - 0.5) * 11.2;
    const z = (rng() - 0.5) * 7.8;
    const dist = Math.hypot(x, z);
    const h = Math.max(0.08, (1.1 - dist * 0.1) * (0.25 + rng() * 0.75));
    blocks.push({ pos: [x, h / 2, z], scale: [0.22 + rng() * 0.35, h, 0.22 + rng() * 0.35] });
  }
  addInstanced(root, new THREE.BoxGeometry(1, 1, 1), blockMat, blocks);

  // Glowing network / transit nodes & 3D spline arcs
  const nodes = [
    [-3.6, 0.18, 1.8],
    [-1.1, 0.35, -0.6],
    [1.6, 0.42, 0.9],
    [3.8, 0.25, -1.7],
  ];
  const beacons = [];
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny, nz] = nodes[i];
    const isTarget = i === 2;
    const ring = addMesh(root, new THREE.RingGeometry(0.18, 0.25, 24), isTarget ? accentMat : blueMat, [nx, 0.03, nz], [-Math.PI / 2, 0, 0], false);
    const pin = addMesh(root, new THREE.CylinderGeometry(0.025, 0.025, ny + 0.55, 8), isTarget ? accentMat : blueMat, [nx, (ny + 0.55) / 2, nz], [0, 0, 0], false);
    beacons.push({ ring, pin, baseY: (ny + 0.55) / 2 });
  }

  for (let i = 0; i < nodes.length - 1; i++) {
    const p0 = new THREE.Vector3(...nodes[i]);
    const p2 = new THREE.Vector3(...nodes[i + 1]);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += 1.45;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.022, 8, false),
      i === 1 ? accentMat : blueMat
    );
    root.add(tube);
  }

  return {
    root,
    lightingPreset: "tacticalMap",
    bounds: { minX: -8, maxX: 8, minY: 0.6, maxY: 9.5, minZ: -8, maxZ: 9 },
    update(t) {
      for (let i = 0; i < beacons.length; i++) {
        const s = 1 + Math.sin(t * 3.5 + i) * 0.14;
        beacons[i].ring.scale.set(s, s, 1);
      }
    },
  };
}
