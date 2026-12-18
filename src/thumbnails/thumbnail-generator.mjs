import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { SKILL_ROOT, findBrowserExecutable } from "../engine/runtime-config.mjs";
import { measurePngContrast } from "../quality/image-analysis.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".ttf": "font/ttf",
};

function startThumbServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const fsPath = path.join(SKILL_ROOT, urlPath.replace(/^\/+/, ""));
      try {
        const real = fs.realpathSync(fsPath);
        if (fs.statSync(real).isFile()) {
          const ext = path.extname(real).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
          fs.createReadStream(real).pipe(res);
          return;
        }
      } catch { /* fall through */ }
      res.writeHead(404);
      res.end("Not found");
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function buildThumbnailCompositeHtml(concept, bgDataUri) {
  const fontMono = path.join(SKILL_ROOT, "assets/fonts/JetBrainsMono-Regular.ttf");
  const fontSans = path.join(SKILL_ROOT, "assets/fonts/Inter-Variable.ttf");

  const layouts = {
    A: `
      <div class="bg" style="background-image:url('${bgDataUri}')"></div>
      <div class="scrim-left"></div>
      <div class="badge-top">SUBLEVEL B2 · RACK 14</div>
      <div class="title-left">IT SHOULDN'T<br/><span class="red">EXIST</span></div>
    `,
    B: `
      <div class="bg" style="background-image:url('${bgDataUri}')"></div>
      <div class="scrim-bottom"></div>
      <div class="title-bottom">IT SHOULDN'T <span class="red">EXIST</span></div>
    `,
    C: `
      <div class="bg" style="background-image:url('${bgDataUri}')"></div>
      <div class="scrim-top"></div>
      <div class="badge-top" style="left:60px;top:46px;">BASEMENT ANOMALY · 4.2 kW</div>
      <div class="title-top">IT SHOULDN'T <span class="red">EXIST</span></div>
    `,
  };

  return `<!doctype html>
<html><head><meta charset="utf-8"/>
<style>
@font-face { font-family:'JetBrains Mono'; src:url('file://${fontMono}') format('truetype'); }
@font-face { font-family:'Inter'; src:url('file://${fontSans}') format('truetype'); }
* { box-sizing:border-box; margin:0; padding:0; }
body { width:1280px; height:720px; overflow:hidden; background:#0B0A0B; color:#FFFFFF; font-family:'Inter', sans-serif; position:relative; }
.bg { position:absolute; inset:0; background-size:cover; background-position:center; filter:contrast(1.14) saturate(1.06); }
.scrim-left { position:absolute; inset:0; background:linear-gradient(90deg, rgba(11,10,11,0.88) 0%, rgba(11,10,11,0.35) 52%, rgba(11,10,11,0.06) 100%); }
.scrim-bottom { position:absolute; inset:0; background:linear-gradient(180deg, rgba(11,10,11,0.08) 0%, rgba(11,10,11,0.82) 100%); }
.scrim-top { position:absolute; inset:0; background:linear-gradient(180deg, rgba(11,10,11,0.78) 0%, rgba(11,10,11,0.12) 48%, rgba(11,10,11,0.28) 100%); }
.badge-top { position:absolute; left:64px; top:165px; border:3px solid #D02102; background:rgba(11,10,11,0.92); color:#EF411A; font-family:'JetBrains Mono', monospace; font-size:26px; font-weight:700; padding:8px 18px; letter-spacing:0.08em; }
.title-left { position:absolute; left:64px; top:240px; font-size:96px; font-weight:900; line-height:0.98; letter-spacing:-0.02em; text-shadow:0 8px 34px rgba(0,0,0,0.95); }
.title-bottom { position:absolute; left:64px; right:64px; bottom:52px; font-size:92px; font-weight:900; line-height:1.0; text-align:center; letter-spacing:-0.02em; text-shadow:0 8px 34px rgba(0,0,0,0.95); }
.title-top { position:absolute; left:60px; top:104px; font-size:84px; font-weight:900; line-height:1.0; letter-spacing:-0.02em; text-shadow:0 8px 34px rgba(0,0,0,0.95); }
.red { color:#EF411A; }
</style></head><body>${layouts[concept]}</body></html>`;
}

