import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  classifyNarrativeBeat,
  selectEnvironmentForBeat,
  pickCameraMode,
} from "./retention-director.mjs";
import { ShotRegistry } from "./shot-registry.mjs";
import { exportSrtFromShots } from "../subtitles/subtitle-engine.mjs";

export function parseSrt(srtText) {
  const blocks = srtText.trim().split(/\r?\n\r?\n+/);
  const cues = [];
  const toSec = (ts) => {
    const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
  };
  for (const blk of blocks) {
    const lines = blk.split(/\r?\n/);
    const timeLine = lines.find((l) => l.includes("-->"));
    if (!timeLine) continue;
    const [a, b] = timeLine.split("-->");
    const text = lines.slice(lines.indexOf(timeLine) + 1).join(" ").replace(/<[^>]+>/g, "").trim();
    if (text) cues.push({ start: toSec(a), end: toSec(b), text });
  }
  return cues;
}

export function probeAudioDuration(audioPath) {
  if (!audioPath || !fs.existsSync(audioPath)) return null;
  const out = execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", audioPath,
  ], { encoding: "utf8" });
  const v = Number(out.trim());
  return Number.isFinite(v) && v > 0 ? v : null;
}

function extractEntities(text) {
  const urls = text.match(/\b[a-z0-9-]+\.(?:local|internal|onion|net|org|io|com)\b/gi) || [];
  const numbers = text.match(/\$?\d[\d,]*(?:\.\d+)?(?:\s*(?:kW|MW|GB|TB|packets?|pkts|ms|hours?|years?|million|thousand|%))?/gi) || [];
  const years = text.match(/\b(?:19|20)\d{2}\b/g) || [];
  const names = text.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) || [];
  return { urls, numbers, years, names };
}

function parseScriptBlocks(scriptText) {
  const lines = scriptText.split(/\r?\n/);
  const items = [];
  let currentChapter = "Cold Open";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || (line.startsWith("# ") && items.length === 0 && !line.includes("."))) {
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      currentChapter = line.replace(/^#{1,3}\s+/, "").trim();
      continue;
    }
    const directives = {};
    const clean = line.replace(/\[([a-zA-Z]+):([^\]]+)\]/g, (_, k, v) => {
      directives[k.toLowerCase()] = v.trim();
      return "";
    }).trim();
    if (!clean) continue;

    if (Object.keys(directives).length > 0) {
      items.push({ chapter: currentChapter, text: clean, directives });
    } else {
      const protectedText = clean
        .replace(/\b(a\.m\.|p\.m\.|U\.S\.|Dr\.|Mr\.|Ms\.|St\.)/gi, (m) => m.replace(/\./g, "\u0000"))
        .replace(/(\d)\.(\d)/g, "$1\u0000$2");
      const sentences = protectedText.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [protectedText];
      for (const sent of sentences) {
        const s = sent.replace(/\u0000/g, ".").trim();
        if (s.length < 4) continue;
        items.push({ chapter: currentChapter, text: s, directives: {} });
      }
    }
  }
  return items;
}

const CAMERA_SLOTS = {
  "workstation-alert-closeup": { mode: "dollyOut", from: [-0.46, 1.19, -0.15], to: [-1.32, 1.54, 1.38], lookAt: [-0.30, 1.14, -0.78], fov: 36 },
  "workstation-over-shoulder": { mode: "overShoulder", from: [-1.38, 1.58, 1.48], to: [-1.12, 1.52, 1.06], lookAt: [-0.12, 1.12, -0.75], fov: 40 },
  "workstation-wide": { mode: "dollyIn", from: [1.65, 1.55, 2.25], to: [0.85, 1.42, 1.15], lookAt: [-0.1, 1.1, -0.6], fov: 40 },
  "exterior-establishing": { mode: "dollyIn", from: [-7.2, 3.0, 13.5], to: [-3.4, 2.5, 8.2], lookAt: [0.0, 3.0, -7.2], fov: 38 },
  "exterior-dawn-reveal": { mode: "dollyOut", from: [4.2, 1.8, 3.2], to: [8.4, 3.4, 12.2], lookAt: [0.5, 2.8, -7.0], fov: 40 },
  "city-street-dolly-out": { mode: "dollyOut", from: [0.8, 1.55, -1.8], to: [-0.9, 2.45, 6.2], lookAt: [0, 1.8, -11.5], fov: 40 },
  "corridor-door-entry": { mode: "track", from: [-0.85, 1.45, 1.8], to: [-0.45, 1.45, -1.6], lookAt: [0.1, 1.35, -12.0], fov: 38 },
  "server-meter-closeup": { mode: "dollyIn", from: [-0.15, 1.54, -4.92], to: [-0.55, 1.52, -5.45], lookAt: [-1.55, 1.58, -6.0], fov: 36 },
  "server-switch-macro": { mode: "dollyIn", from: [0.45, 1.58, -4.15], to: [0.82, 1.50, -5.15], lookAt: [1.55, 1.45, -6.35], fov: 34 },
  "server-meter-macro": { mode: "macroCloseUp", from: [0.22, 1.54, -5.05], to: [-0.28, 1.50, -5.65], lookAt: [-1.55, 1.42, -6.0], fov: 36 },
  "server-cables-macro": { mode: "orbit", from: [0.25, 1.85, -4.8], to: [0.55, 1.78, -5.8], lookAt: [1.55, 1.75, -6.4], fov: 32 },
  "server-empty-bay": { mode: "macroCloseUp", from: [0.05, 1.48, -5.05], to: [0.42, 1.36, -5.68], lookAt: [1.72, 1.25, -6.4], fov: 36 },
  "server-aisle-wide": { mode: "dollyIn", from: [0.32, 1.55, 2.2], to: [0.10, 1.48, -0.8], lookAt: [0.15, 1.25, -5.8], fov: 38 },
  "investigation-corkboard": { mode: "rackFocus", from: [-1.1, 1.55, 2.2], to: [0.1, 1.65, 0.8], lookAt: [0, 1.85, -2.6], fov: 36 },
  "security-console": { mode: "overShoulder", from: [-1.2, 1.5, 1.6], to: [0.3, 1.45, 0.5], lookAt: [0, 1.55, -2.3], fov: 36 },
  "map-overhead": { mode: "overhead", from: [0.4, 5.2, 6.2], to: [-0.4, 3.2, 3.8], lookAt: [0.2, 0.35, 0], heightFrom: 7.4, heightTo: 5.0, fov: 35 },
};

