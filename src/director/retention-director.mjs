import { loadJsonConfig } from "../engine/runtime-config.mjs";

const PACING = loadJsonConfig("config/pacing-rules.json");

const BEAT_KEYWORDS = [
  { type: "contradiction", re: /\b(contradict|impossible|shouldn't exist|never existed|offline|disconnected|officially|denied|lie|falsified|zero records|no record)\b/i },
  { type: "revelation", re: /\b(actually|truth|behind|secretly|reveals?|discovered|unmasked|hidden|master|controlled|final|intercepted)\b/i },
  { type: "discovery", re: /\b(found|trace|logged|packets?|domain|url|\.onion|\.local|server|ip address|capture|evidence|footage|audit)\b/i },
  { type: "technical", re: /\b(route|encrypt|protocol|firewall|bandwidth|voltage|kilowatt|rack|fiber|relay|dns|port|terminal)\b/i },
  { type: "stakes", re: /\b(million|thousand|risk|threat|compromised|exposed|victim|danger|city|transit|critical|financial)\b/i },
  { type: "suspense", re: /\b(silent|dark|basement|underground|locked|vault|shadow|midnight|alone|waited|watched|disappeared)\b/i },
  { type: "resolution", re: /\b(shut down|arrested|remains|still|unanswered|today|nobody knows|never found|case)\b/i },
];

export function classifyNarrativeBeat(text, idx, totalBeats, startTime) {
  if (idx === 0 || startTime < 6) return "cold_open";
  if (startTime < 16 && idx <= 2) return "stakes";
  if (startTime < 30 && idx <= 4) return "mystery";
  if (idx === totalBeats - 1) return "resolution";

  for (const rule of BEAT_KEYWORDS) {
    if (rule.re.test(text)) return rule.type;
  }
  return "investigation";
}

export function selectEnvironmentForBeat(text, beatType, prevEnv) {
  const s = text.toLowerCase();
  let env = null;
  if (/\b(server|rack|datacenter|data center|colocation|aisle|blade)\b/.test(s)) env = "underground-server-facility";
  else if (/\b(vault|safe|deposit|bank|laser)\b/.test(s)) env = "bank-vault";
  else if (/\b(interrogat|detective|confess|mirror|suspect)\b/.test(s)) env = "police-interrogation-room";
  else if (/\b(street|road|alley|outside|city|night|camera pole)\b/.test(s)) env = "city-street-night";
  else if (/\b(warehouse|crate|dock|storage|pallet)\b/.test(s)) env = "warehouse";
  else if (/\b(cctv|control room|security room|monitor wall|guard)\b/.test(s)) env = "security-control-room";
  else if (/\b(corridor|tunnel|basement|sublevel|hallway|door)\b/.test(s)) env = "underground-corridor";
  else if (/\b(map|route|coordinate|border|sector|geographic|city-wide)\b/.test(s)) env = "geographic-map-env";
  else if (/\b(office|executive|ceo|boardroom|corporate)\b/.test(s)) env = "corporate-office";
  else if (/\b(apartment|home|house|bedroom|resident)\b/.test(s)) env = "residential-interior";
  else if (/\b(board|case file|dossier|folder|investigat)\b/.test(s)) env = "criminal-investigation-room";
  else if (/\b(terminal|laptop|screen|packet|browser|url|keyboard|workstation|log)\b/.test(s)) env = "dark-computer-workstation";

  if (!env) {
    const cycle = [
      "dark-computer-workstation",
      "underground-server-facility",
      "criminal-investigation-room",
      "underground-corridor",
      "security-control-room",
      "geographic-map-env",
    ];
    env = cycle[Math.abs(text.length + (beatType.length * 3)) % cycle.length];
    if (env === prevEnv) {
      env = cycle[(cycle.indexOf(env) + 1) % cycle.length];
    }
  }
  return env;
}

const CAMERA_POOL = {
  cold_open: ["dollyIn", "handheld", "foregroundOcclusion"],
  stakes: ["orbit", "track", "dollyIn"],
  mystery: ["dollyOut", "overShoulder", "rackFocus"],
  investigation: ["track", "overShoulder", "dollyIn", "orbit"],
  technical: ["macroCloseUp", "cutaway", "overhead"],
  contradiction: ["dollyIn", "macroCloseUp", "rackFocus"],
  discovery: ["macroCloseUp", "dollyIn", "overShoulder"],
  suspense: ["dollyIn", "handheld", "foregroundOcclusion"],
  revelation: ["dollyOut", "overhead", "orbit"],
  resolution: ["dollyOut", "foregroundOcclusion"],
};

export function pickCameraMode(beatType, idx, prevMode) {
  const choices = CAMERA_POOL[beatType] || CAMERA_POOL.investigation;
  let pick = choices[idx % choices.length];
  if (pick === prevMode && choices.length > 1) {
    pick = choices[(idx + 1) % choices.length];
  }
  return pick;
}

export function getBeatPacingRange(beatType) {
  return PACING.beatPacing[beatType] || { minSec: 3.0, maxSec: 6.0 };
}
