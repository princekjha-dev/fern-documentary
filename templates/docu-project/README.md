# Documentary Project Template

Place these files in your project folder:

- `script.md` (or `script.txt`): Narration organized by `## Chapter` headings. Optional inline tags `[env:...]`, `[overlay:...]`, `[char:role:action]`, `[cam:mode]`, `[transition:...]` override automatic selection.
- `voiceover.wav` (or `voiceover.mp3`): Master narration track.
- `subtitles.srt` (optional): Exact cue timestamps aligned to `voiceover`.

Run from `fern-documentary/`:

```bash
node engine/produce.mjs /path/to/project --production
```