function buildCameraSpec(env, mode, slotName, idx) {
  if (slotName && CAMERA_SLOTS[slotName]) {
    return { ...CAMERA_SLOTS[slotName] };
  }
  const defaults = {
    "dark-computer-workstation": CAMERA_SLOTS["workstation-over-shoulder"],
    "exterior-transit-building": CAMERA_SLOTS["exterior-establishing"],
    "underground-corridor": CAMERA_SLOTS["corridor-door-entry"],
    "underground-server-facility": CAMERA_SLOTS["server-aisle-wide"],
    "criminal-investigation-room": CAMERA_SLOTS["investigation-corkboard"],
    "security-control-room": CAMERA_SLOTS["security-console"],
    "geographic-map-env": CAMERA_SLOTS["map-overhead"],
    "bank-vault": { mode, from: [0.8, 1.5, 2.8], to: [-0.2, 1.5, 0.4], lookAt: [0, 1.45, -3.6] },
    "city-street-night": { mode, from: [0.8, 1.65, 4.2], to: [-0.5, 1.55, -2.2], lookAt: [0, 1.35, -8.5] },
    "warehouse": { mode, from: [-2.2, 2.2, 4.5], to: [0.8, 1.6, -1.5], lookAt: [0, 1.4, -6.5] },
    "police-interrogation-room": { mode, from: [-1.3, 1.48, 2.4], to: [0.35, 1.42, 1.3], lookAt: [0, 1.15, -0.3] },
    "corporate-office": { mode, from: [1.5, 1.55, 2.4], to: [-0.3, 1.42, 1.0], lookAt: [0, 1.1, -0.6] },
    "residential-interior": { mode, from: [1.4, 1.55, 2.8], to: [-0.2, 1.48, 1.2], lookAt: [-0.6, 1.35, -2.2] },
  };
  const base = defaults[env] || CAMERA_SLOTS["workstation-over-shoulder"];
  return { ...base, mode: mode || base.mode };
}

function assignCharacterForShot(env, beatType, text, directives, slotName) {
  if (directives.char === "none" || slotName === "server-meter-macro" || slotName === "server-meter-closeup" || slotName === "server-switch-macro" || slotName === "server-empty-bay" || slotName === "server-cables-macro" || slotName === "city-street-dolly-out") {
    return null;
  }
  if (directives.char) {
    const [role, action] = directives.char.split(":");
    const pos = env === "dark-computer-workstation" ? [0.16, 0, 0.26] : [0, 0, 0.15];
    return { role: role || "investigator", action: action || "idle", pos, rotY: Math.PI };
  }
  const s = text.toLowerCase();
  if (env === "geographic-map-env" || env === "exterior-transit-building" || beatType === "technical") return null;
  if (env === "dark-computer-workstation") {
    return { role: "operator", action: "type", pos: [0.16, 0, 0.26], rotY: Math.PI };
  }
  if (env === "underground-corridor") {
    return { role: "engineer", action: "openDoor", pos: [0, 0, -1.8], rotY: Math.PI };
  }
  if (env === "underground-server-facility") {
    return { role: "engineer", action: "inspectRack", pos: [0.65, 0, -6.2], rotY: -Math.PI / 2 };
  }
  if (env === "police-interrogation-room") {
    return { role: "subject", action: "sit", pos: [0, 0, -0.65], rotY: 0 };
  }
  if (env === "city-street-night") {
    return { role: "investigator", action: "checkPhone", prop: "phone", pos: [-1.2, 0.16, -1.2], rotY: 0.35 };
  }
  if (env === "security-control-room") {
    return { role: "operator", action: "interactComputer", pos: [0, 0, -0.32], rotY: Math.PI };
  }
  return s.includes("walk")
    ? { role: "investigator", action: "walk", walkFrom: [-0.4, 0, 0.4], walkTo: [0.2, 0, -2.4], pos: [0, 0, 0], rotY: Math.PI }
    : { role: "investigator", action: "lookAround", pos: [0.3, 0, 0.25], rotY: Math.PI - 0.3 };
}

