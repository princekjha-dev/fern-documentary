/**
 * Fern Investigative Overlay Component Library (V5 Refinement)
 * - Progressive narration-synchronized animations (zero static holds)
 * - Contextual asymmetric layouts over 3D environments (no empty centered black voids)
 * - Full-frame sequential document inspection & directional graph flow
 */
import { segmentSubtitleLines } from "../subtitles/subtitle-engine.mjs";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const step = (u, n = 6) => Math.floor(clamp(u, 0, 1) * n) / n;
const smooth = (u) => {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtNum(n) {
  return Math.round(n).toLocaleString("en-US");
}

function glitchRevealStyle(u, dur = 0.35, localTime = 0) {
  const p = step(localTime / dur, 6);
  const clipRight = ((1 - p) * 100).toFixed(1);
  return `clip-path: inset(0 ${clipRight}% 0 0); opacity: ${(0.25 + 0.75 * p).toFixed(2)};`;
}

export const OVERLAY_COMPONENTS = {
  // Contextual kinetic quotation capsule over visible 3D scene (asymmetric lower-third / left anchor)
  quoteCapsule(spec, t, dur) {
    const text = spec.text || "";
    const p = clamp(t / 0.25, 0, 1);
    const drift = clamp(t / Math.max(0.5, dur), 0, 1);
    const scale = (0.94 + 0.06 * smooth(p)) + drift * 0.045;
    const xShift = -16 + drift * 22;
    const op = smooth(p);
    const fontSize = text.length > 48 ? "1.95rem" : text.length > 32 ? "2.35rem" : "2.75rem";
    return `
      <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(11,10,11,0.72) 0%, rgba(11,10,11,0.12) 44%, rgba(11,10,11,0.22) 100%);"></div>
      <div style="position:absolute;left:5%;top:8%;max-width:86vw;opacity:${op.toFixed(3)};transform:translateX(${xShift.toFixed(1)}px) scale(${scale.toFixed(4)});transform-origin:left top;">
        <div style="font-size:0.88rem;color:#EF411A;letter-spacing:0.14em;margin-bottom:10px;">${esc(spec.topTag || "ANOMALY DETECTED · 02:14 AM")}</div>
        <div class="fern-pill" style="font-size:2.2rem;max-width:82vw;white-space:normal;text-align:left;line-height:1.25;padding:1.1rem 2.3rem;">
          ${esc(text)}
        </div>
      </div>
    `;
  },

  // Asymmetric contextual dossier over investigation corkboard
  dossierPortrait(spec, t, dur) {
    const p = step(t / 0.35, 5);
    const lp = step(Math.max(0, t - 0.16) / 0.38, 6);
    const pan = smooth(clamp(t / Math.max(0.5, dur), 0, 1));
    const cardScale = 0.96 + pan * 0.06;
    const row2Op = smooth(clamp((t - dur * 0.35) / 0.45, 0, 1));
    const row3Op = smooth(clamp((t - dur * 0.60) / 0.45, 0, 1));
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.58);"></div>
      <div style="position:absolute;left:6.5%;top:18%;display:flex;align-items:stretch;gap:28px;transform:scale(${cardScale.toFixed(4)});transform-origin:left center;">
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
          <div class="fern-card fern-card-blue" style="width:250px;height:295px;padding:0;overflow:hidden;clip-path:inset(${((1 - p) * 100).toFixed(1)}% 0 0 0);">
            ${spec.photoUrl ? `<img src="${esc(spec.photoUrl)}" style="width:100%;height:100%;object-fit:cover;filter:contrast(1.08) saturate(0.85);" />` : `
            <svg viewBox="0 0 260 310" width="250" height="295">
              <defs><linearGradient id="dpbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5d636d"/><stop offset="100%" stop-color="#363a42"/></linearGradient></defs>
              <rect width="260" height="310" fill="url(#dpbg)"/>
              <path d="M26 310 C28 225, 76 200, 130 200 C184 200, 232 225, 234 310 Z" fill="#23262c"/>
              <path d="M100 202 L130 242 L160 202" fill="#464b54"/>
              <rect x="110" y="160" width="40" height="46" rx="14" fill="#8c9098"/>
              <ellipse cx="130" cy="116" rx="48" ry="60" fill="#b4b8c0"/>
              <path d="M82 110 C82 50, 178 50, 178 110 C162 76, 98 76, 82 110 Z" fill="#2b2e34"/>
            </svg>`}
          </div>
          <div class="fern-card fern-card-blue" style="width:250px;padding:9px 12px;text-align:center;font-size:1.45rem;${glitchRevealStyle(lp, 0.38, Math.max(0, t - 0.14))}">
            ${esc(spec.name || "MARCUS HALE")}
          </div>
        </div>
        <div class="fern-card" style="width:520px;display:flex;flex-direction:column;justify-content:center;gap:18px;background:rgba(11,10,11,0.90);">
          <div style="font-size:0.9rem;color:#3E5DE6;letter-spacing:0.12em;">CONTRACTOR LEASE RECORD · FICTIONAL</div>
          <div style="font-size:1.4rem;color:#E8E8E8;">Clearance: <span style="color:#BFBDBD;">2019 Station Retrofit</span></div>
          <div style="font-size:1.25rem;color:#BFBDBD;opacity:${row2Op.toFixed(2)};border-top:1px solid #262932;padding-top:12px;">
            Badge ID: <span style="color:#E8E8E8;">#409-MH</span> · Terminal: <span style="color:#EF411A;">B2-CONCOURSE</span>
          </div>
          <div style="font-size:1.15rem;color:#EF411A;opacity:${row3Op.toFixed(2)};border-top:1px solid #262932;padding-top:12px;">
            Status: Unaccounted for after 02:14 spike
          </div>
        </div>
      </div>
    `;
  },

  // Progressive Animated Investigation Graph (fixes 42.80-45.76s static hold!)
  // Reveals connections individually across full duration, animates directional packet pulse, spotlights active node.
  investigationGraph(spec, t, dur) {
    const nodes = spec.nodes || [
      { id: "subject", label: "Marcus Hale", icon: "user", blue: true },
      { id: "relay", label: "Internal Proxy", icon: "router" },
      { id: "packets", label: "14,280 pkts/hr", icon: "terminal", countTo: 14280, unit: "pkts/hr" },
      { id: "target", label: "relay-409.local", icon: "globe", red: true },
    ];
    const u = clamp(t / Math.max(0.5, dur), 0, 1);
    const activeHop = Math.min(nodes.length - 1, Math.floor(u * nodes.length));
    // Smooth camera focus drift following the active hop from left to right across the full shot
    const camX = (0.14 - u * 0.24) * 240;
    const camScale = 1.04 + Math.sin(u * Math.PI) * 0.06;

    const iconSvg = (kind) => {
      if (kind === "router") {
        return `<svg viewBox="0 0 80 80" width="60" height="60"><rect x="10" y="44" width="60" height="22" rx="3" fill="none" stroke="#E8E8E8" stroke-width="3"/><circle cx="24" cy="55" r="3" fill="#E8E8E8"/><line x1="56" y1="44" x2="56" y2="20" stroke="#E8E8E8" stroke-width="3"/><path d="M44 26 A 16 16 0 0 1 68 26" fill="none" stroke="#E8E8E8" stroke-width="2.5"/></svg>`;
      }
      if (kind === "terminal") {
        return `<svg viewBox="0 0 80 80" width="60" height="60"><rect x="10" y="14" width="60" height="50" rx="3" fill="none" stroke="#E8E8E8" stroke-width="3"/><polyline points="24,32 36,40 24,48" fill="none" stroke="#E8E8E8" stroke-width="3"/><line x1="42" y1="48" x2="56" y2="48" stroke="#E8E8E8" stroke-width="3"/></svg>`;
      }
      if (kind === "globe") {
        return `<svg viewBox="0 0 80 80" width="60" height="60"><circle cx="40" cy="40" r="28" fill="none" stroke="#E8E8E8" stroke-width="2.8"/><ellipse cx="40" cy="40" rx="13" ry="28" fill="none" stroke="#E8E8E8" stroke-width="2.2"/><line x1="12" y1="40" x2="68" y2="40" stroke="#E8E8E8" stroke-width="2.2"/></svg>`;
      }
      return `<svg viewBox="0 0 80 80" width="60" height="60"><circle cx="40" cy="28" r="14" fill="none" stroke="#E8E8E8" stroke-width="2.8"/><path d="M16 66 C18 48, 62 48, 64 66" fill="none" stroke="#E8E8E8" stroke-width="2.8"/></svg>`;
    };

    const itemsHtml = nodes.map((n, idx) => {
      const segLen = dur / nodes.length;
      const nodeStart = idx * segLen * 0.85;
      const localU = clamp((t - nodeStart) / (segLen * 0.55), 0, 1);
      const lineU = idx > 0 ? clamp((t - (nodeStart - segLen * 0.45)) / (segLen * 0.45), 0, 1) : 0;
      const isFocused = idx === activeHop;
      const pulsePos = idx > 0 && lineU > 0.15 ? (((t * 1.4) % 1) * 110) : -10;
      const borderCls = n.red ? "fern-card-red" : (n.blue || isFocused) ? "fern-card-blue" : "";
      const glow = isFocused ? (n.red ? "box-shadow:0 0 34px rgba(208,33,2,0.55);" : "box-shadow:0 0 28px rgba(62,93,230,0.55);") : "";

      let lbl = n.label;
      if (n.countTo) {
        const val = Math.round(n.countTo * smooth(clamp((t - nodeStart) / (segLen * 1.2), 0, 1)));
        lbl = `${fmtNum(val)} ${n.unit || ""}`.trim();
      }
      return `
        ${idx > 0 ? `
          <div style="position:relative;width:118px;height:14px;display:flex;align-items:center;">
            <div style="width:100%;height:2px;background:#7F7A7B;transform-origin:left;transform:scaleX(${smooth(lineU).toFixed(3)});"></div>
            <div style="position:absolute;left:${pulsePos.toFixed(1)}px;width:10px;height:10px;border-radius:50%;background:${idx === nodes.length - 1 ? "#EF411A" : "#3E5DE6"};opacity:${lineU > 0.2 ? 1 : 0};box-shadow:0 0 12px ${idx === nodes.length - 1 ? "#EF411A" : "#3E5DE6"};"></div>
          </div>` : ""}
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px;opacity:${localU > 0.02 ? (0.35 + 0.65 * smooth(localU)).toFixed(2) : 0};transform:scale(${(isFocused ? 1.07 : 0.96).toFixed(3)})">
          <div class="fern-card ${borderCls}" style="padding:18px 22px;display:flex;align-items:center;justify-content:center;${glow}">
            ${iconSvg(n.icon)}
          </div>
          <div class="${n.red ? "fern-card fern-card-red" : n.blue ? "fern-card fern-card-blue" : ""}" style="padding:7px 14px;font-size:1.15rem;color:#E8E8E8;white-space:nowrap;">
            ${esc(lbl)}
          </div>
        </div>
      `;
    }).join("");

    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.72);"></div>
      <div class="fern-center">
        <div style="display:flex;align-items:center;gap:12px;transform:translateX(${camX.toFixed(1)}px) scale(${camScale.toFixed(4)})">
          ${itemsHtml}
        </div>
      </div>
    `;
  },

  redUrlBox(spec, t, dur) {
    const rev = step(t / 0.30, 5);
    const curP = smooth(clamp((t - 0.35) / 0.65, 0, 1));
    const cx = 240 * (1 - curP) + 12;
    const cy = 200 * (1 - curP) + 14;
    const clickScale = (t > dur - 0.45 && t < dur - 0.30) ? 0.82 : 1.0;
    const boxScale = 0.98 + smooth(clamp(t / dur, 0, 1)) * 0.06;
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.72);"></div>
      <div class="fern-center">
        <div style="position:relative;transform:scale(${boxScale.toFixed(4)})">
          <div style="font-size:0.9rem;color:#EF411A;letter-spacing:0.14em;margin-bottom:12px;">DESTINATION HOST RESOLVED</div>
          <div class="fern-red-box" style="clip-path:inset(0 ${((1 - rev) * 45).toFixed(1)}% 0 ${((1 - rev) * 45).toFixed(1)}%)">
            ${esc(spec.url || "relay-409.local")}
          </div>
          ${spec.showCursor !== false ? `
          <div style="position:absolute;left:52%;top:76%;opacity:${curP > 0.05 ? 1 : 0};transform:translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) scale(${clickScale})">
            <svg viewBox="0 0 40 48" width="42" height="50">
              <polygon points="4,2 4,38 14,29 22,45 28,42 20,26 33,26" fill="#FFFFFF" stroke="#0B0A0B" stroke-width="2.5" stroke-linejoin="round"/>
            </svg>
          </div>` : ""}
        </div>
      </div>
    `;
  },

  // Clean Browser Reconstruction (zero scanlines, zero right-edge clipping, continuous motion)
  browserReconstruction(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur), 0, 1));
    const scale = 1.07 - p * 0.07;
    const rows = (spec.rows || [
      ["02:14:08 UTC", "10.84.19.22 -> relay-409.local", "UNENCRYPTED", true],
      ["02:14:11 UTC", "10.84.19.47 -> relay-409.local", "CAPTURED", true],
      ["02:14:19 UTC", "10.84.20.03 -> relay-409.local", "FORWARDED", false],
    ]).map((r, idx) => {
      const rowOp = smooth(clamp((t - idx * 0.45) / 0.35, 0, 1));
      return `
      <div style="display:grid;grid-template-columns:220px 1fr 200px;align-items:center;gap:18px;padding:18px 8px;border-top:1px solid #262930;font-size:1.25rem;color:#C4C8D0;opacity:${rowOp.toFixed(2)}">
        <span>${esc(r[0])}</span><span>${esc(r[1])}</span>
        <span style="text-align:right;color:${r[3] ? "#EF411A" : "#BFBDBD"};font-weight:600">${esc(r[2])}</span>
      </div>`;
    }).join("");

    return `
      <div style="position:absolute;inset:0;background:#0B0A0B;overflow:hidden;transform-origin:50% 42%;transform:scale(${scale.toFixed(4)})">
        <div style="height:78px;background:#D6D8DC;display:flex;align-items:flex-end;padding:0 28px;gap:16px;">
          <div style="width:430px;height:62px;background:#F4F5F6;border-radius:14px 14px 0 0;display:flex;align-items:center;justify-content:space-between;padding:0 22px;font-family:var(--sans);font-size:1.35rem;font-weight:500;color:#202124;">
            <span>${esc(spec.tabTitle || "Relay Monitor")}</span><span style="color:#5F6368">×</span>
          </div>
          <div style="font-family:var(--sans);font-size:2rem;color:#5F6368;padding-bottom:10px;">+</div>
        </div>
        <div style="height:88px;background:#F4F5F6;display:flex;align-items:center;padding:0 24px;gap:20px;border-bottom:2px solid #DCDFE4;">
          <div style="width:46px;height:46px;border-radius:50%;border:2px solid #7F8287;display:flex;align-items:center;justify-content:center;font-family:var(--sans);font-size:1.45rem;color:#202124;">←</div>
          <div style="flex:1;height:54px;background:#FFFFFF;border-radius:27px;border:1.5px solid #E0E2E6;display:flex;align-items:center;padding:0 22px;gap:14px;font-family:var(--sans);font-size:1.4rem;color:#202124;">
            <span style="width:26px;height:26px;border-radius:50%;border:2px solid #5F6368;display:flex;align-items:center;justify-content:center;font-size:0.95rem;color:#5F6368;">i</span>
            <span>${esc(spec.url || "relay-409.local")}</span>
          </div>
        </div>
        <div style="height:92px;background:#080809;display:flex;align-items:center;padding:0 54px;gap:56px;border-bottom:2px solid #1F1F22;font-family:var(--sans);">
          <span style="font-size:1.85rem;color:#E8E8E8;font-weight:600;">${esc(spec.brand || "Relay Monitor")}</span>
          <span style="font-size:1.2rem;color:#8E9297;letter-spacing:0.06em;">PACKETS</span>
          <span style="font-size:1.2rem;color:#8E9297;letter-spacing:0.06em;">NODES</span>
          <span style="font-size:1.2rem;color:#8E9297;letter-spacing:0.06em;">LOGS</span>
          <span style="margin-left:auto;font-size:0.95rem;color:#EF411A;font-family:var(--mono);">SIMULATED INTERFACE</span>
        </div>
        <div style="padding:40px 54px 140px;background:#101114;height:calc(100% - 258px);">
          <div style="background:#181A1F;border:1.5px solid #2B2E35;padding:28px 36px;max-width:1460px;margin:0 auto;">
            <div style="font-family:var(--sans);font-size:1.6rem;font-weight:600;color:#E8E8E8;margin-bottom:14px;">${esc(spec.panelTitle || "Active Capture · Node 409")}</div>
            ${rows}
          </div>
        </div>
      </div>
    `;
  },

  glitchReveal(spec, t) {
    const style = glitchRevealStyle(1, 0.4, t);
    return `
      <div class="fern-center">
        <div class="fern-card fern-card-red" style="${style};padding:1.6rem 3rem;font-size:2.4rem;">
          ${esc(spec.text || "SIGNAL DETECTED")}
        </div>
      </div>
    `;
  },

  evidenceLabel(spec, t) {
    return `<div class="fern-evidence-label" style="${glitchRevealStyle(1, 0.42, t)}">${esc(spec.text || "")}</div>`;
  },

  cornerSourceRef(spec) {
    return `<div class="fern-corner-ref">${esc(spec.text || "SIMULATED RECONSTRUCTION")}</div>`;
  },

  geoInvestigation(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur * 0.85), 0, 1));
    const dashOff = (1 - p) * 540;
    return `
      <div class="fern-card fern-card-blue" style="position:absolute;right:4.5%;top:8%;width:460px;background:rgba(11,10,11,0.92);">
        <div style="font-size:0.9rem;color:#3E5DE6;letter-spacing:0.12em;margin-bottom:8px;">GEOGRAPHIC TRACE</div>
        <div style="font-size:1.35rem;font-weight:600;margin-bottom:14px;">${esc(spec.title || "MUNICIPAL RELAY CORRIDOR")}</div>
        <svg viewBox="0 0 380 150" width="100%" height="150" style="background:#07090d;border:1px solid #242936;margin-bottom:12px;">
          <path d="M20 120 L120 85 L220 98 L350 32" fill="none" stroke="#3E5DE6" stroke-width="2.5" stroke-dasharray="540" stroke-dashoffset="${dashOff.toFixed(1)}"/>
          <circle cx="20" cy="120" r="5" fill="#BFBDBD"/>
          <circle cx="120" cy="85" r="5" fill="#3E5DE6"/>
          <circle cx="350" cy="32" r="${(6 + Math.sin(t * 5) * 2).toFixed(1)}" fill="#D02102"/>
        </svg>
        <div style="display:flex;justify-content:space-between;font-size:0.95rem;color:#BFBDBD;">
          <span>${esc(spec.coords || "SECTOR B2 -> HARBOR NODE")}</span>
          <span style="color:#EF411A">${esc(spec.distance || "3 RELAY HOPS")}</span>
        </div>
      </div>
    `;
  },

  financialFlow(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur * 0.75), 0, 1));
    const amt = fmtNum((spec.amount || 482000) * p);
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.72);"></div>
      <div class="fern-center">
        <div class="fern-card" style="width:940px;">
          <div style="font-size:0.95rem;color:#7F7A7B;letter-spacing:0.1em;margin-bottom:14px;">FINANCIAL TRACE // LEDGER</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:20px;">
            <div class="fern-card fern-card-blue" style="flex:1;text-align:center;">
              <div style="font-size:0.85rem;color:#BFBDBD;">ORIGIN</div>
              <div style="font-size:1.3rem;margin-top:6px;">${esc(spec.from || "SHELL CORP A")}</div>
            </div>
            <div style="width:200px;text-align:center;">
              <div style="font-size:2.1rem;font-weight:700;color:#EF411A;">$${amt}</div>
              <div style="height:2px;background:#D02102;margin-top:8px;transform:scaleX(${p.toFixed(3)});transform-origin:left;"></div>
            </div>
            <div class="fern-card fern-card-red" style="flex:1;text-align:center;">
              <div style="font-size:0.85rem;color:#BFBDBD;">DESTINATION</div>
              <div style="font-size:1.3rem;margin-top:6px;">${esc(spec.to || "NODE-409 HOSTING")}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  digitalEvidence(spec, t) {
    const lines = spec.lines || [
      "02:14:01.084  ARP  WHO-HAS 10.84.19.1",
      "02:14:04.219  TLS  HANDSHAKE BYPASSED [PLAINTEXT]",
      "02:14:09.902  SSH  AUTH_ATTEMPT root@10.84.19.254",
      "02:14:11.004  OUT  EXFIL 14,280 PKTS -> RELAY-409.LOCAL",
    ];
    const visCount = Math.max(1, Math.min(lines.length, Math.floor(t / 0.45) + 1));
    return `
      <div class="fern-card fern-card-red" style="position:absolute;left:5.5%;top:10%;width:760px;background:rgba(11,10,11,0.92);">
        <div style="font-size:0.9rem;color:#EF411A;letter-spacing:0.12em;margin-bottom:12px;">DIGITAL EVIDENCE // PACKET DUMP</div>
        ${lines.slice(0, visCount).map((ln, i) => `
          <div style="padding:7px 10px;font-size:1.05rem;background:${i === visCount - 1 ? "rgba(208,33,2,0.22)" : "transparent"};color:${i === visCount - 1 ? "#E8E8E8" : "#BFBDBD"}">
            ${esc(ln)}
          </div>
        `).join("")}
      </div>
    `;
  },

  surveillanceRecon(spec, t) {
    const blink = Math.floor(t * 2) % 2 === 0;
    const ms = String(Math.floor((t % 1) * 25)).padStart(2, "0");
    const sec = String(Math.floor(t) % 60).padStart(2, "0");
    return `
      <div style="position:absolute;inset:32px;border:1.5px solid rgba(232,232,232,0.28);pointer-events:none;">
        <div style="position:absolute;left:22px;top:18px;display:flex;align-items:center;gap:10px;font-size:1.15rem;">
          <span style="width:12px;height:12px;border-radius:50%;background:${blink ? "#D02102" : "#4A0503"};display:inline-block;"></span>
          <span>${esc(spec.camId || "CAM-04 // SUBLEVEL B2")}</span>
        </div>
        <div style="position:absolute;right:22px;top:18px;font-size:1.15rem;color:#BFBDBD;">
          ${esc(spec.clockPrefix || "02:14:")}${sec}:${ms}
        </div>
      </div>
    `;
  },

  historicalTimeline(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur * 0.8), 0, 1));
    const items = spec.events || [
      { date: "2019", text: "Sublevel conduit sealed" },
      { date: "2022", text: "Ghost MAC seen on switch" },
      { date: "2025", text: "14,280 packets flagged" },
    ];
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.74);"></div>
      <div class="fern-center">
        <div style="width:1220px;">
          <div style="font-size:1rem;color:#7F7A7B;letter-spacing:0.12em;margin-bottom:28px;">CHRONOLOGY</div>
          <div style="position:relative;height:4px;background:#2a2d35;margin-bottom:34px;">
            <div style="height:100%;width:${(p * 100).toFixed(1)}%;background:#D02102;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:24px;">
            ${items.map((ev, i) => {
              const show = p >= i / items.length;
              return `
                <div class="fern-card ${i === items.length - 1 ? "fern-card-red" : ""}" style="flex:1;opacity:${show ? 1 : 0.18}">
                  <div style="font-size:1.7rem;color:#EF411A;font-weight:700;">${esc(ev.date)}</div>
                  <div style="font-size:1.1rem;color:#E8E8E8;margin-top:8px;">${esc(ev.text)}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  // 4-Phase Camera-Led Documentary Inspection (fixes 64.80-72.48s 7.68s static hold!)
  documentRedaction(spec, t, dur) {
    const u = clamp(t / Math.max(0.5, dur), 0, 1);
    // Smooth zoom from full document (0..0.22) -> paragraph push-in (0.22..0.85) -> hold/tag (0.85..1.0)
    const zoomPhase = smooth(clamp((u - 0.15) / 0.65, 0, 1));
    const scale = 0.96 + zoomPhase * 0.34;
    const panY = -zoomPhase * 42;
    const hiSweep = smooth(clamp((u - 0.42) / 0.32, 0, 1));
    const unredact = smooth(clamp((u - 0.70) / 0.18, 0, 1));
    const callout = smooth(clamp((u - 0.78) / 0.18, 0, 1));

    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.68);"></div>
      <div class="fern-center">
        <div style="display:flex;align-items:flex-start;gap:28px;transform:translateY(${panY.toFixed(1)}px) scale(${scale.toFixed(4)});transform-origin:center center;">
          <div style="width:940px;background:#dad4c4;color:#141416;padding:44px 52px;box-shadow:0 28px 80px rgba(0,0,0,0.88);border-top:6px solid #2b2e35;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #222;padding-bottom:14px;margin-bottom:22px;">
              <div>
                <div style="font-size:0.85rem;color:#555;letter-spacing:0.12em;">MUNICIPAL TRANSIT INFRASTRUCTURE · HANDOVER FILE</div>
                <div style="font-weight:700;font-size:1.45rem;margin-top:4px;">${esc(spec.docId || "2019 HANDOVER AUDIT · SECTION 4.2")}</div>
              </div>
              <span style="border:2.5px solid #D02102;color:#D02102;padding:5px 14px;font-weight:700;font-size:1rem;">DECLASSIFIED</span>
            </div>
            <p style="font-size:1.08rem;line-height:1.65;color:#444;margin:0 0 18px 0;">
              Section 4.1 confirms all decommissioned routing equipment in Sublevel Vault B2 was scheduled for physical removal prior to municipal acceptance.
            </p>
            <p style="font-size:1.25rem;line-height:1.78;margin:0 0 18px 0;background:rgba(0,0,0,0.035);padding:14px 16px;border-left:4px solid #D02102;">
              Post-retrofit inspection recorded that
              <span style="background:linear-gradient(90deg, rgba(208,33,2,0.28) ${(hiSweep * 100).toFixed(1)}%, transparent ${(hiSweep * 100).toFixed(1)}%);padding:2px 4px;font-weight:600;">the bypass port had been left open intentionally after the 2019 handover</span>,
              forwarding credentials directly to
              <span style="background:${unredact > 0.5 ? "#D02102" : "#0B0A0B"};color:${unredact > 0.5 ? "#FFFFFF" : "#0B0A0B"};padding:2px 8px;font-weight:700;">${esc(spec.revealText || "RELAY-409.LOCAL")}</span>.
            </p>
            <div style="display:flex;justify-content:space-between;font-size:0.92rem;color:#555;border-top:1px solid #b8b2a2;padding-top:12px;">
              <span>AUTHORIZING CONTRACTOR: #409-MH</span>
              <span>SIMULATED AUDIT RECONSTRUCTION</span>
            </div>
          </div>
          <div class="fern-card fern-card-red" style="width:280px;opacity:${callout.toFixed(2)};transform:translateX(${((1 - callout) * 24).toFixed(1)}px);padding:20px;">
            <div style="font-size:0.85rem;color:#EF411A;letter-spacing:0.12em;">FINDING</div>
            <div style="font-size:1.35rem;font-weight:700;margin-top:8px;">PORT 8443 OPEN</div>
            <div style="font-size:0.95rem;color:#BFBDBD;margin-top:8px;">No maintenance ticket filed after 2019 handover.</div>
          </div>
        </div>
      </div>
    `;
  },

  newspaperHeadline(spec, t) {
    const hi = smooth(clamp((t - 0.35) / 0.7, 0, 1));
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.72);"></div>
      <div class="fern-center">
        <div style="width:860px;background:#cfcac0;color:#111;padding:40px 48px;font-family:var(--sans);">
          <div style="font-size:0.95rem;letter-spacing:0.16em;border-bottom:3px solid #111;padding-bottom:8px;margin-bottom:20px;">
            ${esc(spec.paper || "METRO ARCHIVE · RECONSTRUCTED CLIPPING")}
          </div>
          <div style="font-size:2.7rem;font-weight:800;line-height:1.12;margin-bottom:18px;">
            ${esc(spec.headline || "City Transit Network Reports Unexplained Bandwidth Spike")}
          </div>
          <div style="display:inline-block;background:linear-gradient(90deg, rgba(208,33,2,0.35) ${(hi * 100).toFixed(1)}%, transparent ${(hi * 100).toFixed(1)}%);padding:4px 8px;font-size:1.25rem;font-weight:600;">
            ${esc(spec.highlight || "\"Officials insist all legacy nodes were decommissioned.\"")}
          </div>
        </div>
      </div>
    `;
  },

  satelliteMapMove(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur), 0, 1));
    const scale = 1.0 + p * 0.25;
    return `
      <div class="fern-card" style="position:absolute;left:5%;top:10%;width:440px;background:rgba(11,10,11,0.9);">
        <div style="font-size:0.85rem;color:#BFBDBD;letter-spacing:0.1em;margin-bottom:10px;">SATELLITE TELEMETRY</div>
        <div style="height:210px;overflow:hidden;position:relative;border:1px solid #2b303a;background:#0a0d12;">
          <svg viewBox="0 0 400 200" width="100%" height="100%" style="transform:scale(${scale.toFixed(3)})">
            <g stroke="#1b2434" stroke-width="1">
              <line x1="0" y1="50" x2="400" y2="50"/><line x1="0" y1="100" x2="400" y2="100"/><line x1="0" y1="150" x2="400" y2="150"/>
              <line x1="100" y1="0" x2="100" y2="200"/><line x1="200" y1="0" x2="200" y2="200"/><line x1="300" y1="0" x2="300" y2="200"/>
            </g>
            <polyline points="55,155 155,105 255,118 330,52" fill="none" stroke="#3E5DE6" stroke-width="2.5"/>
            <circle cx="330" cy="52" r="14" fill="none" stroke="#D02102" stroke-width="2"/>
            <circle cx="330" cy="52" r="4" fill="#EF411A"/>
          </svg>
        </div>
        <div style="margin-top:10px;font-size:0.95rem;color:#E8E8E8;">${esc(spec.caption || "SECTOR B2 // UNREGISTERED UPLINK")}</div>
      </div>
    `;
  },

  buildingCutaway(spec, t, dur) {
    const u = clamp(t / Math.max(0.5, dur), 0, 1);
    const pulse = 0.55 + 0.45 * Math.sin(t * 4.5);
    const slide = smooth(clamp(u / 0.25, 0, 1));
    return `
      <div class="fern-card" style="position:absolute;right:4.5%;bottom:16%;width:445px;background:rgba(11,10,11,0.90);opacity:${slide.toFixed(2)};">
        <div style="display:flex;justify-content:space-between;font-size:0.85rem;color:#BFBDBD;letter-spacing:0.1em;margin-bottom:10px;">
          <span>ARCHITECTURAL SECTION</span>
          <span style="color:#3E5DE6;">RECORD: 0 ACTIVE</span>
        </div>
        <svg viewBox="0 0 360 190" width="100%" height="190">
          <rect x="30" y="20" width="300" height="45" fill="none" stroke="#5a606c" stroke-width="1.5"/>
          <rect x="30" y="65" width="300" height="45" fill="none" stroke="#5a606c" stroke-width="1.5"/>
          <rect x="30" y="110" width="300" height="55" fill="none" stroke="#BFBDBD" stroke-width="2"/>
          <rect x="210" y="114" width="110" height="47" fill="rgba(208,33,2,${(0.28 * pulse).toFixed(2)})" stroke="#D02102" stroke-width="2.5"/>
          <text x="265" y="142" text-anchor="middle" fill="#EF411A" font-size="13" font-weight="bold" font-family="monospace">4.20 kW</text>
          <text x="42" y="48" fill="#A09E9D" font-size="13" font-family="monospace">FLOOR 01 · LOBBY</text>
          <text x="42" y="93" fill="#A09E9D" font-size="13" font-family="monospace">GROUND · CONCOURSE</text>
          <text x="42" y="142" fill="#E8E8E8" font-size="13" font-family="monospace">SUB-B2 · SEALED 7 YRS</text>
        </svg>
      </div>
    `;
  },

  securityDiagram(spec, t) {
    const stepOn = Math.floor(t * 2) % 3;
    return `
      <div class="fern-card fern-card-blue" style="position:absolute;left:5%;bottom:15%;width:480px;">
        <div style="font-size:0.85rem;color:#3E5DE6;letter-spacing:0.1em;margin-bottom:10px;">SECURITY TOPOLOGY</div>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.95rem;">
          <span style="padding:8px 12px;border:1px solid #3E5DE6;">FIREWALL</span>
          <span>──▶</span>
          <span style="padding:8px 12px;border:1px solid ${stepOn === 1 ? "#D02102" : "#555"};color:#EF411A;">BYPASS</span>
          <span>──▶</span>
          <span style="padding:8px 12px;border:1px solid #D02102;">NODE-409</span>
        </div>
      </div>
    `;
  },

  animatedStat(spec, t) {
    const p = smooth(clamp(t / 1.15, 0, 1));
    const val = fmtNum((spec.value || 14280) * p);
    return `
      <div class="fern-card fern-card-red" style="position:absolute;right:4.5%;top:9%;padding:1.5rem 2.2rem;min-width:340px;text-align:right;">
        <div style="font-size:3.8rem;font-weight:700;color:#EF411A;line-height:1;">${esc(spec.prefix || "")}${val}${esc(spec.suffix || "")}</div>
        <div style="font-size:1.05rem;color:#E8E8E8;letter-spacing:0.08em;margin-top:8px;">${esc(spec.label || "PACKETS CAPTURED / HR")}</div>
      </div>
    `;
  },

  // Sequential Evidence Comparison over contextual background
  evidenceComparison(spec, t, dur) {
    const p1 = smooth(clamp(t / 0.35, 0, 1));
    const hi = smooth(clamp((t - 0.55) / 0.65, 0, 1));
    const p2 = smooth(clamp((t - Math.min(1.5, dur * 0.36)) / 0.40, 0, 1));
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.68);"></div>
      <div class="fern-center">
        <div style="display:flex;gap:34px;width:1320px;align-items:stretch;">
          <div class="fern-card fern-card-blue" style="flex:1;opacity:${p1.toFixed(2)};padding:2.2rem 2.6rem;">
            <div style="font-size:0.95rem;color:#3E5DE6;letter-spacing:0.12em;margin-bottom:14px;">ORIGINAL RECORD // LEDGER B2</div>
            <div style="font-size:1.85rem;color:#E8E8E8;line-height:1.45;">
              Maintenance Status:
              <span style="display:inline-block;margin-top:8px;padding:4px 12px;background:linear-gradient(90deg, rgba(62,93,230,0.45) ${(hi * 100).toFixed(1)}%, transparent ${(hi * 100).toFixed(1)}%);border-bottom:2px solid #3E5DE6;">
                ${esc(spec.left || "ZERO ACTIVE SERVERS")}
              </span>
            </div>
          </div>
          <div class="fern-card fern-card-red" style="flex:1;opacity:${p2.toFixed(2)};transform:translateY(${((1 - p2) * 18).toFixed(1)}px);padding:2.2rem 2.6rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="font-size:0.95rem;color:#EF411A;letter-spacing:0.12em;">METER & PACKET EVIDENCE</span>
              <span style="font-size:0.85rem;background:#D02102;color:#FFF;padding:3px 9px;font-weight:700;">CONTRADICTION</span>
            </div>
            <div style="font-size:1.85rem;color:#E8E8E8;line-height:1.45;">
              ${esc(spec.right || "4.20 kW continuous draw · 14,280 packets/hr")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // Ending Evidence Component: Empty Drive Bay + Disconnected Fiber + Revoked Badge
  emptyDriveBay(spec, t, dur) {
    const u = clamp(t / Math.max(0.5, dur), 0, 1);
    const p = smooth(clamp(u / 0.25, 0, 1));
    const wipedIdx = Math.min(8, Math.floor(u * 10));
    return `
      <div class="fern-card fern-card-red" style="position:absolute;left:4.5%;top:10%;width:550px;opacity:${p.toFixed(2)};">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <span style="font-size:0.9rem;color:#EF411A;letter-spacing:0.12em;">RACK 14 · STORAGE AUDIT</span>
          <span style="font-size:0.8rem;border:1px solid #D02102;color:#EF411A;padding:2px 8px;">WIPED / 0x00 ZEROED</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">
          ${[1,2,3,4,5,6,7,8].map((n) => `
            <div style="border:1px solid ${n <= wipedIdx ? "#D02102" : "#2e323b"};background:#07080a;padding:10px 8px;text-align:center;">
              <div style="font-size:0.75rem;color:#7F7A7B;">BAY 0${n}</div>
              <div style="font-size:0.85rem;color:${n <= wipedIdx ? "#EF411A" : "#7F7A7B"};margin-top:4px;">${n <= wipedIdx ? "EMPTY" : "SCANNING"}</div>
            </div>
          `).join("")}
        </div>
        <div style="border-top:1px solid #2a2d35;padding-top:10px;display:flex;justify-content:space-between;font-size:0.95rem;color:#BFBDBD;">
          <span>${esc(spec.badge || "CONTRACTOR BADGE #409-MH")}</span>
          <span style="color:#EF411A;">REVOKED · MISSING</span>
        </div>
      </div>
    `;
  },

  archivalPhoto(spec, t, dur) {
    const p = smooth(clamp(t / Math.max(0.5, dur), 0, 1));
    const scale = 1.0 + p * 0.08;
    return `
      <div style="position:absolute;inset:0;background:rgba(11,10,11,0.78);"></div>
      <div class="fern-center">
        <div class="fern-card fern-card-blue" style="width:980px;padding:18px;">
          <div style="overflow:hidden;height:520px;background:#07080a;">
            <img src="${esc(spec.localUrl || "")}" style="width:100%;height:100%;object-fit:cover;transform:scale(${scale.toFixed(4)})" />
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:12px;font-family:var(--sans);font-size:0.95rem;color:#BFBDBD;">
            <span>${esc(spec.caption || "")}</span>
            <span style="color:#3E5DE6;">${esc(spec.attribution || "ARCHIVAL RECORD")}</span>
          </div>
        </div>
      </div>
    `;
  },
};

export function renderOverlaysForShot(container, shot, localTime, duration) {
  const parts = [];
  const list = shot.overlays || [];
  for (const ov of list) {
    const ovStart = ov.start ?? 0;
    const ovDur = ov.duration ?? duration;
    if (localTime < ovStart || localTime > ovStart + ovDur) continue;
    const fn = OVERLAY_COMPONENTS[ov.type];
    if (fn) parts.push(fn(ov, localTime - ovStart, ovDur));
  }
  if (shot.sourceRef) {
    parts.push(OVERLAY_COMPONENTS.cornerSourceRef({ text: shot.sourceRef }));
  }
  if (shot.subtitle) {
    const lines = segmentSubtitleLines(shot.subtitle, 46);
    if (lines.length) {
      parts.push(`<div class="fern-subtitle-wrap"><div class="fern-subtitle">${lines.map(esc).join("<br/>")}</div></div>`);
    }
  }
  container.innerHTML = parts.join("\n");
}
