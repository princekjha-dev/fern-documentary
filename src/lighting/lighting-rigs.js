import * as THREE from "three";

export function buildDarkEnvMap(renderer) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");

  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#10141c");
  grad.addColorStop(0.42, "#1c222e");
  grad.addColorStop(0.52, "#0b0a0b");
  grad.addColorStop(1.0, "#050506");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Subtle softbox specular strips for believable brushed metal highlights
  g.fillStyle = "rgba(232,232,232,0.55)";
  g.fillRect(64, 34, 96, 18);
  g.fillStyle = "rgba(208,33,2,0.45)";
  g.fillRect(320, 54, 110, 22);
  g.fillStyle = "rgba(62,93,230,0.40)";
  g.fillRect(195, 42, 72, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    pmrem.dispose();
    tex.dispose();
    return rt.texture;
  } catch {
    return tex;
  }
}

/**
 * Soft additive volumetric light shaft cone with smooth Fresnel edge fade & vertical falloff.
 */
export function createVolumetricCone({
  topRadius = 0.08,
  bottomRadius = 1.6,
  height = 4.2,
  color = "#D02102",
  opacity = 0.11,
} = {}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 32, 1, true);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(abs(dot(n, v)), 2.1);
        float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float alpha = fresnel * vert * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 10;
  return mesh;
}

export const LIGHTING_PRESETS = {
  crimsonWorkstation: {
    bg: "#090a0d",
    fogColor: "#111319",
    fogDensity: 0.036,
    exposure: 1.12,
    hemi: { sky: "#334257", ground: "#0b0b0d", intensity: 0.62 },
    key: { color: "#e6d8c8", intensity: 2.3, pos: [2.8, 3.6, 2.4] },
    rim: { color: "#D02102", intensity: 2.4, pos: [-2.6, 2.1, -2.0] },
    fill: { color: "#4e6fb8", intensity: 1.35, pos: [0.6, 1.8, 3.2] },
  },
  exteriorDawn: {
    bg: "#101a2c",
    fogColor: "#142034",
    fogDensity: 0.015,
    exposure: 1.24,
    hemi: { sky: "#6889b8", ground: "#1c222b", intensity: 1.18 },
    key: { color: "#c2d8f5", intensity: 3.1, pos: [7.0, 11.0, 8.0] },
    rim: { color: "#e8a454", intensity: 2.6, pos: [-7.0, 5.0, -4.0] },
    fill: { color: "#4e73c4", intensity: 1.85, pos: [0, 3.5, 8.0] },
  },
  coldServerRoom: {
    bg: "#06080c",
    fogColor: "#090e17",
    fogDensity: 0.052,
    exposure: 1.12,
    hemi: { sky: "#273b56", ground: "#07080b", intensity: 0.58 },
    key: { color: "#9ac2eb", intensity: 2.2, pos: [0.5, 4.8, 4.0] },
    rim: { color: "#D02102", intensity: 3.8, pos: [0, 2.2, -4.2] },
    fill: { color: "#3E5DE6", intensity: 2.1, pos: [-3.2, 2.0, 2.0] },
  },
  interrogationOverhead: {
    bg: "#070809",
    fogColor: "#0c0f12",
    fogDensity: 0.048,
    exposure: 1.10,
    hemi: { sky: "#222a33", ground: "#080809", intensity: 0.42 },
    key: { color: "#e5edf5", intensity: 3.8, pos: [0.1, 3.2, 0.2] },
    rim: { color: "#3E5DE6", intensity: 1.6, pos: [-3.0, 2.0, -2.5] },
    fill: { color: "#D02102", intensity: 0.75, pos: [3.2, 1.3, 1.5] },
  },
  nightStreetSodium: {
    bg: "#05070b",
    fogColor: "#0a0d14",
    fogDensity: 0.045,
    exposure: 1.18,
    hemi: { sky: "#1b2840", ground: "#08090c", intensity: 0.55 },
    key: { color: "#e8983e", intensity: 3.1, pos: [-3.5, 5.2, 2.0] },
    rim: { color: "#4FA8C8", intensity: 2.4, pos: [4.0, 3.0, -4.0] },
    fill: { color: "#D02102", intensity: 1.3, pos: [2.2, 1.5, 3.0] },
  },
  vaultSecurity: {
    bg: "#07090d",
    fogColor: "#0c1118",
    fogDensity: 0.04,
    exposure: 1.12,
    hemi: { sky: "#2f3f52", ground: "#090b0f", intensity: 0.62 },
    key: { color: "#d7e6f5", intensity: 2.6, pos: [3.8, 4.4, 4.2] },
    rim: { color: "#D02102", intensity: 3.2, pos: [-3.2, 1.6, -2.4] },
    fill: { color: "#3E5DE6", intensity: 1.5, pos: [2.0, 1.2, -3.0] },
  },
  corporateDusk: {
    bg: "#080a0e",
    fogColor: "#0e1219",
    fogDensity: 0.036,
    exposure: 1.14,
    hemi: { sky: "#3b4c63", ground: "#0c0d10", intensity: 0.65 },
    key: { color: "#dce7f2", intensity: 2.4, pos: [4.0, 4.2, 3.0] },
    rim: { color: "#D9822B", intensity: 2.2, pos: [-4.0, 2.4, -2.5] },
    fill: { color: "#3E5DE6", intensity: 1.2, pos: [0.0, 2.0, 4.0] },
  },
  undergroundCorridor: {
    bg: "#050607",
    fogColor: "#0b0d0e",
    fogDensity: 0.06,
    exposure: 1.15,
    hemi: { sky: "#1e2426", ground: "#060708", intensity: 0.38 },
    key: { color: "#d8e3d5", intensity: 2.8, pos: [0.0, 3.1, 1.5] },
    rim: { color: "#D02102", intensity: 3.6, pos: [0.0, 2.0, -7.0] },
    fill: { color: "#3E5DE6", intensity: 1.1, pos: [0.0, 1.8, 5.5] },
  },
  tacticalMap: {
    bg: "#0b1019",
    fogColor: "#0e1522",
    fogDensity: 0.018,
    exposure: 1.26,
    hemi: { sky: "#567bb3", ground: "#131c2b", intensity: 1.35 },
    key: { color: "#e4edfc", intensity: 3.1, pos: [4.5, 7.5, 4.5] },
    rim: { color: "#D02102", intensity: 3.2, pos: [-4.5, 3.2, -3.5] },
    fill: { color: "#3E5DE6", intensity: 2.6, pos: [3.5, 3.0, -4.0] },
  },
};

