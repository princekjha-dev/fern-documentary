# Third-Party Notices

`fern-documentary` uses, packages, or derives conventions from the following third-party software and open-source assets. `fern-documentary` is an independent project by Prince Kumar Jha and is not affiliated with Fern, Anthropic, HyperFrames, Three.js, or Google.

The author of `fern-documentary` has not yet selected an open-source license for original repository code (`package.json` is currently `"UNLICENSED"`). Choosing a repository license remains separate from the third-party notices preserved below.

## Software & Assets Used Directly

- **Three.js** (`three` ^0.170.0) — MIT License. WebGL/PBR 3D rendering, `GLTFLoader`, and post-processing (`EffectComposer`, `UnrealBloomPass`, `BokehPass`).
- **Playwright Core** (`playwright-core` ^1.50.0) — Apache-2.0 License. Headless Chromium capture and automated DOM layout QA.
- **HyperFrames** (`hyperframes@0.9.40`) — Apache-2.0 License. Used by the `style.mjs` reference-copying workflow.
- **FFmpeg / FFprobe** — LGPL/GPL (system binary). Video encoding, chunk concatenation, sidechain audio ducking, and EBU R128 loudness verification.
- **JetBrains Mono** — SIL Open Font License 1.1 (`assets/fonts/JetBrainsMono-Regular.ttf`).
- **Inter** — SIL Open Font License 1.1 (`assets/fonts/Inter-Variable.ttf`).
- **earshot** — Local foley audio synthesis (`assets/audio/*.wav`).
- **yt-dlp** — The Unlicense. Optional reference downloader invoked by `style.mjs reference`.

## Preserved Upstream Notices

### `claude-copy-style` (jasonc00person/claude-copy-style) — MIT License
Provided the original `style.mjs` CLI harness and `template.html` reference-study kit preserved in this repository.

### `explainer-video` (`Copyright (c) 2026 Crazy Mei (@CrazyKaomei / github.com/kaomei)`) — MIT License
Architectural study files (`AGENTS.md`, `core/`, `docs/`, `skills/`, `styles/`, and `LICENSE`) originally co-located in the workspace before the V4 refactor and preserved in archival backup. While those upstream files were separated out of the runtime repository during cleanup, any shared documentary pipeline patterns (chunked Three.js capture, EBU R128 -14 LUFS audio mastering targets, and QA sheet workflows) retain upstream MIT attribution below:

```text
MIT License

Copyright (c) 2026 Crazy Mei (@CrazyKaomei / github.com/kaomei)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
