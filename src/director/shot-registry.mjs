/**
 * Visual Diversity & Shot Registry (Section 02):
 * Prevents repeated compositions, repeated environments, and repeated camera paths
 * unless explicitly marked as an intentional callback or continuous scene movement.
 */
export class ShotRegistry {
  constructor() {
    this.shots = [];
  }

  compositionKey(c) {
    const ov = (c.overlays && c.overlays[0]?.type) || "none";
    return `${c.environment}::${c.cameraSlot || c.camera?.mode || "default"}::${ov}`;
  }

  /**
   * Checks candidate shot against recent shots and resolves accidental repetition.
   */
  registerShot(candidate, alternatives = []) {
    const key = this.compositionKey(candidate);
    const recent = this.shots.slice(-4);
    const isDuplicate = !candidate.isIntentionalCallback && recent.some((r) => {
      if (r.compositionKey === key) return true;
      if (r.environment === candidate.environment && r.cameraMode === candidate.camera?.mode && !(candidate.overlays?.length)) {
        return true;
      }
      return false;
    });

    let chosen = candidate;
    let flaggedRepetition = false;

    if (isDuplicate) {
      flaggedRepetition = true;
      for (const alt of alternatives) {
        const altKey = this.compositionKey(alt);
        if (!recent.some((r) => r.compositionKey === altKey)) {
          chosen = alt;
          break;
        }
      }
    }

    const prevKey = this.shots.length ? this.shots[this.shots.length - 1].compositionKey : null;
    const record = {
      sceneId: chosen.id,
      start: chosen.start,
      end: chosen.end,
      environment: chosen.environment,
      cameraMode: chosen.camera?.mode || "default",
      character: chosen.character?.role || null,
      characterAction: chosen.character?.action || null,
      cameraPosition: chosen.camera?.from || [0, 1.5, 3],
      cameraOrientation: chosen.camera?.lookAt || [0, 1.2, 0],
      focalLength: chosen.camera?.fov ? Math.round(24 / Math.tan((chosen.camera.fov * Math.PI) / 360) * 0.75) : 35,
      lightingConfiguration: chosen.lighting || "environment-default",
      primarySubject: chosen.primarySubject || chosen.character?.role || chosen.overlays?.[0]?.type || chosen.environment,
      visualPurpose: chosen.visualPurpose || chosen.beatType,
      narrativeInformation: chosen.subtitle || "",
      previouslyUsedComposition: prevKey,
      compositionKey: this.compositionKey(chosen),
      repetitionAvoided: flaggedRepetition,
      assetReferences: chosen.assetReferences || [],
    };
    this.shots.push(record);
    return { shot: chosen, record };
  }

  exportRegistry() {
    return {
      totalShots: this.shots.length,
      uniqueCompositions: new Set(this.shots.map((s) => s.compositionKey)).size,
      repetitionsResolved: this.shots.filter((s) => s.repetitionAvoided).length,
      shots: this.shots,
    };
  }
}
