# Fern Documentary

**A cinematic investigative documentary production skill for narration-driven 3D animation, archival storytelling, motion graphics, and long-form video production.**

Author: **Prince Kumar Jha** ([https://github.com/princekjha-dev](https://github.com/princekjha-dev))

https://github.com/user-attachments/assets/4c68f070-cdd5-4ed3-9f0c-eb8f1877433e

## Table of Contents

- [Implemented Features](#implemented-features)
- [System Requirements](#system-requirements)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Prompt-Based & CLI Usage](#prompt-based--cli-usage)
- [Input Requirements](#input-requirements)
- [Example Project](#example-project)
- [Configuration Options](#configuration-options)
- [Rendering & Hardware Optimization](#rendering--hardware-optimization)
- [Archival Research Workflow](#archival-research-workflow)
- [Quality Assurance](#quality-assurance)
- [YouTube Publishing Preparation](#youtube-publishing-preparation)
- [Project Architecture](#project-architecture)
- [Troubleshooting & Known Limitations](#troubleshooting--known-limitations)
- [Roadmap](#roadmap)
- [Contributing & Licensing](#contributing--licensing)
- [Third-Party Attribution](#third-party-attribution)

## Implemented Features

- **13 Procedural 3D PBR Environments** (`src/environments/`): Dark computer workstation, underground server facility, exterior municipal transit building, criminal investigation room, bank vault, corporate office, residential interior, police interrogation room, city street at night, warehouse, security control room, underground corridor, and 3D tactical geographic map.
- **4 Rigged 23-Bone 3D Characters** (`assets/models/`, `src/characters/`): Blender-authored anonymous skinned `.glb` characters (`investigator`, `operator`, `subject`, `engineer`) supporting `walk`, `sit`, `type`, `lookAround`, `openDoor`, `carryObject`, `checkPhone`, `interactComputer`, `inspectRack`, `breathing`, and `handGestures`.
- **Visual Diversity & Repetition Prevention** (`src/director/shot-registry.mjs`): Tracks composition keys, camera slots, and subjects across shots and resolves accidental repetition automatically.
- **22 Investigative Graphic Components** (`src/graphics/overlay-components.js`): Glowing quote capsules, cobalt dossier portraits, animated connection graphs, red-highlighted URLs, clean browser reconstructions, sequential record-vs-evidence comparisons, redacted documents, geographic telemetry, empty drive bay audits, and archival photo frames.
- **13 Cinematic Camera Modes** (`src/cameras/camera-director.js`): `dollyIn`, `dollyOut`, `orbit`, `track`, `overShoulder`, `macroCloseUp`, `overhead`, `cutaway`, `rackFocus` (Bokeh DOF), `handheld`, `continuousTransition`, `matchCut`, and `foregroundOcclusion` with collision bounds.
- **Long-Form Narration Engine & `-14 LUFS` Audio Mastering** (`src/director/`, `src/audio/`): Aligns narration to `voiceover`, layers `earshot` acoustic foley and dark D-minor underscore with FFmpeg `sidechaincompress` ducking, and masters via two-pass EBU R128 `loudnorm` at `48 kHz`.
- **Perceptual QA & YouTube Packaging** (`src/quality/`, `src/thumbnails/`, `src/publishing/`): Runs `dHash`, `SSIM`, black-frame, and frozen-frame checks, exports `1 fps` QA sheets, renders 3 evaluated thumbnail concepts, and generates a complete YouTube metadata & pre-publish checklist package.

## System Requirements

- Ubuntu Linux (tested on Ubuntu with `Intel Core i3-1115G4`, `7 GB RAM`, `Intel UHD Graphics`), macOS, or Windows
- Node.js `v22+`
- FFmpeg & FFprobe
- Chromium or Google Chrome

See [docs/installation.md](docs/installation.md) for full details.

## Installation

```bash
git clone https://github.com/princekjha-dev/fern-documentary.git
cd fern-documentary
npm install
npm test
```

## Quick Start

```bash
# Fast 960x540 draft check
node src/engine/produce.mjs examples/the-server-that-shouldnt-exist --draft --out renders/draft.mp4

# Full 1920x1080 @ 25fps production render + QA + thumbnails + publishing package
node src/engine/produce.mjs examples/the-server-that-shouldnt-exist --production --out renders/example_v4.mp4
```

See [docs/quickstart.md](docs/quickstart.md).

## Prompt-Based & CLI Usage

- **Agent Skill:** Activate `fern-documentary` via [SKILL.md](SKILL.md) inside Google Antigravity, Claude Code, or compatible agent runners.
- **CLI (`produce`):**
  ```bash
  node src/engine/produce.mjs <project-dir> [--draft|--preview|--production] [--resume] [--research] [--no-subtitles] [--out <file.mp4>]
  ```
- **Reference Study CLI (`style.mjs`):**
  ```bash
  node style.mjs check
  node style.mjs produce <project-dir> --production
  ```

## Input Requirements

A project directory requires:
- `script.md` or `script.txt` (see [templates/docu-project/script.md](templates/docu-project/script.md))
- `voiceover.wav` or `voiceover.mp3`
- `subtitles.srt` (optional; exported cleanly to `subtitles.exported.srt` if omitted or reformatted)

## Example Project

`examples/the-server-that-shouldnt-exist/` contains an original 84-second demonstration documentary (*"The Server That Shouldn't Exist"*), including its script, neural voiceover, aligned SRT, shot registry, asset registry, QA reports, three thumbnail concepts, and YouTube launch checklist.

![Demonstration QA Contact Sheet](examples/the-server-that-shouldnt-exist/qa/qa-contact-sheet.jpg)

## Configuration Options

- [config/palette.json](config/palette.json): Canonical obsidian, crimson, dossier blue, and neutral grays.
- [config/hardware-profile.json](config/hardware-profile.json): `draft` (`960x540`), `preview` (`1280x720`), and `production` (`1920x1080`) render profiles and `-14 LUFS` audio targets.
- [config/pacing-rules.json](config/pacing-rules.json): Narrative beat durations and retention rules.

## Rendering & Hardware Optimization

Long-form documentaries (8–40 minutes) are split into sequential chunks (`<= 18 s` in production) with browser context recycling between chunks and checkpointing in `chunks/checkpoint.json` for `--resume` recovery. See [docs/rendering.md](docs/rendering.md).

## Archival Research Workflow

Real-world projects can pass `--research` to query Wikimedia Commons for verified public-domain or CC-licensed images, download permitted media locally, and write `asset-registry.json`. Fictional demonstrations never fabricate real sources. See [docs/archival-research.md](docs/archival-research.md).

## Quality Assurance

Every production run executes [src/quality/qa-verifier.mjs](src/quality/qa-verifier.mjs), generating `final-qa-report.json`, `visual-similarity-report.json`, `repeated-shot-report.json`, `black-frame-report.json`, `frozen-frame-report.json`, `audio-loudness-report.json`, `qa-contact-sheet.jpg`, and `qa-1fps-sheet-*.jpg`.

## YouTube Publishing Preparation

Every production run generates `publishing/thumbnails/concept-a.png`, `concept-b.png`, `concept-c.png`, `recommended.jpg`, `publishing/youtube-package.md`, and `publishing/pre-publish-checklist.md`. See [docs/publishing.md](docs/publishing.md).

## Project Architecture

See [docs/architecture.md](docs/architecture.md) for the complete module map across `src/`.

## Troubleshooting & Known Limitations

- See [docs/troubleshooting.md](docs/troubleshooting.md) for common fixes.
- **Known Limitations:** Real-time frame capture in headless WebGL runs sequentially (`workerLimit: 1`) on 7 GB RAM integrated GPUs (~2–4 minutes per 90 s at 1080p); archival auto-download (`--research`) currently queries Wikimedia Commons and requires manual review for external newspaper or court PDFs.

## Roadmap

- Expanded local GLB prop packs for specialized forensic scenes
- Additional automated archive adapters (Library of Congress / Internet Archive image verification)

## Contributing & Licensing

- See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
- **License Notice:** No software license file currently exists in this repository. Before granting open-source reuse permissions, the author (**Prince Kumar Jha**) must choose and add an explicit `LICENSE` file.

## Third-Party Attribution

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). This project is an independent work and is not affiliated with Fern, Anthropic, HyperFrames, or Three.js.

## Author

**Prince Kumar Jha** — [https://github.com/princekjha-dev](https://github.com/princekjha-dev)
# fern-documentary
