# Troubleshooting

- **Chromium / WebGL fails to launch:** Set `CHROME_PATH=/path/to/chrome` in `.env` or run `node style.mjs check --fix` to install the headless browser.
- **High memory usage on 7 GB RAM:** Use `--draft` or `--preview` for iteration, and keep `recycleBrowserEveryChunks: 1` in `config/hardware-profile.json` during `--production`.
- **Audio peak above -1.0 dBTP after AAC encoding:** Adjust `maxTruePeakDB` in `config/hardware-profile.json` or the `alimiter` ceiling in `src/audio/mix-master.mjs` and re-run with `--resume`.
- **Interrupted render:** Pass `--resume` to continue from `chunks/checkpoint.json`.
