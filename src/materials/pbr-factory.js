import * as THREE from "three";

export function createRng(seedStr = "fern") {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEX_CACHE = new Map();

function makeCanvasTex(key, w, h, drawFn, { repeat = [1, 1], srgb = true } = {}) {
  const cacheKey = `${key}:${w}x${h}:${repeat[0]}x${repeat[1]}`;
  if (TEX_CACHE.has(cacheKey)) return TEX_CACHE.get(cacheKey);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  drawFn(ctx, w, h, createRng(key));
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.userData.sharedCache = true;
  TEX_CACHE.set(cacheKey, tex);
  return tex;
}

export function clearTextureCache() {
  for (const tex of TEX_CACHE.values()) tex.dispose();
  TEX_CACHE.clear();
}

export function createConcreteMaterial(opts = {}) {
  const color = opts.color || "#3a3b40";
  const repeat = opts.repeat || [3, 3];
  const map = makeCanvasTex(`concrete-map-${color}`, 512, 512, (g, w, h, rng) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = rng() * w, y = rng() * h, r = 1 + rng() * 3.5;
      g.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.065)";
      g.fillRect(x, y, r, r);
    }
    // Expansion joints & subtle water/grime streaks
    g.strokeStyle = "rgba(0,0,0,0.22)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    for (let s = 0; s < 14; s++) {
      const x = rng() * w;
      g.fillStyle = "rgba(0,0,0,0.04)";
      g.fillRect(x, 0, 4 + rng() * 14, h * (0.3 + rng() * 0.6));
    }
  }, { repeat, srgb: true });

  const bump = makeCanvasTex("concrete-bump", 256, 256, (g, w, h, rng) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = Math.floor(95 + rng() * 65);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat, srgb: false });

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: opts.bumpScale ?? 0.015,
    roughness: opts.roughness ?? 0.88,
    metalness: opts.metalness ?? 0.05,
  });
}

export function createWetAsphaltMaterial(repeat = [6, 6]) {
  const map = makeCanvasTex("wet-asphalt-map", 512, 512, (g, w, h, rng) => {
    g.fillStyle = "#16171a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5500; i++) {
      const v = Math.floor(14 + rng() * 24);
      g.fillStyle = `rgb(${v},${v},${v + 2})`;
      g.fillRect(rng() * w, rng() * h, 1.5, 1.5);
    }
  }, { repeat, srgb: true });

  const rough = makeCanvasTex("wet-asphalt-rough", 512, 512, (g, w, h, rng) => {
    g.fillStyle = "#d0d0d0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      const px = rng() * w, py = rng() * h, rx = 30 + rng() * 90, ry = 20 + rng() * 65;
      const grad = g.createRadialGradient(px, py, 4, px, py, rx);
      grad.addColorStop(0, "rgba(25,25,25,0.9)");
      grad.addColorStop(1, "rgba(200,200,200,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat, srgb: false });

  return new THREE.MeshStandardMaterial({
    map,
    roughnessMap: rough,
    roughness: 0.72,
    metalness: 0.14,
  });
}

export function createBrushedMetalMaterial(opts = {}) {
  const color = opts.color || "#3a404a";
  const repeat = opts.repeat || [2, 2];
  const map = makeCanvasTex(`metal-${color}`, 256, 256, (g, w, h, rng) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
      g.fillRect(0, y, w, 1);
    }
    // subtle wear scratches
    g.strokeStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      const x = rng() * w, y = rng() * h;
      g.moveTo(x, y);
      g.lineTo(x + (rng() - 0.5) * 45, y + (rng() - 0.5) * 10);
      g.stroke();
    }
  }, { repeat, srgb: true });

  return new THREE.MeshStandardMaterial({
    map,
    roughness: opts.roughness ?? 0.36,
    metalness: opts.metalness ?? 0.82,
  });
}

export function createDarkWoodMaterial(opts = {}) {
  const color = opts.color || "#2c1e16";
  const repeat = opts.repeat || [2, 2];
  const map = makeCanvasTex(`wood-${color}`, 512, 256, (g, w, h, rng) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = rng() > 0.45 ? "rgba(0,0,0,0.12)" : "rgba(255,210,170,0.03)";
      g.fillRect(0, y, w, 1 + rng() * 2);
    }
    g.strokeStyle = "rgba(0,0,0,0.25)";
    for (let x = 0; x < w; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
  }, { repeat, srgb: true });

  return new THREE.MeshStandardMaterial({
    map,
    roughness: opts.roughness ?? 0.58,
    metalness: 0.04,
  });
}

