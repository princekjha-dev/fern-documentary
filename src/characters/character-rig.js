import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const RAW_CACHE = new Map();

function normBoneName(s) {
  return String(s || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

export async function loadCharacterRig(role = "investigator", opts = {}) {
  const modelUrl = opts.url || `/assets/models/${role}.glb`;
  let gltf = RAW_CACHE.get(modelUrl);
  if (!gltf) {
    gltf = await loader.loadAsync(modelUrl);
    RAW_CACHE.set(modelUrl, gltf);
  }

  // Clone skeleton cleanly via SkeletonUtils-like recursive bone rebind
  const root = new THREE.Group();
  root.name = `character-${role}`;
  const clone = cloneSkinnedScene(gltf.scene);
  root.add(clone);

  const bones = {};
  const restQuats = {};
  const restPos = {};
  clone.traverse((obj) => {
    if (obj.isBone) {
      const k = normBoneName(obj.name);
      bones[k] = obj;
      restQuats[k] = obj.quaternion.clone();
      restPos[k] = obj.position.clone();
    }
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (opts.silhouetteDark) {
        obj.material = obj.material.clone();
        obj.material.color.multiplyScalar(0.55);
      }
    }
  });

  const rig = {
    role,
    root,
    bones,
    restQuats,
    restPos,
    propSocket: null,
  };

  // Optional held prop attached to right hand bone
  if (opts.prop) {
    const hand = bones.handr || bones.forearmr;
    if (hand) {
      const propMesh = buildProp(opts.prop);
      hand.add(propMesh);
      rig.propSocket = propMesh;
    }
  }

  return rig;
}

function cloneSkinnedScene(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();

  const clone = source.clone(true);
  source.traverse((o) => {
    sourceLookup.set(o.uuid, o);
  });
  // Pair by traversal order
  const srcList = [];
  const dstList = [];
  source.traverse((o) => srcList.push(o));
  clone.traverse((o) => dstList.push(o));
  for (let i = 0; i < srcList.length; i++) {
    cloneLookup.set(srcList[i], dstList[i]);
  }

  clone.traverse((o) => {
    if (o.isSkinnedMesh) {
      const srcMesh = srcList[dstList.indexOf(o)];
      const newBones = srcMesh.skeleton.bones.map((b) => cloneLookup.get(b));
      o.skeleton = new THREE.Skeleton(newBones, srcMesh.skeleton.boneInverses);
      o.bind(o.skeleton, o.bindMatrix);
    }
  });
  return clone;
}

function buildProp(kind) {
  const g = new THREE.Group();
  if (kind === "phone") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.145, 0.009),
      new THREE.MeshStandardMaterial({ color: "#121316", roughness: 0.25, metalness: 0.8 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.064, 0.132),
      new THREE.MeshStandardMaterial({ color: "#78a4ff", emissive: "#3E5DE6", emissiveIntensity: 1.8 })
    );
    screen.position.z = 0.005;
    g.add(body, screen);
    g.position.set(0.0, 0.07, 0.025);
    g.rotation.set(0.35, 0, 0);
  } else if (kind === "briefcase") {
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.40, 0.29, 0.10),
      new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.42, metalness: 0.35 })
    );
    caseMesh.castShadow = true;
    caseMesh.position.set(0, 0.18, 0.02);
    g.add(caseMesh);
  } else if (kind === "folder") {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.31, 0.018),
      new THREE.MeshStandardMaterial({ color: "#c2a878", roughness: 0.82 })
    );
    folder.position.set(0, 0.11, 0.03);
    g.add(folder);
  }
  return g;
}

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();

function setBoneRot(rig, key, rx, ry, rz) {
  const b = rig.bones[key];
  const rq = rig.restQuats[key];
  if (!b || !rq) return;
  _e.set(rx, ry, rz, "XYZ");
  _q.setFromEuler(_e);
  b.quaternion.copy(rq).multiply(_q);
}

function resetRigPose(rig) {
  for (const k of Object.keys(rig.bones)) {
    rig.bones[k].quaternion.copy(rig.restQuats[k]);
    rig.bones[k].position.copy(rig.restPos[k]);
  }
}

/**
 * Deterministic procedural skeletal animation controller.
 * Supported actions:
 *   idle | breathing | walk | sit | type | lookAround |
 *   openDoor | carryObject | checkPhone | interactComputer | handGestures
 */
