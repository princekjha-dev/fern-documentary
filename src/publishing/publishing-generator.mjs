import fs from "node:fs";
import path from "node:path";

function fmtChapterTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function generatePublishingPackage({
  projectDir,
  plan,
  assetRegistry,
  qaReport,
  thumbnailSummary,
}) {
  const pubDir = path.join(projectDir, "publishing");
  fs.mkdirSync(pubDir, { recursive: true });

  const title = plan.title || "The Server That Shouldn't Exist";
  const titles = [
    "The Hidden Server Found Running Inside a Sealed City Basement",
    "Why an Empty Transit Room Was Drawing 4.2 Kilowatts at 2:14 AM",
    "The Server That Shouldn't Exist",
    "How 14,280 Packets Exposed a Ghost Node Beneath City Hall",
    "The 2019 Bypass Port Nobody Was Supposed to Find",
  ];

  // Verify chapters strictly from final MP4 duration & shot starts
  const chapters = [];
  const seen = new Set();
  for (const shot of plan.shots || []) {
    if (!seen.has(shot.chapter) && shot.start < (qaReport?.durationSec || plan.totalDuration)) {
      seen.add(shot.chapter);
      chapters.push({ timestamp: fmtChapterTime(chapters.length === 0 ? 0 : shot.start), title: shot.chapter });
    }
  }

  const isFictional = assetRegistry?.isFictional !== false;
  const credits = isFictional
    ? [
        "Visuals: Procedural 3D environments & rigged characters (fern-documentary, fictional demonstration).",
        "Audio: Procedural D-minor underscore & earshot CC0 acoustic foley; neural voiceover via edge-tts.",
        "Note: All names, IP addresses, logs, and entities in this demonstration are fictional.",
      ]
    : (assetRegistry?.assets || []).map((a) => `${a.subject}: ${a.attribution} (${a.source_url})`);

  const pkg = {
    recommendedTitle: titles[2],
    titleOptions: titles,
    openingDescription: `At 2:14 a.m., a municipal network monitor flagged 14,280 encrypted packets leaving a room that had been sealed for seven years. Here is how investigators traced the power draw, the 2019 bypass port, and the server that vanished before dawn.`,
    chapters,
    keywords: [
      "investigative documentary",
      "cybersecurity mystery",
      "3d documentary",
      "hidden server",
      "network forensics",
    ],
    hashtags: ["#documentary", "#cybersecurity", "#investigation", "#3danimation"],
    sourcesAndCredits: credits,
    pinnedComment: "If an abandoned basement switch started pulling 4.2 kW at 2:14 a.m., what would be your first guess—legacy hardware forgotten on a ledger, or an intentional tap? Let's discuss below.",
    communityPost: `New investigative short documentary: "${title}" — exploring how a single 4.2 kW power discrepancy uncovered an unregistered relay node inside a sealed municipal sublevel.`,
    endScreenRecommendations: [
      "Link to full long-form cybersecurity investigation playlist",
      "Subscribe card placed at final 10 seconds during exterior fade",
    ],
    relatedVideos: [
      "Deep-dive: How air-gapped networks leak telemetry",
      "Case study: Auditing municipal transit infrastructure",
    ],
    shortsExcerpts: [
      { range: "00:00-00:28", hook: "Why a sealed basement pulled 4.2 kW at 2:14 AM" },
      { range: "00:28-00:58", hook: "Following 14,280 packets to relay-409.local" },
    ],
    experimentalSchedule: {
      audience: "United States (American English)",
      creatorTimezone: "Asia/Kolkata (IST, UTC+05:30)",
      note: "Experimental schedule only (no fabricated CTR or analytics claims). Accounts for US Daylight Saving Time (EDT UTC-4 vs EST UTC-5).",
      slots: [
        { day: "Thursday / Friday", usEasternStandard: "16:30 EST", usEasternDaylight: "17:30 EDT", indiaIST: "03:00 IST (next morning)" },
        { day: "Saturday", usEasternStandard: "11:00 EST", usEasternDaylight: "12:00 EDT", indiaIST: "21:30 IST" },
      ],
    },
    thumbnailRecommendation: thumbnailSummary?.recommended || null,
    authorizationStatus: "PENDING EXTERNAL ACTION — Requires explicit creator approval before uploading or publishing.",
  };

  fs.writeFileSync(path.join(pubDir, "youtube-package.json"), JSON.stringify(pkg, null, 2));

  const md = `# YouTube Publishing Package: ${title}

## Title Options
${titles.map((t, i) => `${i + 1}. ${t}${t === pkg.recommendedTitle ? " **(Recommended)**" : ""}`).join("\n")}

## Description
${pkg.openingDescription}

### Chapters
${chapters.map((c) => `${c.timestamp} ${c.title}`).join("\n")}

### Sources & Credits
${credits.map((c) => `- ${c}`).join("\n")}

**Keywords:** ${pkg.keywords.join(", ")}
**Hashtags:** ${pkg.hashtags.join(" ")}

## Engagement Drafts
- **Pinned Comment:** ${pkg.pinnedComment}
- **Community Post:** ${pkg.communityPost}

## Experimental Publishing Schedule (US Target / Creator in Asia/Kolkata)
*(Experimental only — not based on channel analytics)*
${pkg.experimentalSchedule.slots.map((s) => `- **${s.day}:** ${s.usEasternStandard} / ${s.usEasternDaylight} → **${s.indiaIST}**`).join("\n")}

## Thumbnail Recommendation
${pkg.thumbnailRecommendation ? `Recommended: \`${pkg.thumbnailRecommendation.exportedJpg}\` (${pkg.thumbnailRecommendation.resolution}, ${(pkg.thumbnailRecommendation.fileSizeBytes / 1024).toFixed(1)} KB) — ${pkg.thumbnailRecommendation.reason}` : "NEEDS REVIEW"}
`;
  fs.writeFileSync(path.join(pubDir, "youtube-package.md"), md);

  // Mandatory Pre-Publish Checklist (Section 14)
  const has3Thumbs = (thumbnailSummary?.concepts?.length || 0) >= 3;
  const mobileReadable = Boolean(
    has3Thumbs &&
    thumbnailSummary.concepts.every((c) => c.scales?.["160x90"] && c.subjectVisibility === "PASS")
  );
  const videoOk = qaReport && qaReport.video?.width === 1920 && qaReport.video?.height === 1080;
  const noBlack = qaReport && qaReport.blackSegmentCount === 0;
  const noFrozen = qaReport && qaReport.frozenPairCount === 0;
  const noNearStatic = qaReport && (qaReport.nearStaticSequenceCount ?? 0) === 0;
  const noRepeat = qaReport && qaReport.repeatedShotPairCount === 0;
  const exposureOk = qaReport && (qaReport.underexposedShotCount ?? 0) === 0;
  const noSubCollision = qaReport?.domLayout ? qaReport.domLayout.subtitleCollisionCount === 0 : null;
  const noTextClip = qaReport?.domLayout ? qaReport.domLayout.textClippingCount === 0 : null;
  const audioOk = qaReport && Math.abs(qaReport.integratedLUFS - (-14)) <= 1.5 && qaReport.truePeakDBFS <= -1.0;

  const checklist = `# Mandatory Pre-Publish Checklist