export function createServerPerforatedMaterial() {
  const map = makeCanvasTex("server-grill", 256, 512, (g, w, h) => {
    g.fillStyle = "#101216";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#040507";
    for (let y = 8; y < h; y += 10) {
      for (let x = 8; x < w; x += 10) {
        g.fillRect(x, y, 5, 5);
      }
    }
    // Rack unit dividers
    g.fillStyle = "#1f232a";
    for (let y = 0; y < h; y += 32) {
      g.fillRect(0, y, w, 3);
    }
  }, { repeat: [1, 2], srgb: true });

  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.44,
    metalness: 0.72,
  });
}

export function createMonitorScreenMaterial(opts = {}) {
  const mode = opts.mode || "terminal";
  const accent = opts.accent || "#D02102";
  const tex = makeCanvasTex(`screen-${mode}-${accent}`, 640, 400, (g, w, h, rng) => {
    g.fillStyle = "#080b10";
    g.fillRect(0, 0, w, h);
    if (mode === "terminal") {
      // Realistic fictional municipal transit network telemetry interface (zero placeholder bars!)
      g.fillStyle = "#121722";
      g.fillRect(0, 0, w, 34);
      g.fillStyle = accent;
      g.fillRect(14, 11, 12, 12);
      g.fillStyle = "#E8E8E8";
      g.font = "bold 14px monospace";
      g.fillText("TRANSIT-NET MON v3.2  //  SUBLEVEL-B2 ALERT", 36, 22);

      // Left table: real readable port & packet metrics
      g.strokeStyle = "#242c3c";
      g.strokeRect(16, 48, 370, 200);
      g.fillStyle = "#7F8FA8";
      g.font = "12px monospace";
      g.fillText("NODE           PWR     PKTS/HR    STATE", 28, 70);
      const rows = [
        ["B2-SW-01", "0.4 kW", "  1,120", "NORMAL", false],
        ["B2-SW-02", "0.3 kW", "    890", "NORMAL", false],
        ["B2-RACK-14", "4.2 kW", " 14,280", "ROGUE_TX", true],
        ["B2-GW-09", "0.2 kW", "    410", "RELAY", false],
        ["RELAY-409", "1.1 kW", " 14,280", "UNREG", true],
      ];
      rows.forEach(([n, kw, pk, st, alert], idx) => {
        const y = 98 + idx * 28;
        if (alert) {
          g.fillStyle = "rgba(208,33,2,0.18)";
          g.fillRect(22, y - 16, 358, 22);
        }
        g.fillStyle = alert ? "#EF411A" : "#BFBDBD";
        g.fillText(`${n.padEnd(12)} ${kw.padEnd(7)} ${pk.padEnd(9)} ${st}`, 28, y);
      });

      // Right gauge: live traffic spike waveform
      g.strokeStyle = "#242c3c";
      g.strokeRect(400, 48, 222, 200);
      g.fillStyle = "#E8E8E8";
      g.fillText("02:14 SPIKE (4.2 kW)", 414, 70);
      g.strokeStyle = "#3E5DE6";
      g.lineWidth = 2;
      g.beginPath();
      const pts = [210, 208, 205, 207, 195, 130, 88, 92, 85, 90, 96];
      pts.forEach((py, i) => {
        const px = 414 + i * 19;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      });
      g.stroke();
      g.fillStyle = accent;
      g.fillRect(414, 218, 194, 18);
      g.fillStyle = "#FFFFFF";
      g.font = "bold 11px monospace";
      g.fillText("ALERT: UNREGISTERED MAC", 422, 231);

      // Bottom log strip
      g.fillStyle = "#10141d";
      g.fillRect(16, 262, 606, 120);
      g.fillStyle = "#95A4BC";
      g.font = "12px monospace";
      g.fillText("02:14:01.084  ARP  WHO-HAS 10.84.19.1 -> B2-RACK-14", 26, 288);
      g.fillStyle = "#EF411A";
      g.fillText("02:14:04.219  OUT  14,280 PKTS/HR -> RELAY-409.LOCAL [ENCRYPTED]", 26, 314);
      g.fillStyle = "#95A4BC";
      g.fillText("02:14:09.512  SYS  MAINTENANCE LEDGER MISMATCH: 0 EXPECTED", 26, 340);
    } else if (mode === "meter") {
      g.fillStyle = "#0a0e10";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#324048";
      g.lineWidth = 4;
      g.strokeRect(18, 18, w - 36, h - 36);
      g.fillStyle = "#8ea0a8";
      g.font = "bold 20px monospace";
      g.fillText("SUBLEVEL B2 // CIRCUIT 14 METER", 40, 62);
      g.fillStyle = "#EF411A";
      g.font = "bold 88px monospace";
      g.fillText("4.20 kW", 40, 186);
      g.fillStyle = "#BFBDBD";
      g.font = "22px monospace";
      g.fillText("EXPECTED LOAD: 0.00 kW  [BREAKER ON]", 40, 250);
      g.fillStyle = "#D02102";
      g.fillRect(40, 288, 540, 54);
      g.fillStyle = "#FFFFFF";
      g.font = "bold 24px monospace";
      g.fillText("STATUS: UNAUTHORIZED DRAW", 60, 323);
    } else if (mode === "cctv") {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#1c2329");
      grad.addColorStop(1, "#0b0e12");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(191,189,189,0.22)";
      g.strokeRect(18, 22, w - 36, h - 44);
      g.fillStyle = accent;
      g.beginPath();
      g.arc(36, 40, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#e8e8e8";
      g.font = "bold 16px monospace";
      g.fillText("REC // CAM-04 SUBLEVEL B2", 52, 46);
      g.strokeStyle = "rgba(140,180,200,0.32)";
      g.beginPath();
      g.moveTo(40, h - 30); g.lineTo(220, 135); g.lineTo(420, 135); g.lineTo(w - 40, h - 30);
      g.stroke();
    } else {
      g.strokeStyle = "rgba(62,93,230,0.22)";
      for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = "#BFBDBD";
      g.font = "bold 14px monospace";
      g.fillText("UPLINK ROUTE: CONCOURSE -> RELAY-409.LOCAL", 24, 30);
      g.strokeStyle = "#3E5DE6";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(80, 290); g.quadraticCurveTo(280, 70, 540, 175);
      g.stroke();
      for (const [px, py, c] of [[80, 290, "#BFBDBD"], [295, 162, "#3E5DE6"], [540, 175, accent]]) {
        g.fillStyle = c;
        g.beginPath(); g.arc(px, py, 8, 0, Math.PI * 2); g.fill();
      }
    }
  }, { repeat: [1, 1], srgb: true });

  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: opts.emissiveIntensity ?? 1.15,
    roughness: 0.24,
    metalness: 0.12,
  });
}

export function createDocumentMaterial(label = "CASE FILE #409") {
  const map = makeCanvasTex(`doc-${label}`, 256, 320, (g, w, h) => {
    g.fillStyle = "#dad4c4";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#18181a";
    g.font = "bold 16px monospace";
    g.fillText(label, 20, 34);
    for (let y = 60; y < h - 30; y += 18) {
      g.fillStyle = y === 132 || y === 204 ? "#0b0a0b" : "#555450";
      g.fillRect(20, y, (y % 36 === 0 ? 150 : 200), y === 132 || y === 204 ? 12 : 6);
    }
    g.strokeStyle = "#D02102";
    g.lineWidth = 3;
    g.strokeRect(140, 240, 92, 34);
    g.fillStyle = "#D02102";
    g.font = "bold 13px monospace";
    g.fillText("CONFIDENTIAL", 145, 262);
  }, { repeat: [1, 1], srgb: true });

  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.86,
    metalness: 0.0,
  });
}

export function disposeObjectTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      for (const k of ["map", "bumpMap", "roughnessMap", "metalnessMap", "emissiveMap", "normalMap"]) {
        const tex = m[k];
        if (tex && !tex.userData?.sharedCache) tex.dispose();
      }
      m.dispose();
    }
  });
}
