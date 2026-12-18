# Installation

## System Requirements

- **OS:** Ubuntu Linux (22.04+ / 24.04+), macOS, or Windows 10/11
- **Node.js:** v22.0 or newer
- **FFmpeg & FFprobe:** v5.0 or newer (`libx264`, `aac`, `ebur128`, `loudnorm`)
- **Chromium / Google Chrome:** Installed locally or via Playwright (`CHROME_PATH` optional)
- **Optional Tools:**
  - `Blender 5+` (only required to regenerate `.glb` character rigs via `src/characters/generate-characters.py`)
  - `earshot` (optional acoustic foley generator; pre-built WAVs ship in `assets/audio/`)
  - `edge-tts` (optional neural TTS generator for sample voiceovers)

## Install Dependencies

```bash
git clone https://github.com/princekjha-dev/fern-documentary.git
cd fern-documentary
npm install
```

Verify the environment:

```bash
npm test
node style.mjs check
```
