# Architecture

## Pipeline Stages

1. **Narration & Retention (`src/director/script-analyzer.mjs`, `src/director/retention-director.mjs`, `src/director/shot-registry.mjs`)**
   - Parses `script.md` / `script.txt` and `subtitles.srt` (or aligns sentences proportionally to `ffprobe` audio duration).
   - Classifies narrative beats (`cold_open`, `stakes`, `mystery`, `investigation`, `technical`, `contradiction`, `discovery`, `suspense`, `revelation`, `resolution`).
   - Enforces visual diversity through `ShotRegistry`, preventing accidental back-to-back repetition of environments, camera slots, or overlays.
   - Splits shots into memory-safe chunks (`<= 18s` in production) and exports `production-plan.json`, `shot-registry.json`, and `subtitles.exported.srt`.

2. **Archival Research (`src/research/archival-research.mjs`)**
   - Extracts people, organizations, dates, domains, and financial mentions.
   - Distinguishes fictional demonstrations from real-world documentaries and writes `asset-registry.json`.

3. **3D Runtime & Graphics (`src/engine/scene-player.html`, `src/environments/`, `src/characters/`, `src/cameras/`, `src/graphics/`)**
   - Renders deterministic Three.js PBR environments, 23-bone rigged `.glb` characters, volumetric Fresnel light shafts, and 22 HTML/SVG overlay modules.

4. **Audio Mixing & Mastering (`src/audio/sound-designer.mjs`, `src/audio/mix-master.mjs`)**
   - Combines voiceover, ambience, procedural dark score, and synced `earshot` foley with `sidechaincompress` ducking and two-pass EBU R128 `loudnorm` (`-14 LUFS`, `<= -1 dBTP`, `48 kHz`).

5. **Chunked Renderer, QA & Publishing (`src/renderer/chunk-renderer.mjs`, `src/quality/`, `src/thumbnails/`, `src/publishing/`)**
   - Renders one chunk per browser session, tracks progress in `chunks/checkpoint.json` for `--resume`, runs `dHash`/`SSIM`/black/frozen-frame QA, renders 3 thumbnail concepts, and outputs the YouTube publishing package + pre-publish checklist.