export function applyCharacterAction(rig, action = "idle", t = 0, opts = {}) {
  if (!rig) return;
  resetRigPose(rig);

  const speed = opts.speed ?? 1.0;
  const breath = Math.sin(t * 1.9) * 0.028;

  // Subtle natural breathing on all poses
  setBoneRot(rig, "chest", breath * 0.6, 0, 0);
  setBoneRot(rig, "spine", breath * 0.35, 0, 0);

  if (action === "idle" || action === "breathing") {
    const sway = Math.sin(t * 0.55) * 0.014;
    if (rig.bones.hips && rig.restPos.hips) {
      rig.bones.hips.position.x = rig.restPos.hips.x + sway;
    }
    setBoneRot(rig, "hips", 0, 0, sway * 0.6);
    setBoneRot(rig, "head", Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.45) * 0.06, 0);
    setBoneRot(rig, "upperarml", 0.04, 0, 0.07);
    setBoneRot(rig, "upperarmr", 0.04, 0, -0.07);
    setBoneRot(rig, "forearml", -0.16, 0, 0);
    setBoneRot(rig, "forearmr", -0.16, 0, 0);
    return;
  }

  if (action === "walk") {
    const ph = t * 4.4 * speed;
    const sw = Math.sin(ph);
    const cw = Math.cos(ph);
    // Stride legs (opposite phase)
    setBoneRot(rig, "thighl", sw * 0.46, 0, 0);
    setBoneRot(rig, "shinl", Math.max(0, -cw * 0.55) + 0.08, 0, 0);
    setBoneRot(rig, "footl", -sw * 0.14, 0, 0);

    setBoneRot(rig, "thighr", -sw * 0.46, 0, 0);
    setBoneRot(rig, "shinr", Math.max(0, cw * 0.55) + 0.08, 0, 0);
    setBoneRot(rig, "footr", sw * 0.14, 0, 0);

    // Counter-swing arms
    setBoneRot(rig, "upperarml", -sw * 0.34, 0, 0.08);
    setBoneRot(rig, "forearml", -0.26 - Math.max(0, -sw) * 0.22, 0, 0);
    setBoneRot(rig, "upperarmr", sw * 0.34, 0, -0.08);
    setBoneRot(rig, "forearmr", -0.26 - Math.max(0, sw) * 0.22, 0, 0);

    // Pelvis vertical bounce & subtle torso twist
    if (rig.bones.hips && rig.restPos.hips) {
      rig.bones.hips.position.y = rig.restPos.hips.y + Math.abs(cw) * 0.032 - 0.015;
    }
    setBoneRot(rig, "spine", 0.05, sw * 0.07, 0);
    setBoneRot(rig, "head", -0.03, -sw * 0.05 + Math.sin(t * 0.8) * 0.04, 0);
    return;
  }

  if (action === "carryObject") {
    const ph = t * 3.8 * speed;
    const sw = Math.sin(ph);
    const cw = Math.cos(ph);
    setBoneRot(rig, "thighl", sw * 0.38, 0, 0);
    setBoneRot(rig, "shinl", Math.max(0, -cw * 0.48) + 0.08, 0, 0);
    setBoneRot(rig, "thighr", -sw * 0.38, 0, 0);
    setBoneRot(rig, "shinr", Math.max(0, cw * 0.48) + 0.08, 0, 0);
    setBoneRot(rig, "upperarml", -sw * 0.28, 0, 0.1);
    setBoneRot(rig, "forearml", -0.22, 0, 0);
    // Right arm holds briefcase/object steady at side
    setBoneRot(rig, "upperarmr", 0.06, 0, -0.14);
    setBoneRot(rig, "forearmr", -0.12, 0, 0);
    if (rig.bones.hips && rig.restPos.hips) {
      rig.bones.hips.position.y = rig.restPos.hips.y + Math.abs(cw) * 0.025 - 0.012;
    }
    return;
  }

  if (action === "sit" || action === "type" || action === "interactComputer") {
    // Lower pelvis to chair height (~0.48m lower)
    if (rig.bones.hips && rig.restPos.hips) {
      rig.bones.hips.position.y = rig.restPos.hips.y - 0.42;
    }
    setBoneRot(rig, "thighl", -1.48, 0, 0.06);
    setBoneRot(rig, "shinl", 1.48, 0, 0);
    setBoneRot(rig, "thighr", -1.48, 0, -0.06);
    setBoneRot(rig, "shinr", 1.48, 0, 0);

    if (action === "type") {
      setBoneRot(rig, "spine", 0.12, 0, 0);
      setBoneRot(rig, "chest", 0.08 + breath * 0.5, 0, 0);
      setBoneRot(rig, "head", 0.15 + Math.sin(t * 1.4) * 0.025, Math.sin(t * 0.65) * 0.07, 0);
      const tapL = Math.sin(t * 12.0) * 0.055;
      const tapR = Math.cos(t * 13.4) * 0.055;
      setBoneRot(rig, "upperarml", -0.36, 0.14, 0.08);
      setBoneRot(rig, "forearml", -0.74 + tapL, 0, 0);
      setBoneRot(rig, "handl", -0.12 + tapL * 1.2, 0, 0);
      setBoneRot(rig, "upperarmr", -0.36, -0.14, -0.08);
      setBoneRot(rig, "forearmr", -0.74 + tapR, 0, 0);
      setBoneRot(rig, "handr", -0.12 + tapR * 1.2, 0, 0);
    } else if (action === "interactComputer") {
      setBoneRot(rig, "spine", 0.09, 0, 0);
      setBoneRot(rig, "head", 0.10, Math.sin(t * 0.9) * 0.08, 0);
      setBoneRot(rig, "upperarml", -0.30, 0.10, 0.10);
      setBoneRot(rig, "forearml", -0.68, 0, 0);
      setBoneRot(rig, "upperarmr", -0.38, -0.14, -0.10);
      setBoneRot(rig, "forearmr", -0.74, Math.sin(t * 2.4) * 0.10, 0);
    } else {
      setBoneRot(rig, "spine", 0.05, 0, 0);
      setBoneRot(rig, "head", 0.04 + Math.sin(t * 0.6) * 0.04, Math.sin(t * 0.4) * 0.10, 0);
      setBoneRot(rig, "upperarml", -0.30, 0.14, 0.10);
      setBoneRot(rig, "forearml", -0.72, 0, 0);
      setBoneRot(rig, "upperarmr", -0.30, -0.14, -0.10);
      setBoneRot(rig, "forearmr", -0.72, 0, 0);
    }
    return;
  }

  if (action === "inspectRack") {
    const lean = 0.12 + Math.sin(t * 0.9) * 0.03;
    setBoneRot(rig, "spine", lean, 0.08, 0);
    setBoneRot(rig, "head", -0.06, Math.sin(t * 1.1) * 0.14, 0);
    setBoneRot(rig, "upperarml", 0.06, 0, 0.08);
    setBoneRot(rig, "forearml", -0.24, 0, 0);
    setBoneRot(rig, "upperarmr", -0.72, -0.12, -0.08);
    setBoneRot(rig, "forearmr", -0.45 + Math.sin(t * 1.6) * 0.08, 0, 0);
    return;
  }

  if (action === "lookAround") {
    const pan = Math.sin(t * 1.15) * 0.42;
    const tilt = Math.sin(t * 0.7) * 0.08;
    setBoneRot(rig, "spine", 0.02, pan * 0.25, 0);
    setBoneRot(rig, "neck", 0, pan * 0.25, 0);
    setBoneRot(rig, "head", tilt, pan * 0.55, Math.sin(t * 0.8) * 0.04);
    setBoneRot(rig, "upperarml", 0.05, 0, 0.09);
    setBoneRot(rig, "upperarmr", 0.05, 0, -0.09);
    setBoneRot(rig, "forearml", -0.22, 0, 0);
    setBoneRot(rig, "forearmr", -0.22, 0, 0);
    return;
  }

  if (action === "checkPhone") {
    setBoneRot(rig, "head", 0.34 + Math.sin(t * 1.2) * 0.02, -0.08, 0);
    setBoneRot(rig, "upperarml", 0.04, 0, 0.10);
    setBoneRot(rig, "forearml", -0.22, 0, 0);
    setBoneRot(rig, "upperarmr", -0.62, -0.26, -0.12);
    setBoneRot(rig, "forearmr", -1.18, 0, 0);
    setBoneRot(rig, "handr", -0.22, 0.25, 0);
    return;
  }

  if (action === "openDoor") {
    const reach = Math.sin(Math.min(1, t * 0.8) * Math.PI);
    setBoneRot(rig, "spine", 0.08 * reach, -0.15 * reach, 0);
    setBoneRot(rig, "upperarmr", -0.95 * reach, -0.15, -0.10);
    setBoneRot(rig, "forearmr", -0.45 * reach, 0, 0);
    setBoneRot(rig, "upperarml", 0.05, 0, 0.08);
    setBoneRot(rig, "forearml", -0.20, 0, 0);
    return;
  }

  if (action === "handGestures") {
    const g1 = Math.sin(t * 2.1);
    const g2 = Math.cos(t * 1.6);
    setBoneRot(rig, "head", 0.04, g2 * 0.12, 0);
    setBoneRot(rig, "upperarml", -0.35 + g1 * 0.12, 0.14, 0.14);
    setBoneRot(rig, "forearml", -0.82 + g2 * 0.18, 0, 0);
    setBoneRot(rig, "upperarmr", -0.42 - g1 * 0.14, -0.16, -0.14);
    setBoneRot(rig, "forearmr", -0.90 - g2 * 0.16, 0, 0);
  }
}
