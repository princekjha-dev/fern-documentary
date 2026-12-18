# Quick Start

1. Copy the starter project template:

```bash
cp -r templates/docu-project ./my-investigation
```

2. Add your narration files inside `./my-investigation/`:
   - `script.md` (or `script.txt`)
   - `voiceover.wav` (or `voiceover.mp3`)
   - `subtitles.srt` (optional)

3. Run a fast draft or preview render first:

```bash
node src/engine/produce.mjs ./my-investigation --draft --out renders/my-draft.mp4
```

4. Run the full 1080p production build (includes QA verification, 3 YouTube thumbnail concepts, and publishing package):

```bash
node src/engine/produce.mjs ./my-investigation --production --out renders/my-film.mp4
```
