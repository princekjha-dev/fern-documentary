# Contributing to fern-documentary

Thank you for contributing to `fern-documentary`.

## Development Setup

1. Install Node.js 22+, FFmpeg, and optionally Blender 5+ and `earshot`.
2. Run `npm install` to install `three` and `playwright-core`.
3. Run `npm test` to verify configuration, imports, documentation links, and core unit checks.

## Pull Request Guidelines

- Keep all runtime paths portable via `src/engine/runtime-config.mjs` (never hardcode machine-specific paths).
- Preserve deterministic rendering (`t`-based animation only; avoid `Math.random()` or `Date.now()` inside frame render loops).
- Never commit API keys, credentials, large `.mp4` renders, or unverified third-party copyrighted assets.
- Update `assets/licenses/license-registry.json` whenever adding local models, fonts, or audio assets.