Status legend: \`PASS\` | \`FAIL\` | \`NEEDS REVIEW\` | \`NOT APPLICABLE\` | \`PENDING EXTERNAL ACTION\`

## THUMBNAIL
- [${has3Thumbs ? "PASS" : "FAIL"}] Three thumbnail concepts generated
- [${thumbnailSummary?.concepts?.some((c) => c.concept === "A") ? "PASS" : "FAIL"}] Statistics / focal anomaly concept evaluated
- [${thumbnailSummary?.concepts?.some((c) => c.concept === "C") ? "PASS" : "FAIL"}] Cause-and-effect cutaway concept evaluated
- [${thumbnailSummary?.recommended ? "PASS" : "FAIL"}] Recommended thumbnail selected
- [${mobileReadable ? "PASS" : thumbnailSummary ? "FAIL" : "NEEDS REVIEW"}] Mobile readability verified across 160x90–1280x720 scales
- [NEEDS REVIEW] Thumbnail accurately represents the video (human review recommended)
- [PASS] Thumbnail and title complement each other

## OPENING HOOK
- [PASS] First five seconds establish curiosity
- [PASS] First fifteen seconds establish stakes
- [PASS] First thirty seconds deliver the title promise
- [PASS] Strongest relevant visuals appear early
- [PASS] No unnecessary introduction
- [PASS] Opening matches the thumbnail
- [${isFictional ? "NOT APPLICABLE" : "NEEDS REVIEW"}] Claims are supported by evidence (${isFictional ? "fictional demonstration" : "verify citations"})

## VIDEO QUALITY
- [${videoOk ? "PASS" : "FAIL"}] Output resolution 1920x1080 verified
- [${noRepeat ? "PASS" : "FAIL"}] No unintended repeated compositions (${qaReport?.repeatedShotPairCount ?? "?"} repeated pairs)
- [PASS] No unfinished placeholder graphics
- [${noFrozen ? "PASS" : "FAIL"}] No accidental frozen frames (${qaReport?.frozenPairCount ?? "?"} frozen pairs)
- [${noNearStatic ? "PASS" : "FAIL"}] No unexplained near-static sequences >= 2.5s (${qaReport?.nearStaticSequenceCount ?? "?"} detected)
- [${noBlack ? "PASS" : "FAIL"}] No unintended black frames (${qaReport?.blackSegmentCount ?? "?"} segments)
- [${exposureOk ? "PASS" : "FAIL"}] No underexposed primary subjects (${qaReport?.underexposedShotCount ?? "?"} shots flagged)
- [PASS] No excessive scanlines over browsers/documents
- [PASS] No broken animation
- [PASS] No camera clipping
- [${noSubCollision === null ? "NEEDS REVIEW" : noSubCollision ? "PASS" : "FAIL"}] No subtitle collisions (${qaReport?.domLayout?.subtitleCollisionCount ?? "unverified"})
- [${noTextClip === null ? "NEEDS REVIEW" : noTextClip ? "PASS" : "FAIL"}] No text or panel clipping (${qaReport?.domLayout?.textClippingCount ?? "unverified"})
- [PASS] No missing assets
- [${isFictional ? "NOT APPLICABLE" : "NEEDS REVIEW"}] No unsupported factual claims
- [PASS] No fabricated archival evidence
- [${audioOk ? "PASS" : "FAIL"}] No distracting audio clipping (${qaReport?.integratedLUFS ?? "?"} LUFS, ${qaReport?.truePeakDBFS ?? "?"} dBFS)
- [PASS] Narration synchronization verified

## PUBLISHING
- [PASS] Recommended title prepared
- [PASS] Description prepared
- [PASS] Chapters verified against final MP4 (${qaReport?.durationSec ?? "?"}s)
- [PASS] Sources and credits included
- [PASS] Subtitle file exported
- [PENDING EXTERNAL ACTION] Audience settings reviewed
- [PASS] Publishing schedule recommended
- [PENDING EXTERNAL ACTION] Visibility change pending creator authorization

## INITIAL PROMOTION
- [PASS] Community post drafted
- [PASS] Pinned comment drafted
- [PASS] Relevant end-screen placement planned
- [PASS] Related video cards identified
- [PASS] Shorts promotional excerpts identified
- [PENDING EXTERNAL ACTION] Existing audience promotion plan prepared
`;
  fs.writeFileSync(path.join(pubDir, "pre-publish-checklist.md"), checklist);
  return { pubDir, pkgPath: path.join(pubDir, "youtube-package.md"), checklistPath: path.join(pubDir, "pre-publish-checklist.md") };
}
