import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright-core";
import { SKILL_ROOT, findBrowserExecutable } from "../engine/runtime-config.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function startStaticServer(projectDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (urlPath === "/dom-qa.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<!doctype html><html><head><meta charset="utf-8"/><link rel="stylesheet" href="/src/graphics/overlay-styles.css"/></head>
        <body style="width:1920px;height:1080px;overflow:hidden;position:relative;background:#0B0A0B;">
          <div id="overlay-layer"></div>
          <script type="module">
            import { renderOverlaysForShot } from "/src/graphics/overlay-components.js";
            window.evalShot = (shot, localT, dur) => {
              const c = document.getElementById("overlay-layer");
              renderOverlaysForShot(c, shot, localT, dur);
              const subEl = c.querySelector(".fern-subtitle");
              const subRect = subEl ? subEl.getBoundingClientRect() : null;
              let subLines = 0;
              if (subEl && subRect) {
                const cs = getComputedStyle(subEl);
                const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
                const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.38) || 33;
                subLines = Math.max(1, Math.round((subRect.height - padY) / lh));
              }
              const cards = Array.from(c.querySelectorAll(".fern-card, .fern-evidence-label, .fern-pill, .fern-red-box, .fern-corner-ref"));
              const collisions = [];
              const clipped = [];
              for (const el of cards) {
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                if (r.left < -2 || r.top < -2 || r.right > 1922 || r.bottom > 1082 || el.scrollWidth > el.clientWidth + 6) {
                  clipped.push({ cls: el.className, left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), scrollW: el.scrollWidth, clientW: el.clientWidth });
                }
                if (subRect && subRect.width > 0 && subRect.height > 0) {
                  const ox = Math.max(0, Math.min(r.right, subRect.right) - Math.max(r.left, subRect.left));
                  const oy = Math.max(0, Math.min(r.bottom, subRect.bottom) - Math.max(r.top, subRect.top));
                  // Ignore corner ref on left edge if it sits completely left of centered subtitle
                  if (ox * oy > 36) {
                    collisions.push({ cls: el.className, overlapPx: Math.round(ox * oy) });
                  }
                }
              }
              return { collisions, clipped, subLines };
            };
            window.DOM_QA_READY = true;
          </script>
        </body></html>`);
        return;
      }
      const fsPath = urlPath.startsWith("/project/")
        ? path.join(projectDir, urlPath.slice("/project/".length))
        : path.join(SKILL_ROOT, urlPath.replace(/^\/+/, ""));
      try {
        const real = fs.realpathSync(fsPath);
        if (fs.statSync(real).isFile()) {
          res.writeHead(200, { "Content-Type": MIME[path.extname(real).toLowerCase()] || "application/octet-stream" });
          fs.createReadStream(real).pipe(res);
          return;
        }
      } catch { /* fall through */ }
      res.writeHead(404);
      res.end("Not found");
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

/**
 * Verifies subtitle non-collision, max-2-line constraint, and zero UI element clipping across all shots at 1920x1080.
 */
export async function runDomLayoutQa({ projectDir, plan, outDir }) {
  fs.mkdirSync(outDir, { recursive: true });
  const srv = await startStaticServer(projectDir);
  const browser = await chromium.launch({
    headless: true,
    executablePath: findBrowserExecutable(),
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  const subtitleCollisions = [];
  const textClippings = [];
  const overTwoLineSubtitles = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${srv.port}/dom-qa.html`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForFunction(() => window.DOM_QA_READY === true, null, { timeout: 15000 });

    for (const shot of plan.shots || []) {
      const dur = Math.max(0.1, shot.end - shot.start);
      const res = await page.evaluate(({ s, l, d }) => window.evalShot(s, l, d), {
        s: shot, l: dur * 0.5, d: dur,
      });
      if (res.collisions.length) {
        subtitleCollisions.push({ shotId: shot.id, details: res.collisions });
      }
      if (res.clipped.length) {
        textClippings.push({ shotId: shot.id, details: res.clipped });
      }
      if (res.subLines > 2) {
        overTwoLineSubtitles.push({ shotId: shot.id, lines: res.subLines });
      }
    }
    await context.close();
  } finally {
    await browser.close();
    srv.server.close();
  }

  const report = {
    checkedShots: (plan.shots || []).length,
    subtitleCollisionCount: subtitleCollisions.length,
    textClippingCount: textClippings.length,
    overTwoLineSubtitleCount: overTwoLineSubtitles.length,
    subtitleCollisions,
    textClippings,
    overTwoLineSubtitles,
    domQaPassed: subtitleCollisions.length === 0 && textClippings.length === 0 && overTwoLineSubtitles.length === 0,
  };
  fs.writeFileSync(path.join(outDir, "dom-layout-report.json"), JSON.stringify(report, null, 2));
  return report;
}
