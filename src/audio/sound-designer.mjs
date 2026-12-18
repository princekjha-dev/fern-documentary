import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { SKILL_ROOT } from "../engine/runtime-config.mjs";

const AUDIO_CACHE = path.join(SKILL_ROOT, "assets", "audio");

const EARSHOT_RECIPES = {
  footstep_concrete: "footsteps on concrete",
  typing_mech: "typing on a mechanical keyboard, 3 seconds",
  mouse_click: "a crisp mouse click",
  door_heavy: "a heavy metal door shutting",
  shutter_cut: "a camera shutter",
  room_tone_server: "electrical hum, 10 seconds",
  street_night: "a quiet city street at night, 10 seconds",
  tension_impact: "a deep heavy impact",
};

export function ensureSfxBank() {
  fs.mkdirSync(AUDIO_CACHE, { recursive: true });
  const paths = {};
  for (const [name, prompt] of Object.entries(EARSHOT_RECIPES)) {
    const out = path.join(AUDIO_CACHE, `${name}.wav`);
    if (!fs.existsSync(out)) {
      try {
        execFileSync("earshot", ["make", prompt, "-o", out], { stdio: "pipe" });
      } catch {
        // Fallback deterministic silence/pulse if earshot unavailable
        generateToneWav(out, 1.0, 55, 0.08);
      }
    }
    paths[name] = out;
  }
  return paths;
}

function writeWavInt16(outPath, samples, sampleRate = 48000) {
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outPath, buf);
}

function generateToneWav(outPath, durationSec, freq, amp = 0.25) {
  const sr = 48000;
  const n = Math.floor(durationSec * sr);
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 3.5);
    samples[i] = Math.sin(2 * Math.PI * freq * t) * amp * env;
  }
  writeWavInt16(outPath, samples, sr);
}

/**
 * Generates a deterministic dark investigative underscore bed (D-minor sub drone,
 * subtle rhythmic tension pulse, and controlled harmonic shimmer) matching `durationSec`.
 */
export function generateUnderscoreMusic(outPath, durationSec) {
  const sr = 48000;
  const n = Math.ceil(durationSec * sr);
  const samples = new Float32Array(n);
  // D1 (36.71 Hz), A1 (55 Hz), D2 (73.42 Hz), F2 (87.31 Hz), E2 (82.41 Hz)
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 2.0));
    const swell = 0.65 + 0.35 * Math.sin(t * 0.28);

    // Deep sub-bass + moody fifth drone
    const sub = Math.sin(2 * Math.PI * 36.71 * t) * 0.28 + Math.sin(2 * Math.PI * 55.0 * t) * 0.16;
    // Tension minor 2nd / minor 3rd pad alternating slowly
    const phase = Math.sin(t * 0.14);
    const padFreq = phase > 0 ? 146.83 : 174.61;
    const pad = Math.sin(2 * Math.PI * padFreq * t) * 0.09 + Math.sin(2 * Math.PI * (padFreq * 1.498) * t) * 0.05;
    // Subtle dark 75 BPM pulse
    const beatPos = (t * 1.25) % 1;
    const pulse = Math.exp(-beatPos * 7.5) * Math.sin(2 * Math.PI * 73.42 * t) * 0.18;

    samples[i] = (sub + pad + pulse) * swell * fadeIn * fadeOut * 0.65;
  }
  writeWavInt16(outPath, samples, sr);
  return outPath;
}
