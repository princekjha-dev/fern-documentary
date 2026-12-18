#!/usr/bin/env node
/**
 * Comprehensive V5 QA Suite (Section 09 & 12):
 * - Enforces critical gates (black, frozen, near-static >=2.5s, repeated, exposure, loudness/clipping)
 * - Generates 1fps sheets, 12-tile summary sheet, scene-boundary sheet, transition sheet, and keyframes
 * - Exports visual-similarity, repeated-shot, static-sequence, exposure, black-frame, frozen-frame, and audio reports
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { analyzeVideoFrames } from "./image-analysis.mjs";

function buildTileSheet(mp4Path, timestamps, outJpg, cols = 5, tileW = 384, tileH = 216) {
  if (!timestamps.length) return;
  const tmpDir = fs.mkdtempSync(path.join(path.dirname(outJpg), "_tile_"));
  try {
    timestamps.forEach((t, idx) => {
      execFileSync("ffmpeg", [
        "-y", "-v", "error", "-ss", String(Math.max(0, t)), "-i", mp4Path,
        "-frames:v", "1", "-vf", `scale=${tileW}:${tileH}`,
        path.join(tmpDir, `t_${String(idx).padStart(4, "0")}.png`),
      ]);
    });
    const rows = Math.max(1, Math.ceil(timestamps.length / cols));
    execFileSync("ffmpeg", [
      "-y", "-v", "error", "-i", path.join(tmpDir, "t_%04d.png"),
      "-vf", `tile=${cols}x${rows}:padding=4:margin=4:color=white`,
      "-frames:v", "1", "-q:v", "3", outJpg,
    ]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function runFullQa({ mp4Path, planPath = null, outDir }) {
  fs.mkdirSync(outDir, { recursive: true });

  const probe = JSON.parse(execFileSync("ffprobe", [
    "-v", "error", "-show_streams", "-show_format", "-print_format", "json", mp4Path,
  ], { encoding: "utf8" }));

  const v = probe.streams.find((s) => s.codec_type === "video");
  const a = probe.streams.find((s) => s.codec_type === "audio");
  const dur = Number(probe.format.duration || 0);

  let shots = [];
  if (planPath && fs.existsSync(planPath)) {
    shots = JSON.parse(fs.readFileSync(planPath, "utf8")).shots || [];
  }

  // Audio EBU R128
  const ebRes = spawnSync("ffmpeg", [
    "-i", mp4Path, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-",
  ], { encoding: "utf8" });
  const ebErr = ebRes.stderr || "";
  const sumIdx = ebErr.lastIndexOf("Summary:");
  const tail = sumIdx >= 0 ? ebErr.slice(sumIdx) : ebErr;
  const lufs = Number((tail.match(/I:\s*(-?[\d.]+)\s*LUFS/) || [])[1] || 0);
  const peak = Number((tail.match(/Peak:\s*(-?[\d.]+)\s*dBFS/) || [])[1] || 0);

  const visual = analyzeVideoFrames(mp4Path, dur, shots, { staticSsimThreshold: 0.996, maxStaticHoldSec: 2.5 });

  // 12-tile overview sheet
  const fpsSheet = Math.max(0.1, 12 / Math.max(1, dur));
  execFileSync("ffmpeg", [
    "-y", "-v", "error", "-i", mp4Path,
    "-vf", `fps=${fpsSheet},scale=480:270,tile=4x3:padding=6:margin=6:color=white`,
    "-frames:v", "1", path.join(outDir, "qa-contact-sheet.jpg"),
  ]);

  // 1-fps QA sheets
  execFileSync("ffmpeg", [
    "-y", "-v", "error", "-i", mp4Path,
    "-vf", "fps=1,scale=384:216,tile=6x5:padding=4:margin=4:color=white",
    "-q:v", "3", path.join(outDir, "qa-1fps-sheet-%02d.jpg"),
  ]);

  // Scene boundary & major transition contact sheets
  if (shots.length) {
    const boundaryTimes = shots.map((s) => +(s.start + 0.15).toFixed(2));
    buildTileSheet(mp4Path, boundaryTimes, path.join(outDir, "qa-scene-boundaries.jpg"), 5);
    const transTimes = shots.slice(1).flatMap((s) => [Math.max(0, +(s.start - 0.12).toFixed(2)), +(s.start + 0.12).toFixed(2)]);
    buildTileSheet(mp4Path, transTimes.slice(0, 24), path.join(outDir, "qa-transitions.jpg"), 6);
  }

  // Extract 6 representative full-res keyframes
  const sampleFracs = [0.03, 0.22, 0.42, 0.62, 0.80, 0.94];
  const keyFrames = [];
  for (let i = 0; i < sampleFracs.length; i++) {
    const t = +(dur * sampleFracs[i]).toFixed(2);
    const outPng = path.join(outDir, `qa-frame-${i + 1}-at-${t}s.png`);
    execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(t), "-i", mp4Path, "-frames:v", "1", outPng]);
    keyFrames.push(path.basename(outPng));
  }

  // Save all structured QA reports
  fs.writeFileSync(path.join(outDir, "visual-similarity-report.json"), JSON.stringify({
    shotCount: visual.shotCount,
    adjacentShotTransitions: visual.adjacentShotTransitions,
  }, null, 2));

  fs.writeFileSync(path.join(outDir, "repeated-shot-report.json"), JSON.stringify({
    repeatedCount: visual.repeatedPairs.length,
    repeatedPairs: visual.repeatedPairs,
  }, null, 2));

  fs.writeFileSync(path.join(outDir, "static-sequence-report.json"), JSON.stringify({
    thresholdSsim: 0.996,
    maxHoldSec: 2.5,
    nearStaticSequenceCount: visual.nearStaticSequences.length,
    nearStaticSequences: visual.nearStaticSequences,
  }, null, 2));

  fs.writeFileSync(path.join(outDir, "exposure-report.json"), JSON.stringify({
    underexposedCount: visual.underexposedShots.length,
    underexposedShots: visual.underexposedShots,
    shots: visual.exposurePerShot,
  }, null, 2));

  fs.writeFileSync(path.join(outDir, "black-frame-report.json"), JSON.stringify({
    blackSegmentCount: visual.blackSegments.length,
    blackSegments: visual.blackSegments,
  }, null, 2));

  fs.writeFileSync(path.join(outDir, "frozen-frame-report.json"), JSON.stringify({
    oneFpsSamples: visual.oneFpsSamples,
    frozenPairCount: visual.frozenPairs.length,
    frozenPairs: visual.frozenPairs,
  }, null, 2));

  const audioPasses = Math.abs(lufs - (-14.0)) <= 1.5 && peak <= -1.0;
  fs.writeFileSync(path.join(outDir, "audio-loudness-report.json"), JSON.stringify({
    integratedLUFS: lufs,
    truePeakDBFS: peak,
    sampleRate: a ? Number(a.sample_rate) : null,
    channels: a ? a.channels : null,
    passesLoudnessTarget: audioPasses,
  }, null, 2));

  const criticalFailures = [];
  if (visual.blackSegments.length > 0) criticalFailures.push("black_frames_detected");
  if (visual.frozenPairs.length > 0) criticalFailures.push("frozen_frames_detected");
  if (visual.nearStaticSequences.length > 0) criticalFailures.push("near_static_sequence_over_2.5s");
  if (visual.repeatedPairs.length > 0) criticalFailures.push("repeated_compositions_detected");
  if (visual.underexposedShots.length > 0) criticalFailures.push("underexposed_primary_subjects");
  if (!audioPasses) criticalFailures.push("audio_loudness_or_peak_out_of_spec");

  const finalReport = {
    file: mp4Path,
    qaPassed: criticalFailures.length === 0,
    criticalFailures,
    durationSec: +dur.toFixed(2),
    video: v ? { codec: v.codec_name, width: v.width, height: v.height, fps: v.r_frame_rate, pix_fmt: v.pix_fmt } : null,
    audio: a ? { codec: a.codec_name, sample_rate: Number(a.sample_rate), channels: a.channels } : null,
    integratedLUFS: lufs,
    truePeakDBFS: peak,
    blackSegmentCount: visual.blackSegments.length,
    frozenPairCount: visual.frozenPairs.length,
    nearStaticSequenceCount: visual.nearStaticSequences.length,
    repeatedShotPairCount: visual.repeatedPairs.length,
    underexposedShotCount: visual.underexposedShots.length,
    keyFrames,
  };
  fs.writeFileSync(path.join(outDir, "final-qa-report.json"), JSON.stringify(finalReport, null, 2));
  return finalReport;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mp4 = path.resolve(process.argv[2] || "");
  const outDir = path.resolve(process.argv[3] || path.join(path.dirname(mp4), "qa"));
  const planPath = process.argv[4] ? path.resolve(process.argv[4]) : null;
  if (!mp4 || !fs.existsSync(mp4)) {
    console.error("Usage: node src/quality/qa-verifier.mjs <video.mp4> [qa-dir] [production-plan.json]");
    process.exit(1);
  }
  const rep = runFullQa({ mp4Path: mp4, planPath, outDir });
  console.log(JSON.stringify(rep, null, 2));
  if (!rep.qaPassed) process.exit(2);
}
