# Security Policy

## Reporting a Vulnerability

If you discover a security issue (such as unsafe command execution, path traversal in the local asset server, or credential leakage), please open a private security advisory on GitHub (`https://github.com/princekjha-dev/fern-documentary/security`) rather than posting public exploit details.

## Operational Guardrails

- The local HTTP server in `src/renderer/chunk-renderer.mjs` binds strictly to `127.0.0.1` and serves files only inside `SKILL_ROOT` or the active project directory.
- Archival research network requests (`--research`) only query read-only public archive APIs and validate image MIME types and permitted licenses before saving locally.
- Never store secrets or API keys inside project folders or commit `.env` files.
