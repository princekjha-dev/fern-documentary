/**
 * Deterministic transition engine matching Fern's editorial rhythm:
 * hardCut, glitchFlash, foregroundOcclusion, matchCut, dipToBlack
 */
export function computeTransitionState(type = "hardCut", localTime = 0, duration = 1, transDur = 0.24) {
  const out = {
    blackAlpha: 0,
    glitchIntensity: 0,
    occlusionX: -1.5,
    occlusionAlpha: 0,
  };

  if (type === "hardCut") return out;

  const inTail = localTime >= duration - transDur;
  const inHead = localTime <= transDur;

  if (type === "glitchFlash" && inHead) {
    const p = 1 - localTime / transDur;
    out.glitchIntensity = Math.max(0, Math.min(1, p));
  } else if (type === "dipToBlack") {
    if (inHead) out.blackAlpha = 1 - localTime / transDur;
    else if (inTail) out.blackAlpha = (localTime - (duration - transDur)) / transDur;
  } else if (type === "foregroundOcclusion" && inHead) {
    const p = localTime / transDur;
    out.occlusionAlpha = 1;
    out.occlusionX = -0.2 + p * 1.4;
  }
  return out;
}