function buildOverlayForBeat(beatType, text, entities, directives) {
  if (directives.overlay === "none") return [];
  if (directives.overlay) {
    const kind = directives.overlay;
    if (kind === "quoteCapsule") return [{ type: "quoteCapsule", text: text.toLowerCase().replace(/[.!?]+$/, "") }];
    if (kind === "browserReconstruction") return [{ type: "browserReconstruction", url: entities.urls[0] || "relay-409.local" }];
    if (kind === "investigationGraph") return [{ type: "investigationGraph" }];
    if (kind === "redUrlBox") return [{ type: "redUrlBox", url: entities.urls[0] || "relay-409.local" }];
    if (kind === "dossierPortrait") return [{ type: "dossierPortrait", name: entities.names[0] || "Marcus Hale" }];
    if (kind === "geoInvestigation") return [{ type: "geoInvestigation", title: "MUNICIPAL RELAY CORRIDOR" }];
    if (kind === "digitalEvidence") return [{ type: "digitalEvidence" }];
    if (kind === "evidenceComparison") return [{ type: "evidenceComparison" }];
    if (kind === "documentRedaction") return [{ type: "documentRedaction" }];
    if (kind === "surveillanceRecon") return [{ type: "surveillanceRecon" }];
    if (kind === "buildingCutaway") return [{ type: "buildingCutaway" }];
    if (kind === "emptyDriveBay") return [{ type: "emptyDriveBay" }];
    if (kind === "animatedStat") {
      const num = entities.numbers.length ? (parseInt(entities.numbers[0].replace(/[^\d]/g, ""), 10) || 14280) : 14280;
      return [{ type: "animatedStat", value: num, label: "PACKETS CAPTURED / HR" }];
    }
  }

  if (entities.urls.length > 0 && /click|open|address|connect|page|domain/.test(text.toLowerCase())) {
    return [{ type: "redUrlBox", url: entities.urls[0] }];
  }
  if (beatType === "contradiction") {
    return [{ type: "evidenceComparison" }];
  }
  if (beatType === "discovery" && entities.numbers.length > 0) {
    const num = parseInt(entities.numbers[0].replace(/[^\d]/g, ""), 10) || 14280;
    return [{ type: "animatedStat", value: num, label: "PACKETS CAPTURED / HR" }];
  }
  if (beatType === "stakes" && text.length < 75) {
    return [{ type: "quoteCapsule", text: text.toLowerCase().replace(/[.!?]+$/, "") }];
  }
  if (entities.names.length > 0) {
    return [{ type: "evidenceLabel", text: entities.names[0] }];
  }
  return [];
}