export function applyLightingRig(scene, renderer, presetName = "crimsonWorkstation", enableShadows = true) {
  const cfg = LIGHTING_PRESETS[presetName] || LIGHTING_PRESETS.crimsonWorkstation;
  scene.background = new THREE.Color(cfg.bg);
  scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
  renderer.toneMappingExposure = cfg.exposure;

  const rig = new THREE.Group();
  rig.name = "lighting-rig";

  const hemi = new THREE.HemisphereLight(cfg.hemi.sky, cfg.hemi.ground, cfg.hemi.intensity);
  rig.add(hemi);

  const key = new THREE.DirectionalLight(cfg.key.color, cfg.key.intensity);
  key.position.set(...cfg.key.pos);
  if (enableShadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 26;
    const s = 7.5;
    key.shadow.camera.left = -s;
    key.shadow.camera.right = s;
    key.shadow.camera.top = s;
    key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
  }
  rig.add(key);

  const rim = new THREE.PointLight(cfg.rim.color, cfg.rim.intensity, 22, 1.5);
  rim.position.set(...cfg.rim.pos);
  rig.add(rim);

  const fill = new THREE.PointLight(cfg.fill.color, cfg.fill.intensity, 20, 1.5);
  fill.position.set(...cfg.fill.pos);
  rig.add(fill);

  scene.add(rig);
  return { rig, key, rim, fill, hemi, cfg };
}
