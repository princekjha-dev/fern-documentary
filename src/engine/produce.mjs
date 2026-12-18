#!/usr/bin/env node
/**
 * Single-command long-form investigative documentary production pipeline.
 * Usage:
 *   node src/engine/produce.mjs <project-dir> [--draft|--preview|--production] [--resume] [--research auto|off|required] [--out <file.mp4>] [--no-subtitles]
 */
import fs from "node:fs";
import path from "node:path";
import { loadJsonConfig } from "./runtime-config.mjs";
import { buildProductionPlan } from "../director/script-analyzer.mjs";
import { runArchivalResearch } from "../research/archival-research.mjs";
import { mixAndMasterAudio } from "../audio/mix-master.mjs";
import { renderDocumentChunks } from "../renderer/chunk-renderer.mjs";
import { runFullQa } from "../quality/qa-verifier.mjs";
import { runDomLayoutQa } from "../quality/dom-qa.mjs";
import { generateThumbnails } from "../thumbnails/thumbnail-generator.mjs";
import { generatePublishingPackage } from "../publishing/publishing-generator.mjs";

const HW = loadJsonConfig("config/hardware-profile.json");

function parseCli(argv) {
  const opts = {
    projectDir: null,
    quality: "production",
    resume: false,
    researchMode: "auto",
    out: null,
    subtitles: true,
    title: null,
    skipThumbnails: false,
    strictQa: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--draft") opts.quality = "draft";
    else if (a === "--preview") opts.quality = "preview";
    else if (a === "--production") opts.quality = "production";
    else if (a === "--resume") opts.resume = true;
    else if (a === "--no-subtitles") opts.subtitles = false;
    else if (a === "--skip-thumbnails") opts.skipThumbnails = true;
    else if (a === "--allow-qa-warnings") opts.strictQa = false;
    else if (a === "--research") {
      const next = argv[i + 1];
      if (next && ["auto", "off", "required"].includes(next)) {
        opts.researchMode = next;
        i++;
      } else {
        opts.researchMode = "auto";
      }
    }
    else if (a === "--out") opts.out = argv[++i];
    else if (a === "--title") opts.title = argv[++i];
    else if (!a.startsWith("--") && !opts.projectDir) opts.projectDir = path.resolve(a);
  }
  return opts;
}