export function buildProductionPlan({
  projectDir,
  title = "Investigative Documentary",
  scriptPath,
  voiceoverPath,
  srtPath,
  maxChunkDurationSec = 18,
  includeSubtitles = true,
}) {
  const scriptText = fs.readFileSync(scriptPath, "utf8");
  const audioDur = probeAudioDuration(voiceoverPath);
  const srtCues = srtPath && fs.existsSync(srtPath) ? parseSrt(fs.readFileSync(srtPath, "utf8")) : [];
  const rawBeats = parseScriptBlocks(scriptText);

  const totalDur = audioDur || (srtCues.length ? srtCues[srtCues.length - 1].end + 1.0 : rawBeats.length * 4.5);
  const totalWords = rawBeats.reduce((acc, b) => acc + b.text.split(/\s+/).length, 0) || 1;
  let cursor = 0;
  let prevEnv = null;
  let prevCam = null;

  const registry = new ShotRegistry();
  const shots = [];
  const sfxCues = [];

  for (let i = 0; i < rawBeats.length; i++) {
    const b = rawBeats[i];
    const words = b.text.split(/\s+/).length;
    let start, end;
    if (srtCues.length === rawBeats.length) {
      start = srtCues[i].start;
      end = i === rawBeats.length - 1 ? Math.max(srtCues[i].end, totalDur) : srtCues[i + 1].start;
    } else {
      const share = (words / totalWords) * totalDur;
      start = cursor;
      end = i === rawBeats.length - 1 ? totalDur : +(cursor + share).toFixed(3);
      cursor = end;
    }

    const beatType = classifyNarrativeBeat(b.text, i, rawBeats.length, start);
    const env = b.directives.env || selectEnvironmentForBeat(b.text, beatType, prevEnv);
    const slotName = b.directives.slot || null;
    const camMode = b.directives.cam || pickCameraMode(beatType, i, prevCam);
    const entities = extractEntities(b.text);
    const character = assignCharacterForShot(env, beatType, b.text, b.directives, slotName);
    const overlays = buildOverlayForBeat(beatType, b.text, entities, b.directives);
    const transition = b.directives.transition || (beatType === "revelation" || overlays.some((o) => o.type === "browserReconstruction") ? "glitchFlash" : i === 0 ? "dipToBlack" : "hardCut");

    const candidate = {
      id: `shot-${String(i + 1).padStart(3, "0")}`,
      chapter: b.chapter,
      beatType,
      start: +start.toFixed(3),
      end: +end.toFixed(3),
      environment: env,
      cameraSlot: slotName,
      lighting: b.directives.lighting || null,
      character,
      camera: buildCameraSpec(env, camMode, slotName, i),
      overlays,
      subtitle: includeSubtitles ? b.text : "",
      sourceRef: overlays.some((o) => o.type === "browserReconstruction" || o.type === "quoteCapsule") ? "SIMULATED RECONSTRUCTION" : null,
      transition,
      visualPurpose: `${beatType}: ${b.chapter}`,
      isIntentionalCallback: b.directives.callback === "true",
    };

    // Build fallback alternative composition in case ShotRegistry flags accidental repetition
    const altSlot = env === "underground-server-facility" ? "server-cables-macro" : "workstation-wide";
    const altCandidate = {
      ...candidate,
      cameraSlot: altSlot,
      camera: buildCameraSpec(env, pickCameraMode(beatType, i + 2, camMode), altSlot, i + 1),
    };

    const { shot } = registry.registerShot(candidate, [altCandidate]);
    shots.push(shot);

    if (i > 0 && shot.transition === "glitchFlash") {
      sfxCues.push({ t: +shot.start.toFixed(3), kind: "shutter_cut", gain: 0.38 });
    }
    if (beatType === "revelation" || beatType === "contradiction") {
      sfxCues.push({ t: +(shot.start + 0.05).toFixed(3), kind: "tension_impact", gain: 0.50 });
    }
    if (shot.character?.action === "type") {
      sfxCues.push({ t: +(shot.start + 0.2).toFixed(3), kind: "typing_mech", gain: 0.32 });
    }
    if (shot.character?.action === "openDoor") {
      sfxCues.push({ t: +(shot.start + 0.3).toFixed(3), kind: "door_heavy", gain: 0.42 });
    }
    if (shot.character?.action === "walk") {
      sfxCues.push({ t: +(shot.start + 0.15).toFixed(3), kind: "footstep_concrete", gain: 0.36 });
    }
    if (shot.overlays.some((o) => o.type === "redUrlBox")) {
      sfxCues.push({ t: +Math.max(shot.start, shot.end - 0.45).toFixed(3), kind: "mouse_click", gain: 0.50 });
    }

    prevEnv = shot.environment;
    prevCam = shot.camera?.mode;
  }

  // Group shots into memory-safe chunks <= maxChunkDurationSec
  const chunks = [];
  let curShots = [];
  let chunkStart = 0;
  for (const shot of shots) {
    if (curShots.length > 0 && (shot.end - chunkStart) > maxChunkDurationSec) {
      chunks.push({ index: chunks.length, start: chunkStart, end: curShots[curShots.length - 1].end, shots: curShots });
      curShots = [];
      chunkStart = shot.start;
    }
    if (curShots.length === 0) chunkStart = shot.start;
    curShots.push(shot);
  }
  if (curShots.length > 0) {
    chunks.push({ index: chunks.length, start: chunkStart, end: curShots[curShots.length - 1].end, shots: curShots });
  }

  const plan = {
    title,
    totalDuration: +totalDur.toFixed(3),
    fps: 25,
    chunks,
    shots,
    sfxCues,
  };

  fs.writeFileSync(path.join(projectDir, "production-plan.json"), JSON.stringify(plan, null, 2));
  fs.writeFileSync(path.join(projectDir, "shot-registry.json"), JSON.stringify(registry.exportRegistry(), null, 2));
  fs.writeFileSync(path.join(projectDir, "subtitles.exported.srt"), exportSrtFromShots(shots));
  return plan;
}
