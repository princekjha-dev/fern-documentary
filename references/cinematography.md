# Cinematography Reference

## Camera Director Modes (`src/cameras/camera-director.js`)

- `dollyIn` / `dollyOut`: Smooth eased push-ins and pull-back reveals with floor/wall collision clamping.
- `orbit`: Arc movement around a focal subject (`startAngle`, `endAngle`, `radius`).
- `track`: Parallel lateral tracking alongside moving subjects or corridors.
- `overShoulder`: Tight 34–36° FOV perspective anchored behind an operator's shoulder toward screens/documents.
- `macroCloseUp`: Shallow-DOF (`BokehPass`) close inspection of hardware meters, cables, or empty drive bays.
- `overhead` / `cutaway`: Elevated tactical angles for 3D maps and building sections.
- `rackFocus`: Smooth focal-distance shift between foreground and background evidence.
- `handheld` / `foregroundOcclusion`: Subtle deterministic multi-frequency drift and foreground frame wipes.

## Anti-Repetition Camera Slots

Avoid reusing identical framing back-to-back. Alternate exterior establishing shots, door entries, macro hardware details, over-shoulder views, and overhead maps.