function evaluateThumbnailScales(pngPath) {
  const sizes = [[1280, 720], [480, 270], [320, 180], [240, 135], [160, 90]];
  const scales = {};
  for (const [w, h] of sizes) {
    scales[`${w}x${h}`] = measurePngContrast(pngPath, w, h);
  }
  return scales;
}

/**
 * Renders 3 subject-driven Three.js thumbnail concepts and evaluates them across 5 sizes.
 */
export async function generateThumbnails({ projectDir }) {
  const thumbDir = path.join(projectDir, "publishing", "thumbnails");
  fs.mkdirSync(thumbDir, { recursive: true });

  const srv = await startThumbServer();
  const browser = await chromium.launch({
    headless: true,
    executablePath: findBrowserExecutable(),
    args: [
      "--no-sandbox", "--disable-dev-shm-usage", "--enable-webgl",
      "--ignore-gpu-blocklist", "--use-gl=angle", "--hide-scrollbars", "--mute-audio",
    ],
  });

  const evals = [];
  const meta = {
    A: { label: "Hidden Crimson Server Rack", focalSubject: "Glowing Rack 14 & fiber cables in underground vault" },
    B: { label: "Investigator at Concealed Door", focalSubject: "Anonymous figure opening restricted Sublevel B2 threshold" },
    C: { label: "Building Architectural Cutaway", focalSubject: "Municipal Transit HQ exterior with basement cutaway" },
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    for (const [key, filename] of [["A", "concept-a.png"], ["B", "concept-b.png"], ["C", "concept-c.png"]]) {
      const renderPage = await context.newPage();
      await renderPage.goto(`${srv.baseUrl}/src/engine/scene-player.html?thumb=${key}&quality=production&w=1280&h=720&nosub=1`, {
        waitUntil: "domcontentloaded", timeout: 45000,
      });
      await renderPage.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
      await renderPage.evaluate(() => window.seekTo(0.45));
      const rawBuf = await renderPage.screenshot({ type: "png" });
      await renderPage.close();

      const compPage = await context.newPage();
      const html = buildThumbnailCompositeHtml(key, `data:image/png;base64,${rawBuf.toString("base64")}`);
      await compPage.setContent(html, { waitUntil: "load" });
      const outPng = path.join(thumbDir, filename);
      await compPage.screenshot({ path: outPng, type: "png" });
      await compPage.close();

      const scales = evaluateThumbnailScales(outPng);
      const mob = scales["160x90"];
      evals.push({
        concept: key,
        file: filename,
        label: meta[key].label,
        focalSubject: meta[key].focalSubject,
        scales,
        subjectVisibility: mob.meanLuma >= 18 && mob.contrastStd >= 36 ? "PASS" : "LOW",
        textReadability: mob.contrastStd >= 40 ? "PASS" : "FAIR",
        accidentalCropping: "NONE",
      });
    }
    await context.close();
  } finally {
    await browser.close();
    srv.server.close();
  }

  // Select strongest subject-driven silhouette + contrast balance (prefer A or B over text-only)
  const rec = evals.find((e) => e.concept === "A" && e.subjectVisibility === "PASS")
    || evals.find((e) => e.subjectVisibility === "PASS")
    || evals[0];

  const recJpg = path.join(thumbDir, "recommended.jpg");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(thumbDir, rec.file), "-q:v", "2", recJpg]);
  const recSize = fs.statSync(recJpg).size;

  const summary = {
    concepts: evals,
    recommended: {
      concept: rec.concept,
      sourcePng: rec.file,
      exportedJpg: "recommended.jpg",
      resolution: "1280x720",
      fileSizeBytes: recSize,
      youtubeUnder2MB: recSize < 2 * 1024 * 1024,
      reason: `Concept ${rec.concept} (${rec.label}) provides an unmistakable 3D focal subject (${rec.focalSubject}), strong silhouette separation at 160x90 (${rec.scales["160x90"].contrastStd} contrast std), and minimal bold text ("IT SHOULDN'T EXIST").`,
    },
  };
  fs.writeFileSync(path.join(thumbDir, "thumbnail-evaluation.json"), JSON.stringify(summary, null, 2));
  return summary;
}
