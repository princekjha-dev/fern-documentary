# Repository Cleanup Report

## Backup Location

Full pre-cleanup recoverable backup created at:
- `/home/naruto/copy-style/fern-documentary-backup-20261218` (`389 MB`)

## Removed Files & Directories

Confirmed unrelated `doorlessai/explainer-video` files and reproducible temporary caches removed after backup:
- Unrelated project artifacts: `AGENTS.md`, `LICENSE` (unrelated project MIT notice), `mcp_config.json`, `core/`, `styles/`, `skills/`, `docs/cards/`, `docs/demos/`, `docs/i18n/`, `docs/readme/`, `docs/runtime/`, `docs/trailer/`, `docs/vendor/`, `docs/index.html`, `docs/logo.svg`, `docs/og-cover.png`, `docs/styles-data.js`, `docs/robots.txt`, `docs/sitemap.xml`, `docs/.nojekyll`
- Superseded flat folders (moved into `src/`): `engine/`, `storytelling/`, `characters/`, `cameras/`, `lighting/`, `materials/`, `components/`, `transitions/`, `audio/`, `documentation/`
- Reproducible media & intermediate caches: `reference/source.mp4` (`107 MB`), `renders/preview_v2.mp4`, `renders/qa_preview/`, `renders/qa/` (saved `before-contact-sheet.jpg` inside `examples/the-server-that-shouldnt-exist/qa/`)

## Moved Files

- Moved 32 runtime source files into `src/` (`src/engine/`, `src/director/`, `src/characters/`, `src/environments/`, `src/cameras/`, `src/lighting/`, `src/materials/`, `src/graphics/`, `src/transitions/`, `src/audio/`, `src/quality/`)
- Moved `style-card.md` → `references/style-card.md`
- Moved `assets/license-registry.json` → `assets/licenses/license-registry.json`
- Moved `scripts/verify-mp4.mjs` → `src/quality/qa-verifier.mjs`

## Preserved Files

- Original reference workflow: `style.mjs`, `template.html`, `reference/study.mp4`, `reference/info.json`, `study/`, `example/`, `renders/example.mp4`, `renders/example_v2.mp4`
- Active example project: `examples/the-server-that-shouldnt-exist/` (`script.md`, `voiceover.wav`, `subtitles.srt`)
- All generated models (`assets/models/*.glb`), offline fonts (`assets/fonts/*.ttf`), and `earshot` audio assets (`assets/audio/*.wav`)

## Disk Space Summary

- Pre-cleanup size: `389 MB`
- Post-cleanup (before v4 render): `77 MB` (`312 MB` recovered)
- Final size (including `renders/example.mp4`, `renders/example_v2.mp4`, `renders/example_v4.mp4`, `chunks/`, `audio_work/`, and `qa/`): `194 MB`

## Remaining Uncertain Files

- `renders/example.mp4`, `renders/example_v2.mp4`, `reference/study.mp4`, and `study/` are preserved locally for reference continuity and excluded from Git via `.gitignore`.
