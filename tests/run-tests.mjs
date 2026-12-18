#!/usr/bin/env node
/**
 * Automated validation & smoke test suite for fern-documentary.
 * Validates configs, assets, imports, shot registry, subtitles, SSIM/dHash, archival parser, and doc links.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { SKILL_ROOT, loadJsonConfig } from "../src/engine/runtime-config.mjs";
import { ShotRegistry } from "../src/director/shot-registry.mjs";
import { segmentSubtitleLines } from "../src/subtitles/subtitle-engine.mjs";
import { computeDHash, hammingHex, computeSSIM } from "../src/quality/image-analysis.mjs";
import { extractScriptEntities } from "../src/research/archival-research.mjs";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`✅ ${name}`);
}

test("Configuration JSON files load and match expected profiles", () => {
  const palette = loadJsonConfig("config/palette.json");
  assert.equal(palette.primary.obsidianBlack, "#0B0A0B");
  assert.equal(palette.primary.investigativeRed, "#D02102");
  assert.equal(palette.primary.dossierBlue, "#3E5DE6");

  const hw = loadJsonConfig("config/hardware-profile.json");
  assert.deepEqual(Object.keys(hw.rendering).sort(), ["draft", "preview", "production"]);
  assert.equal(hw.rendering.draft.width, 960);
  assert.equal(hw.rendering.preview.width, 1280);
  assert.equal(hw.rendering.production.width, 1920);
  assert.equal(hw.audio.sampleRate, 48000);
});

test("Required models, fonts, audio bank, and license registry exist", () => {
  for (const model of ["investigator.glb", "operator.glb", "subject.glb", "engineer.glb"]) {
    const p = path.join(SKILL_ROOT, "assets/models", model);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 50000, `Missing model: ${model}`);
  }
  for (const font of ["JetBrainsMono-Regular.ttf", "Inter-Variable.ttf"]) {
    const p = path.join(SKILL_ROOT, "assets/fonts", font);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 50000, `Missing font: ${font}`);
  }
  const reg = loadJsonConfig("assets/licenses/license-registry.json");
  assert.ok(Array.isArray(reg.assets) && reg.assets.length >= 8);
});

test("All .mjs modules pass Node syntax & import validation", () => {
  const mjsFiles = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === "node_modules" || ent.name === ".git") continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name.endsWith(".mjs")) mjsFiles.push(full);
    }
  };
  walk(path.join(SKILL_ROOT, "src"));
  for (const f of mjsFiles) {
    execFileSync("node", ["--check", f], { stdio: "pipe" });
  }
  assert.ok(mjsFiles.length >= 10);
});

test("ShotRegistry detects and replaces accidental repeated compositions", () => {
  const reg = new ShotRegistry();
  const s1 = { id: "s1", start: 0, end: 4, environment: "underground-server-facility", cameraSlot: "server-aisle-wide", camera: { mode: "dollyIn" }, overlays: [] };
  const s2Dup = { id: "s2", start: 4, end: 8, environment: "underground-server-facility", cameraSlot: "server-aisle-wide", camera: { mode: "dollyIn" }, overlays: [] };
  const s2Alt = { id: "s2", start: 4, end: 8, environment: "underground-server-facility", cameraSlot: "server-meter-macro", camera: { mode: "macroCloseUp" }, overlays: [{ type: "animatedStat" }] };

  reg.registerShot(s1);
  const res = reg.registerShot(s2Dup, [s2Alt]);
  assert.equal(res.shot.cameraSlot, "server-meter-macro");
  assert.equal(res.record.repetitionAvoided, true);
});

test("Subtitle segmentation enforces max 2 lines and no leading punctuation", () => {
  const lines = segmentSubtitleLines(", At 2:14 a.m., a silent alert triggered inside a municipal transit office during the scheduled night shift.", 44);
  assert.ok(lines.length >= 1 && lines.length <= 2);
  assert.ok(!lines[0].startsWith(","));
});

test("Image analysis computes dHash and SSIM accurately", () => {
  const a = new Float32Array(64 * 36).map((_, i) => (i % 64) * 4);
  const b = new Float32Array(64 * 36).map((_, i) => (i % 64) * 4);
  const c = new Float32Array(64 * 36).map((_, i) => 255 - (i % 64) * 4);
  const ha = computeDHash(a);
  const hb = computeDHash(b);
  const hc = computeDHash(c);
  assert.equal(hammingHex(ha, hb), 0);
  assert.ok(hammingHex(ha, hc) > 20);
  assert.ok(computeSSIM(a, b) > 0.999);
  assert.ok(computeSSIM(a, c) < 0.2);
});

test("Archival entity extractor distinguishes fictional demonstrations", () => {
  const res = extractScriptEntities("Contractor Marcus Hale connected to relay-409.local in 2019 for $482,000.");
  assert.equal(res.isFictional, true);
  assert.ok(res.people.includes("Marcus Hale"));
  assert.ok(res.websites.includes("relay-409.local"));
  assert.ok(res.dates.includes("2019"));
});

test("Documentation relative markdown links resolve to existing files", () => {
  const mdFiles = ["docs/visual-style.md", "docs/quickstart.md"];
  for (const rel of mdFiles) {
    const abs = path.join(SKILL_ROOT, rel);
    const txt = fs.readFileSync(abs, "utf8");
    const links = [...txt.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]).filter((l) => !l.startsWith("http") && !l.startsWith("#"));
    for (const lnk of links) {
      const target = path.resolve(path.dirname(abs), lnk);
      assert.ok(fs.existsSync(target), `Broken doc link in ${rel}: ${lnk}`);
    }
  }
});

console.log(`\n🎉 All ${passed} tests passed.`);
