import * as THREE from "three";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/**
 * Reusable Cinematic Camera Director.
 * Supports:
 *   dollyIn, dollyOut, orbit, track, overShoulder, macroCloseUp,
 *   overhead, cutaway, rackFocus, handheld, continuousTransition,
 *   matchCut, foregroundOcclusion
 */
export function updateCameraShot(camera, shotSpec, localTime, duration, opts = {}) {
  const u = clamp(duration > 0 ? localTime / duration : 0, 0, 1);
  const s = smooth(u);
  const mode = shotSpec.mode || "dollyIn";

  const basePos = new THREE.Vector3(...(shotSpec.from || [0, 1.8, 5.2]));
  const endPos = new THREE.Vector3(...(shotSpec.to || [0, 1.7, 3.6]));
  const lookFrom = new THREE.Vector3(...(shotSpec.lookFrom || shotSpec.lookAt || [0, 1.2, 0]));
  const lookTo = new THREE.Vector3(...(shotSpec.lookTo || shotSpec.lookAt || [0, 1.2, 0]));

  const pos = new THREE.Vector3();
  const target = new THREE.Vector3().lerpVectors(lookFrom, lookTo, s);
  let fov = shotSpec.fov ?? 38;
  let focusDist = shotSpec.focusDist ?? null;

  switch (mode) {
    case "dollyIn": {
      pos.lerpVectors(basePos, endPos, easeOutCubic(u));
      break;
    }
    case "dollyOut": {
      pos.lerpVectors(basePos, endPos, s);
      break;
    }
    case "orbit": {
      const center = target.clone();
      const radius = shotSpec.radius ?? basePos.distanceTo(center);
      const a0 = shotSpec.startAngle ?? -0.45;
      const a1 = shotSpec.endAngle ?? 0.45;
      const ang = lerp(a0, a1, s);
      const y = lerp(basePos.y, endPos.y, s);
      pos.set(center.x + Math.sin(ang) * radius, y, center.z + Math.cos(ang) * radius);
      break;
    }
    case "track": {
      pos.lerpVectors(basePos, endPos, s);
      break;
    }
    case "overShoulder": {
      const side = shotSpec.side ?? 0.42;
      const shoulderAnchor = new THREE.Vector3(...(shotSpec.shoulder || [side, 1.48, 0.95]));
      pos.copy(shoulderAnchor).lerp(endPos, s * 0.45);
      fov = shotSpec.fov ?? 34;
      break;
    }
    case "macroCloseUp": {
      pos.lerpVectors(basePos, endPos, easeOutCubic(u));
      fov = shotSpec.fov ?? 28;
      focusDist = pos.distanceTo(target);
      break;
    }
    case "overhead": {
      const h0 = shotSpec.heightFrom ?? 7.8;
      const h1 = shotSpec.heightTo ?? 6.2;
      pos.set(lerp(basePos.x, endPos.x, s), lerp(h0, h1, s), lerp(basePos.z, endPos.z, s) + 0.08);
      fov = shotSpec.fov ?? 34;
      break;
    }
    case "cutaway": {
      // Architectural elevated side-section sweep
      pos.lerpVectors(basePos, endPos, s);
      fov = shotSpec.fov ?? 32;
      break;
    }
    case "rackFocus": {
      pos.lerpVectors(basePos, endPos, s * 0.25);
      const nearD = shotSpec.nearFocus ?? 1.8;
      const farD = shotSpec.farFocus ?? 6.2;
      focusDist = lerp(nearD, farD, smooth(clamp((u - 0.25) / 0.5, 0, 1)));
      break;
    }
    case "handheld": {
      pos.lerpVectors(basePos, endPos, s);
      const amp = shotSpec.handheldAmp ?? 0.018;
      pos.x += (Math.sin(localTime * 1.9) * 0.6 + Math.sin(localTime * 4.3) * 0.4) * amp;
      pos.y += (Math.cos(localTime * 2.4) * 0.7 + Math.sin(localTime * 5.1) * 0.3) * amp * 0.8;
      target.x += Math.sin(localTime * 1.5) * amp * 0.5;
      target.y += Math.cos(localTime * 2.1) * amp * 0.4;
      break;
    }
    case "foregroundOcclusion": {
      // Smooth lateral slide passing behind a foreground pillar/blinds/rack
      pos.lerpVectors(basePos, endPos, s);
      break;
    }
    case "continuousTransition":
    case "matchCut":
    default: {
      pos.lerpVectors(basePos, endPos, s);
      break;
    }
  }

  // Subtle organic breathing drift on non-overhead shots (prevents frozen camera)
  if (mode !== "overhead" && mode !== "handheld") {
    const micro = shotSpec.microDrift ?? 0.006;
    pos.x += Math.sin(localTime * 0.85) * micro;
    pos.y += Math.cos(localTime * 0.65) * micro * 0.6;
  }

  // Safety collision bounds to prevent clipping floor/walls
  const bounds = opts.bounds || { minX: -14, maxX: 14, minY: 0.25, maxY: 16, minZ: -18, maxZ: 18 };
  pos.x = clamp(pos.x, bounds.minX, bounds.maxX);
  pos.y = clamp(pos.y, bounds.minY, bounds.maxY);
  pos.z = clamp(pos.z, bounds.minZ, bounds.maxZ);

  camera.position.copy(pos);
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(target);

  return {
    focusDistance: focusDist ?? pos.distanceTo(target),
    progress: u,
  };
}
