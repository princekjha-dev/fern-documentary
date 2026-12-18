# Repository & License Audit (V5)

**Repository:** `fern-documentary` (`https://github.com/princekjha-dev/fern-documentary`)  
**Audited Backup:** `/home/naruto/copy-style/fern-documentary-backup-20261218`  

## Findings From Backup Inspection

1. **Upstream `LICENSE` Origin:**  
   The pre-cleanup workspace contained a root `LICENSE` file (`MIT License`, `Copyright (c) 2026 Crazy Mei (@CrazyKaomei / github.com/kaomei)`) alongside upstream directories `AGENTS.md`, `core/`, `docs/`, `skills/`, `styles/`, and `mcp_config.json`.
2. **Disposition of Upstream Code/Assets:**  
   During V4 cleanup, all non-runtime upstream directories (`core/`, `styles/`, `skills/`, `AGENTS.md`, `mcp_config.json`) were removed from `fern-documentary/`. None of those files remain imported by `src/`.
3. **Retained Upstream Kit:**  
   `style.mjs` and `template.html` come from `jasonc00person/claude-copy-style` (MIT License) and remain actively used for reference video study and Playwright-based workflow integration.
4. **Restored Obligations & Attribution:**  
   Deleted upstream `LICENSE` text has been restored into [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) verbatim alongside notices for `claude-copy-style`, Three.js (MIT), Playwright Core (Apache-2.0), HyperFrames (Apache-2.0), FFmpeg (LGPL/GPL), JetBrains Mono & Inter (SIL OFL 1.1), `earshot`, and `yt-dlp` (The Unlicense).
5. **Project License Selection:**  
   `package.json` intentionally retains `"license": "UNLICENSED"`. No license has been fabricated for original files authored for `fern-documentary`; the repository owner (Prince Kumar Jha) must select and commit a `LICENSE` file explicitly before granting open-source reuse rights.

## Portability & Dependency Hygiene Audit

- **Hardcoded Developer Paths:** Verified via repository-wide `grep` — zero runtime or doc paths reference `/home/naruto/` (only historical V4 `docs/CLEANUP_REPORT.md` records the backup path).
- **Lockfile:** `package-lock.json` is generated and tracked cleanly.
- **Asset Licensing Registry:** `assets/licenses/asset-registry.json` tracks all local fonts, procedural/Blender character models (`generate-characters.py`), and `earshot` SFX WAV files.
- **Credentials & Git History Check:** `.gitignore` excludes `.env`, `.env.*`, `*.pem`, `*.key`, `node_modules/`, `dist/`, `renders/*.mp4`, `chunks/`, `audio_work/`, and `research_assets/`. No API keys or credentials exist in tracked files.
