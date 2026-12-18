# Changelog

## 2.0.0 — 2026-12-18
- Refactored into modular `src/` architecture with `docs/`, `references/`, `tests/`, and `.github/` CI packaging.
- Added 13 procedural PBR Three.js environments including `exterior-transit-building`.
- Added Blender 5.3.1 procedural 23-bone rigged `.glb` characters (`investigator`, `operator`, `subject`, `engineer`).
- Added `ShotRegistry` visual diversity guard and perceptual image-analysis QA (`dHash`, `SSIM`, frozen-frame, black-frame).
- Added Wikimedia Commons archival research engine (`src/research/archival-research.mjs`) with strict authentic-vs-fictional provenance (`asset-registry.json`).
- Added YouTube thumbnail generator (3 concepts + mobile contrast scoring) and YouTube publishing package + mandatory pre-publish checklist.
- Added `draft` (`960x540`), `preview` (`1280x720`), and `production` (`1920x1080`) hardware profiles optimized for 7 GB RAM / integrated graphics.

## 1.0.0 — 2026-12-18
- Initial `copy-video-style` baseline (`style.mjs`, `template.html`, `renders/example.mp4`) and v1 long-form engine (`renders/example_v2.mp4`).
