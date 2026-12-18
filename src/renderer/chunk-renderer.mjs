import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { SKILL_ROOT, loadJsonConfig, findBrowserExecutable } from "../engine/runtime-config.mjs";

const HW_PROFILE = loadJsonConfig("config/hardware-profile.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
};

function startServer(projectDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let fsPath;
      if (urlPath.startsWith("/project/")) {
        fsPath = path.join(projectDir, urlPath.slice("/project/".length));
      } else {
        fsPath = path.join(SKILL_ROOT, urlPath.replace(/^\/+/, ""));
      }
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
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchBrowser() {
  return chromium.launch({
    headless: true,
    executablePath: findBrowserExecutable(),
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--font-render-hinting=none",
      "--hide-scrollbars",
      "--mute-audio",
    ],
  });
}

function encodeChunkFrames(page, chunk, opts, outChunkMp4) {
  return new Promise(async (resolve, reject) => {
    const { fps, crf, preset } = opts;
    const dur = Math.max(0.1, chunk.end - chunk.start);
    const frameCount = Math.max(1, Math.round(dur * fps));

    const ff = spawn("ffmpeg", [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-framerate", String(fps),
      "-i", "-",
      "-c:v", "libx264",
      "-preset", preset,
      "-crf", String(crf),
      "-pix_fmt", "yuv420p",
      "-r", String(fps),
      outChunkMp4,
    ], { stdio: ["pipe", "ignore", "pipe"] });

    let errTail = "";
    ff.stderr.on("data", (d) => { errTail = (errTail + d.toString()).slice(-1000); });
    ff.on("error", reject);

    const ffDone = new Promise((res2, rej2) => {
      ff.on("close", (code) => (code === 0 ? res2() : rej2(new Error(`ffmpeg exited ${code}: ${errTail}`))));
    });

    try {
      for (let i = 0; i < frameCount; i++) {
        const t = Math.min(chunk.end - 0.001, chunk.start + i / fps);
        await page.evaluate((sec) => window.seekTo(sec), t);
        const buf = await page.screenshot({ type: "jpeg", quality: 92 });
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once("drain", r));
        }
      }
      ff.stdin.end();
      await ffDone;
      resolve(frameCount);
    } catch (err) {
      ff.kill("SIGKILL");
      reject(err);
    }
  });
}

export async function renderDocumentChunks({
  projectDir,
  plan,
  masteredAudioPath,
  outMp4Path,
  quality = "production",
  resume = false,
}) {
  const cfg = HW_PROFILE.rendering[quality] || HW_PROFILE.rendering.production;
  const chunksDir = path.join(projectDir, "chunks");
  fs.mkdirSync(chunksDir, { recursive: true });
  const ckptPath = path.join(chunksDir, "checkpoint.json");

  let ckpt = { quality, completed: {} };
  if (resume && fs.existsSync(ckptPath)) {
    try { ckpt = JSON.parse(fs.readFileSync(ckptPath, "utf8")); } catch { /* reset */ }
    if (ckpt.quality !== quality) ckpt = { quality, completed: {} };
  }

  const srv = await startServer(projectDir);
  let browser = await launchBrowser();
  const chunkFiles = [];

  try {
    for (let i = 0; i < plan.chunks.length; i++) {
      const chunk = plan.chunks[i];
      const outChunk = path.join(chunksDir, `chunk_${String(i).padStart(3, "0")}.mp4`);
      chunkFiles.push(outChunk);

      if (resume && ckpt.completed[i] && fs.existsSync(outChunk)) {
        console.log(`⏭️  Chunk ${i + 1}/${plan.chunks.length} cached (resumed)`);
        continue;
      }

      if (i > 0 && i % (cfg.recycleBrowserEveryChunks || 1) === 0) {
        await browser.close();
        browser = await launchBrowser();
      }

      const context = await browser.newContext({
        viewport: { width: cfg.width, height: cfg.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const url = `${srv.baseUrl}/src/engine/scene-player.html?plan=/project/production-plan.json&chunk=${i}&quality=${quality}&w=${cfg.width}&h=${cfg.height}`;
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForFunction(() => window.READY === true && typeof window.seekTo === "function", null, { timeout: 30000 });

      const frames = await encodeChunkFrames(page, chunk, cfg, outChunk);
      await page.close();
      await context.close();

      ckpt.completed[i] = { frames, start: chunk.start, end: chunk.end };
      fs.writeFileSync(ckptPath, JSON.stringify(ckpt, null, 2));
      console.log(`✅ Chunk ${i + 1}/${plan.chunks.length} rendered (${frames} frames, ${chunk.start.toFixed(1)}s–${chunk.end.toFixed(1)}s)`);
    }
  } finally {
    await browser.close().catch(() => {});
    srv.server.close();
  }

  const concatList = path.join(chunksDir, "concat.txt");
  fs.writeFileSync(concatList, chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"));

  const silentConcat = path.join(chunksDir, "silent_assembled.mp4");
  execFileSync("ffmpeg", [
    "-y", "-f", "concat", "-safe", "0", "-i", concatList,
    "-c", "copy", silentConcat,
  ], { stdio: "pipe" });

  fs.mkdirSync(path.dirname(path.resolve(outMp4Path)), { recursive: true });
  execFileSync("ffmpeg", [
    "-y",
    "-i", silentConcat,
    "-i", masteredAudioPath,
    "-c:v", "copy",
    "-c:a", "aac", "-b:a", HW_PROFILE.audio.aacBitrate, "-ar", String(HW_PROFILE.audio.sampleRate),
    "-shortest",
    "-movflags", "+faststart",
    outMp4Path,
  ], { stdio: "pipe" });

  return outMp4Path;
}
