import { execFileSync, spawnSync } from "node:child_process";

const W = 64;
const H = 36;

function extractRawFramesRgb(mp4Path, timestamps) {
  const frames = [];
  for (const t of timestamps) {
    const buf = execFileSync("ffmpeg", [
      "-v", "error", "-ss", String(Math.max(0, t)), "-i", mp4Path,
      "-frames:v", "1", "-vf", `scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ], { maxBuffer: 4 * 1024 * 1024 });
    if (buf.length >= W * H * 3) {
      frames.push({ t, rgb: buf });
    }
  }
  return frames;
}

function toLuma(rgb) {
  const y = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const o = i * 3;
    y[i] = 0.299 * rgb[o] + 0.587 * rgb[o + 1] + 0.114 * rgb[o + 2];
  }
  return y;
}

function computeFrameStats(luma) {
  let sum = 0;
  let dark = 0;
  for (let i = 0; i < luma.length; i++) {
    sum += luma[i];
    if (luma[i] < 16) dark++;
  }
  return {
    meanLuma: +(sum / luma.length).toFixed(2),
    darkRatio: +(dark / luma.length).toFixed(3),
  };
}

export function computeDHash(luma) {
  const small = new Float32Array(9 * 8);
  for (let gy = 0; gy < 8; gy++) {
    const sy = Math.floor((gy + 0.5) * (H / 8));
    for (let gx = 0; gx < 9; gx++) {
      const sx = Math.floor((gx + 0.5) * (W / 9));
      small[gy * 9 + gx] = luma[sy * W + sx];
    }
  }
  let bits = 0n;
  let bitIdx = 0n;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      if (small[gy * 9 + gx] > small[gy * 9 + gx + 1]) {
        bits |= (1n << bitIdx);
      }
      bitIdx++;
    }
  }
  return bits.toString(16).padStart(16, "0");
}

export function hammingHex(h1, h2) {
  let x = BigInt("0x" + h1) ^ BigInt("0x" + h2);
  let dist = 0;
  while (x > 0n) {
    if (x & 1n) dist++;
    x >>= 1n;
  }
  return dist;
}

export function computeSSIM(yA, yB) {
  const n = yA.length;
  let muA = 0, muB = 0;
  for (let i = 0; i < n; i++) {
    muA += yA[i];
    muB += yB[i];
  }
  muA /= n;
  muB /= n;

  let varA = 0, varB = 0, cov = 0;
  for (let i = 0; i < n; i++) {
    const dA = yA[i] - muA;
    const dB = yB[i] - muB;
    varA += dA * dA;
    varB += dB * dB;
    cov += dA * dB;
  }
  varA /= n;
  varB /= n;
  cov /= n;

  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  return ((2 * muA * muB + C1) * (2 * cov + C2)) / ((muA * muA + muB * muB + C1) * (varA + varB + C2));
}

export function analyzeVideoFrames(mp4Path, durationSec, shots = [], opts = {}) {
  const staticSsimThreshold = opts.staticSsimThreshold ?? 0.996;
  const maxStaticHoldSec = opts.maxStaticHoldSec ?? 2.5;

  // 1. Sample 1 fps across full video for frozen-frame & near-static sequence detection
  const secStamps = [];
  for (let t = 0.5; t < durationSec - 0.1; t += 1.0) secStamps.push(+t.toFixed(2));
  const secFrames = extractRawFramesRgb(mp4Path, secStamps).map((f) => {
    const luma = toLuma(f.rgb);
    return { t: f.t, luma, dhash: computeDHash(luma), stats: computeFrameStats(luma) };
  });

  const frozenPairs = [];
  const nearStaticSequences = [];
  let runStart = null;
  let runEnd = null;
  let runSumSsim = 0;
  let runCount = 0;

  for (let i = 1; i < secFrames.length; i++) {
    const ssim = computeSSIM(secFrames[i - 1].luma, secFrames[i].luma);
    const dist = hammingHex(secFrames[i - 1].dhash, secFrames[i].dhash);
    if (ssim >= 0.9994 && dist === 0) {
      frozenPairs.push({ fromSec: secFrames[i - 1].t, toSec: secFrames[i].t, ssim: +ssim.toFixed(5) });
    }
    if (ssim >= staticSsimThreshold && dist <= 1) {
      if (runStart === null) runStart = secFrames[i - 1].t;
      runEnd = secFrames[i].t;
      runSumSsim += ssim;
      runCount++;
    } else if (runStart !== null) {
      const holdDur = +(runEnd - runStart).toFixed(2);
      if (holdDur >= maxStaticHoldSec) {
        nearStaticSequences.push({
          startSec: runStart,
          endSec: runEnd,
          durationSec: holdDur,
          avgSsim: +(runSumSsim / runCount).toFixed(5),
        });
      }
      runStart = null; runEnd = null; runSumSsim = 0; runCount = 0;
    }
  }
  if (runStart !== null && (runEnd - runStart) >= maxStaticHoldSec) {
    nearStaticSequences.push({
      startSec: runStart,
      endSec: runEnd,
      durationSec: +(runEnd - runStart).toFixed(2),
      avgSsim: +(runSumSsim / runCount).toFixed(5),
    });
  }

  // 2. Per-shot midpoint similarity & exposure check
  const shotStamps = shots.map((s) => +((s.start + s.end) / 2).toFixed(2));
  const shotFrames = extractRawFramesRgb(mp4Path, shotStamps).map((f, idx) => {
    const luma = toLuma(f.rgb);
    const stats = computeFrameStats(luma);
    return {
      shotId: shots[idx]?.id || `shot-${idx + 1}`,
      env: shots[idx]?.environment || "unknown",
      hasIntentionalDarkCard: (shots[idx]?.overlays || []).some((o) => ["quoteCapsule", "redUrlBox"].includes(o.type)),
      t: f.t,
      luma,
      dhash: computeDHash(luma),
      ...stats,
    };
  });

  const repeatedPairs = [];
  const similarityMatrix = [];
  const underexposedShots = [];

  for (let i = 0; i < shotFrames.length; i++) {
    const sf = shotFrames[i];
    if (!sf.hasIntentionalDarkCard && sf.meanLuma < 11.5 && sf.darkRatio > 0.85) {
      underexposedShots.push({ shotId: sf.shotId, env: sf.env, meanLuma: sf.meanLuma, darkRatio: sf.darkRatio });
    }
    for (let j = i + 1; j < shotFrames.length; j++) {
      const ssim = computeSSIM(sf.luma, shotFrames[j].luma);
      const dist = hammingHex(sf.dhash, shotFrames[j].dhash);
      if (ssim >= 0.85 || dist <= 6) {
        repeatedPairs.push({
          shotA: sf.shotId,
          shotB: shotFrames[j].shotId,
          envA: sf.env,
          envB: shotFrames[j].env,
          ssim: +ssim.toFixed(4),
          dhashDistance: dist,
        });
      }
      if (j === i + 1) {
        similarityMatrix.push({
          from: sf.shotId,
          to: shotFrames[j].shotId,
          ssim: +ssim.toFixed(4),
          dhashDistance: dist,
        });
      }
    }
  }

  // 3. Black-frame detection
  const blackRes = spawnSync("ffmpeg", [
    "-i", mp4Path, "-vf", "blackdetect=d=0.35:pix_th=0.05", "-an", "-f", "null", "-",
  ], { encoding: "utf8" });
  const blackSegments = [...(blackRes.stderr || "").matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)]
    .map((m) => ({ start: +m[1], end: +m[2], dur: +m[3] }));

  return {
    oneFpsSamples: secFrames.length,
    frozenPairs,
    nearStaticSequences,
    shotCount: shotFrames.length,
    repeatedPairs,
    adjacentShotTransitions: similarityMatrix,
    exposurePerShot: shotFrames.map(({ shotId, env, meanLuma, darkRatio }) => ({ shotId, env, meanLuma, darkRatio })),
    underexposedShots,
    blackSegments,
  };
}

export function measurePngContrast(pngPath, w = 280, h = 158) {
  const buf = execFileSync("ffmpeg", [
    "-v", "error", "-i", pngPath, "-vf", `scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
  ], { maxBuffer: 4 * 1024 * 1024 });
  const n = w * h;
  let sum = 0, sumSq = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const lum = 0.299 * buf[o] + 0.587 * buf[o + 1] + 0.114 * buf[o + 2];
    sum += lum;
    sumSq += lum * lum;
  }
  const mean = sum / n;
  const std = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
  return { meanLuma: +mean.toFixed(1), contrastStd: +std.toFixed(1) };
}
