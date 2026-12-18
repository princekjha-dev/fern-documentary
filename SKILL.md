---
name: fern-documentary
description: "Production-grade investigative documentary skill for narration-driven Three.js/WebGL 3D environments, rigged anonymous characters, archival research, kinetic motion graphics, -14 LUFS sound design, YouTube thumbnails, and 8-40 minute chunked 1080p MP4 rendering."
---

# fern-documentary

Turn a documentary narration script and voiceover into a complete 1080p H.264 MP4 investigative documentary (`1920x1080`, `25 fps`, `yuv420p`, `48 kHz` AAC at `-14 LUFS` / `<= -1 dBTP`), complete with QA verification, three evaluated YouTube thumbnail concepts, and a YouTube launch package.

## Supported Inputs

Place these inside any documentary project folder:
- `script.md` or `script.txt` (sections headed by `## Chapter`, optional `[env:...]`, `[slot:...]`, `[char:role:action]`, `[cam:...]`, `[overlay:...]`, `[transition:...]` directives)
- `voiceover.wav` or `voiceover.mp3` (master timeline)
- `subtitles.srt` (optional exact cue timestamps)
- Optional archival images or reference notes

## Required Dependencies

- Node.js `>= 22`, FFmpeg / FFprobe, and Chromium or Google Chrome (`npm install` for `three` and `playwright-core`)
- Optional: `earshot` (foley regeneration), Blender `5+` (character `.glb` regeneration), `yt-dlp` (reference link download)

## Execution Sequence

1. **Validate environment:**
   ```bash
   npm test
   node style.mjs check
   ```
2. **Analyze narration & plan shots (`src/director/`):**
   - Align narration beats to `voiceover` / `subtitles.srt`
   - Enforce 0–30 s hook/stakes/mystery structure (`references/storytelling.md`)
   - Prevent accidental visual repetition via `ShotRegistry`
3. **Archival research (`src/research/archival-research.mjs`):**
   - Pass `--research` on real-world projects to query Wikimedia Commons, verify licenses, download permitted media, and populate `asset-registry.json`.
   - Keep fictional demonstrations strictly separated (`usage_type: "fictional-demonstration"` / `"simulated-interface"`).
4. **Mix & master audio (`src/audio/`):**
   - Combine voiceover, ambience, procedural dark underscore, and `earshot` foley with automatic `sidechaincompress` ducking and two-pass `loudnorm` (`-14 LUFS`, `<= -1 dBTP`, `48 kHz`).
5. **Render chunks (`src/renderer/chunk-renderer.mjs`):**
   ```bash
   # Draft (960x540 @ 15fps)
   node src/engine/produce.mjs <project-dir> --draft

   # Preview (1280x720 @ 20fps)
   node src/engine/produce.mjs <project-dir> --preview

   # Production (1920x1080 @ 25fps)
   node src/engine/produce.mjs <project-dir> --production --out renders/output.mp4

   # Interrupted render recovery
   node src/engine/produce.mjs <project-dir> --production --resume
   ```
6. **Verify QA, thumbnails & publishing (`src/quality/`, `src/thumbnails/`, `src/publishing/`):**
   - Inspect `<project-dir>/qa/qa-contact-sheet.jpg`, `qa-1fps-sheet-*.jpg`, and `final-qa-report.json` (`dHash`, `SSIM`, black-frame, frozen-frame, loudness).
   - Review `publishing/thumbnails/recommended.jpg`, `publishing/youtube-package.md`, and `publishing/pre-publish-checklist.md`.
   - Never publish or modify YouTube visibility without explicit user authorization.

## Rules & References

- Visual identity & measurements: [references/style-card.md](references/style-card.md)
- Camera modes & anti-repetition: [references/cinematography.md](references/cinematography.md)
- Retention & pacing guidelines: [references/storytelling.md](references/storytelling.md)
- QA & pre-publish standards: [references/quality-checklist.md](references/quality-checklist.md)
- Full technical docs: [docs/architecture.md](docs/architecture.md), [docs/rendering.md](docs/rendering.md), [docs/archival-research.md](docs/archival-research.md)
- Reference style-copying CLI (`style.mjs`): preserves `check`, `init`, `reference`, `cuts`, `sheet`, `frames`, `colors`, `example`, `snap`, `render`, and `produce`.
