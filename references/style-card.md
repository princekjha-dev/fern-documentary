# Style card: Fern Dark Investigative Documentary (v2 Production System)

**Copied from:** `fern — The Worst Website on the Dark Web` (0:00 to 1:00)
**In one sentence:** High-contrast obsidian black and crimson investigative documentary blending procedural 3D PBR environments and rigged anonymous characters with glowing monospace quote pills, cobalt-blue dossier frames, and minimal white outline diagrams.

## The look

- **Canvas:** Pure deep obsidian (`#0B0A0B`, 45.2% of sampled frames) with subtle CRT scanline texture for graphics; intense saturated crimson (`#D02102`) lit 3D scenes paired with cool steel-blue (`#3E5DE6`) architectural/server highlights.
- **Palette (`config/palette.json`):**
  - Obsidian Black `#0B0A0B` (primary canvas)
  - Investigative Red `#D02102` / `#EF411A` (alert highlights, rim lighting, target URL boxes)
  - Dossier Blue `#3E5DE6` (subject frames, evidence labels, security topology)
  - Primary White `#E8E8E8` & Secondary Gray `#BFBDBD` (typography, outline icons, connector lines)
- **Type (`assets/fonts/`):** Offline SIL OFL `JetBrains Mono` (quotes, dossier labels, URLs, statistics, packet logs) and `Inter` (browser UI, subtitles, micro-citations).
- **Shapes and surfaces:** Sharp `0px` rectangular cobalt-blue borders (`2px`) on dossier portraits and nameplates; sharp `0px` crimson borders (`3px`, `#D02102`) on target URLs; full stadium pill bubbles (`999px`, glowing white border) for key quotes; light `#ECECEC` browser tab bar over a `#0B0A0B` dark web header.

## 3D Worlds, Characters & Camera

- **Environments (`environments/`):** 12 procedural Three.js PBR environments (`dark-computer-workstation`, `underground-server-facility`, `criminal-investigation-room`, `bank-vault`, `corporate-office`, `residential-interior`, `police-interrogation-room`, `city-street-night`, `warehouse`, `security-control-room`, `underground-corridor`, `geographic-map-env`) with Fresnel volumetric light shafts and instanced props.
- **Characters (`characters/`):** Blender-authored 23-bone rigged `.glb` anonymous characters (`investigator`, `operator`, `subject`) supporting walking, sitting, typing, looking around, opening doors, carrying objects, checking phones, computer interaction, breathing, and gestures.
- **Camera (`cameras/`):** 13 deterministic camera modes (`dollyIn`, `dollyOut`, `orbit`, `track`, `overShoulder`, `macroCloseUp`, `overhead`, `cutaway`, `rackFocus` DOF, `handheld`, `continuousTransition`, `matchCut`, `foregroundOcclusion`) with floor/wall collision clamping.

## The motion & rhythm

- **Reference baseline (`study/cuts.json`):** 21 big changes a minute (`2.73 s` avg shot, `0.04 s` shortest, `22.4 s` longest).
- **Long-form pacing (`config/pacing-rules.json`):** Opening hook `1.5–3 s`, Investigation `3–6 s`, Technical `4–8 s`, Suspense `5–10 s`, Revelation driven by narration.
- **Audio (`audio/`):** Voiceover master + `earshot` foley + dark D-minor underscore bed with automatic `sidechaincompress` ducking, mastered via two-pass `loudnorm` to `-14 LUFS`, `<= -1.0 dBTP`, `48 kHz`.

## Signature moves (retained & expanded)

1. **Glowing Quote Pills & Dossier Graphs:** Centered glowing monospace pills drifting on `#0B0A0B`, and cobalt-framed portraits expanding via `1px` lines into minimal outline icon graphs.
2. **Red-Boxed URL Click → Browser Cut:** Crimson-bordered URL clicked by a pointer cursor and glitch-cutting into a macro browser close-up.
3. **3D Environmental Storytelling & Evidence Reveals:** Continuous crimson-lit workstation and server-aisle camera moves paired with `geoInvestigation`, `evidenceComparison`, `documentRedaction`, `digitalEvidence`, and `animatedStat` overlays.

## What this editor never does

Never uses cheerful saturated backgrounds, bouncy cartoon overshoots, word-by-word pop captions, stickmen/capsule humans, or unmotivated static holds.
