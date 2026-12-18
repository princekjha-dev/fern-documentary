#!/usr/bin/env node
/**
 * Safe cleanup utility for temporary chunk & intermediate audio build directories inside a project.
 * Never deletes source scripts, narration, assets, or final renders.
 */
import fs from "node:fs";
import path from "node:path";

const target = path.resolve(process.argv[2] || "");
if (!target || !fs.existsSync(target)) {
  console.error("Usage: node scripts/clean-project.mjs <project-dir>");
  process.exit(1);
}

for (const sub of ["chunks", "audio_work"]) {
  const p = path.join(target, sub);
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log(`Removed temporary directory: ${p}`);
  }
}
