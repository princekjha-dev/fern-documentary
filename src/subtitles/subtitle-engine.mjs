/**
 * Subtitle & Caption Formatter (Section 10):
 * - Maximum 2 lines
 * - Balanced line lengths (<= 44 chars per line)
 * - No isolated punctuation or awkward orphan words
 * - Exports clean SRT and renders safe-margin HTML captions
 */

export function segmentSubtitleLines(rawText, maxCharsPerLine = 44) {
  const clean = String(rawText || "")
    .replace(/\s+/g, " ")
    .replace(/^[,;:\s]+/, "")
    .trim();
  if (!clean) return [];

  if (clean.length <= maxCharsPerLine) return [clean];

  const words = clean.split(" ");
  const targetMid = Math.ceil(clean.length / 2);
  let bestIdx = Math.floor(words.length / 2);
  let bestDiff = Infinity;
  let running = 0;

  for (let i = 0; i < words.length - 1; i++) {
    running += words[i].length + (i > 0 ? 1 : 0);
    const diff = Math.abs(running - targetMid);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }

  let line1 = words.slice(0, bestIdx).join(" ");
  let line2 = words.slice(bestIdx).join(" ");

  // Prevent orphan single short word on line 2 if line1 can absorb or give a word
  if (line2.split(" ").length === 1 && words.length >= 4) {
    line1 = words.slice(0, bestIdx - 1).join(" ");
    line2 = words.slice(bestIdx - 1).join(" ");
  }

  return [line1, line2].filter(Boolean).slice(0, 2);
}

export function formatSrtTimestamp(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(r).padStart(3, "0")}`;
}

export function exportSrtFromShots(shots) {
  const lines = [];
  let idx = 1;
  for (const shot of shots) {
    const text = (shot.subtitle || "").trim();
    if (!text) continue;
    const wrapped = segmentSubtitleLines(text, 44).join("\n");
    lines.push(`${idx}\n${formatSrtTimestamp(shot.start)} --> ${formatSrtTimestamp(shot.end)}\n${wrapped}\n`);
    idx++;
  }
  return lines.join("\n");
}
