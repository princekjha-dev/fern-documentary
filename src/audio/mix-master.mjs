import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { ensureSfxBank, generateUnderscoreMusic } from "./sound-designer.mjs";

/**
 * Multi-layer FFmpeg audio mixer & EBU R128 mastering pipeline:
 * - Master Voiceover (intelligibility high-pass + gentle presence)
 * - Automatic sidechain ducking of music & ambience under narration
 * - Synced earshot SFX cues at exact frame timestamps
 * - Two-pass loudnorm targeting -14 LUFS integrated, -1.0 dBTP true peak, 48 kHz
 */
export function mixAndMasterAudio({
  projectDir,
  voiceoverPath,
  plan,
  outWavPath,
  targetLUFS = -14.0,
  maxTruePeak = -1.0,
}) {
  const workDir = path.join(projectDir, "audio_work");
  fs.mkdirSync(workDir, { recursive: true });

  const sfxBank = ensureSfxBank();
  const musicPath = path.join(workDir, "music_bed.wav");
  generateUnderscoreMusic(musicPath, plan.totalDuration + 0.5);

  const rawMixPath = path.join(workDir, "raw_mix.wav");
  const dur = plan.totalDuration;

  // Inputs:
  // 0: voiceover
  // 1: music_bed
  // 2: room_tone_server (looped ambience)
  // 3..N: active SFX cues (capped reasonably per mix pass or chained)
  const inputs = [
    "-i", voiceoverPath,
    "-i", musicPath,
    "-stream_loop", "-1", "-i", sfxBank.room_tone_server,
  ];

  const cues = (plan.sfxCues || []).filter((c) => sfxBank[c.kind] && c.t < dur - 0.1);
  for (const cue of cues) {
    inputs.push("-i", sfxBank[cue.kind]);
  }

  const filterParts = [
    // Voiceover clean + split for sidechain trigger + main voice
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=75,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120,asplit=2[vo_main][vo_sc]`,
    // Music + ambience bed combined at gentle bed level, then sidechain-ducked by voiceover
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.34,atrim=0:${dur}[mus]`,
    `[2:a]aresample=48000,aformat=channel_layouts=stereo,lowpass=f=1800,volume=0.14,atrim=0:${dur}[amb]`,
    `[mus][amb]amix=inputs=2:duration=first:normalize=0[bed]`,
    `[bed][vo_sc]sidechaincompress=threshold=0.025:ratio=5.5:attack=35:release=320:makeup=1[bed_ducked]`,
  ];

  const mixInputs = ["[vo_main]", "[bed_ducked]"];
  for (let i = 0; i < cues.length; i++) {
    const inIdx = 3 + i;
    const ms = Math.max(0, Math.round(cues[i].t * 1000));
    const gain = (cues[i].gain ?? 0.4).toFixed(2);
    filterParts.push(
      `[${inIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${gain},adelay=${ms}|${ms}[sfx${i}]`
    );
    mixInputs.push(`[sfx${i}]`);
  }

  filterParts.push(
    `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=first:normalize=0,atrim=0:${dur}[raw_out]`
  );

  execFileSync("ffmpeg", [
    "-y", ...inputs,
    "-filter_complex", filterParts.join(";"),
    "-map", "[raw_out]",
    "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
    rawMixPath,
  ], { stdio: "pipe" });

  return finalizeLoudnorm(rawMixPath, outWavPath, targetLUFS, maxTruePeak);
}

function finalizeLoudnorm(rawMixPath, outWavPath, targetLUFS, maxTruePeak) {
  const r1 = spawnSync("ffmpeg", [
    "-y", "-i", rawMixPath,
    "-af", `loudnorm=I=${targetLUFS}:TP=${maxTruePeak}:LRA=7:print_format=json`,
    "-f", "null", "-",
  ], { encoding: "utf8" });

  const stderr = r1.stderr || "";
  const jsonStart = stderr.lastIndexOf("{");
  const jsonEnd = stderr.lastIndexOf("}");
  let af = `alimiter=limit=-2.2dB:attack=2:release=40:level=disabled,loudnorm=I=${targetLUFS}:TP=${maxTruePeak}:LRA=7`;
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const m = JSON.parse(stderr.slice(jsonStart, jsonEnd + 1));
      af = `loudnorm=I=${targetLUFS}:TP=${maxTruePeak}:LRA=7:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,lowpass=f=15500,alimiter=limit=0.68:attack=5:release=50:level=disabled`;
    } catch { /* fallback single-pass */ }
  }

  execFileSync("ffmpeg", [
    "-y", "-i", rawMixPath,
    "-af", af,
    "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
    outWavPath,
  ], { stdio: "pipe" });

  // Measure final EBU R128 LUFS and true peak
  const r2 = spawnSync("ffmpeg", [
    "-i", outWavPath,
    "-af", "ebur128=peak=true",
    "-f", "null", "-",
  ], { encoding: "utf8" });
  const s2 = r2.stderr || "";
  const sumIdx = s2.lastIndexOf("Summary:");
  const tail = sumIdx >= 0 ? s2.slice(sumIdx) : s2;
  const lufsMatch = tail.match(/I:\s*(-?[\d.]+)\s*LUFS/);
  const tpMatch = tail.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
  return {
    outWavPath,
    integratedLUFS: lufsMatch ? Number(lufsMatch[1]) : null,
    truePeakDBFS: tpMatch ? Number(tpMatch[1]) : null,
    sampleRate: 48000,
  };
}