async function main() {
  const opts = parseCli(process.argv.slice(2));
  if (!opts.projectDir || !fs.existsSync(opts.projectDir)) {
    console.error("Usage: node src/engine/produce.mjs <project-dir> [--draft|--preview|--production] [--resume] [--research auto|off|required] [--out <file.mp4>]");
    process.exit(1);
  }

  const findFile = (names) => names.map((n) => path.join(opts.projectDir, n)).find((p) => fs.existsSync(p));
  const scriptPath = findFile(["script.md", "script.txt"]);
  const voiceoverPath = findFile(["voiceover.wav", "voiceover.mp3"]);
  const srtPath = findFile(["subtitles.srt"]);

  if (!scriptPath || !voiceoverPath) {
    console.error("Project directory must contain script.md (or script.txt) and voiceover.wav (or voiceover.mp3).");
    process.exit(1);
  }

  const cfg = HW.rendering[opts.quality] || HW.rendering.production;
  const title = opts.title || path.basename(opts.projectDir).replace(/[-_]/g, " ");
  console.log(`🎬 Producing "${title}" (${opts.quality}: ${cfg.width}x${cfg.height} @ ${cfg.fps}fps)...`);

  const plan = buildProductionPlan({
    projectDir: opts.projectDir,
    title,
    scriptPath,
    voiceoverPath,
    srtPath,
    maxChunkDurationSec: cfg.maxChunkDurationSec,
    includeSubtitles: opts.subtitles,
  });
  console.log(`📋 Plan built: ${plan.shots.length} shots across ${plan.chunks.length} chunks (${plan.totalDuration.toFixed(1)}s).`);

  const scriptText = fs.readFileSync(scriptPath, "utf8");
  const assetRegistry = await runArchivalResearch({
    projectDir: opts.projectDir,
    scriptText,
    beats: plan.shots.map((s) => ({
      chapter: s.chapter,
      environment: s.environment,
      overlayType: s.overlays?.[0]?.type || null,
      start: s.start,
      end: s.end,
    })),
    researchMode: opts.researchMode,
  });
  console.log(`📚 Research coverage (${opts.researchMode}): ${assetRegistry.assets.length} entries, verified=${assetRegistry.coverage.assetsVerified} (fictional=${assetRegistry.isFictional}).`);

  const masteredWav = path.join(opts.projectDir, "audio_work", "mastered_48k.wav");
  const audioStats = mixAndMasterAudio({
    projectDir: opts.projectDir,
    voiceoverPath,
    plan,
    outWavPath: masteredWav,
    targetLUFS: HW.audio.targetLUFS,
    maxTruePeak: HW.audio.maxTruePeakDB,
  });
  console.log(`🔊 Audio mastered: ${audioStats.integratedLUFS ?? "?"} LUFS integrated, peak ${audioStats.truePeakDBFS ?? "?"} dBFS @ 48 kHz`);

  const outMp4 = opts.out ? path.resolve(opts.out) : path.join(opts.projectDir, "render.mp4");
  await renderDocumentChunks({
    projectDir: opts.projectDir,
    plan,
    masteredAudioPath: masteredWav,
    outMp4Path: outMp4,
    quality: opts.quality,
    resume: opts.resume,
  });

  const qaDir = path.join(opts.projectDir, "qa");
  const qaReport = runFullQa({
    mp4Path: outMp4,
    planPath: path.join(opts.projectDir, "production-plan.json"),
    outDir: qaDir,
  });
  const domLayout = await runDomLayoutQa({ projectDir: opts.projectDir, plan, outDir: qaDir });
  qaReport.domLayout = domLayout;
  if (!domLayout.domQaPassed) {
    qaReport.qaPassed = false;
    if (domLayout.subtitleCollisionCount > 0) qaReport.criticalFailures.push("subtitle_collisions_detected");
    if (domLayout.textClippingCount > 0) qaReport.criticalFailures.push("text_clipping_detected");
    if (domLayout.overTwoLineSubtitleCount > 0) qaReport.criticalFailures.push("subtitle_exceeds_two_lines");
  }
  fs.writeFileSync(path.join(qaDir, "final-qa-report.json"), JSON.stringify(qaReport, null, 2));
  console.log(`🔍 QA verified: passed=${qaReport.qaPassed}, ${qaReport.video.width}x${qaReport.video.height}, ${qaReport.integratedLUFS} LUFS, ${qaReport.truePeakDBFS} dBFS, black=${qaReport.blackSegmentCount}, frozen=${qaReport.frozenPairCount}, nearStatic=${qaReport.nearStaticSequenceCount}, repeated=${qaReport.repeatedShotPairCount}, underexposed=${qaReport.underexposedShotCount}, subCollisions=${domLayout.subtitleCollisionCount}, clipped=${domLayout.textClippingCount}`);

  let thumbSummary = null;
  if (!opts.skipThumbnails) {
    thumbSummary = await generateThumbnails({ projectDir: opts.projectDir });
    console.log(`🖼️  Thumbnails generated: recommended Concept ${thumbSummary.recommended.concept}`);
  }

  const pub = generatePublishingPackage({
    projectDir: opts.projectDir,
    plan,
    assetRegistry,
    qaReport,
    thumbnailSummary: thumbSummary,
  });
  console.log(`📦 Publishing package & checklist written to ${pub.pubDir}`);

  if (opts.strictQa && !qaReport.qaPassed) {
    console.error(`❌ Critical QA gates failed: ${qaReport.criticalFailures.join(", ")}`);
    process.exit(2);
  }
  console.log(`✅ Documentary complete: ${outMp4}`);
}

main().catch((err) => {
  console.error("❌ Production failed:", err);
  process.exit(1);
});
