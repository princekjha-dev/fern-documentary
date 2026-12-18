import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SKILL_ROOT = path.resolve(HERE, "..", "..");

export function loadJsonConfig(relPath) {
  return JSON.parse(fs.readFileSync(path.join(SKILL_ROOT, relPath), "utf8"));
}

/**
 * Portable Chromium / Chrome executable discovery (no hardcoded user home paths).
 */
export function findBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const candidates = [];
  const home = os.homedir();
  const pwRoot = path.join(home, ".cache", "ms-playwright");

  if (fs.existsSync(pwRoot)) {
    try {
      for (const entry of fs.readdirSync(pwRoot).sort().reverse()) {
        const chromeLinux = path.join(pwRoot, entry, "chrome-linux", "chrome");
        const headlessShell = path.join(pwRoot, entry, "chrome-linux", "headless_shell");
        if (fs.existsSync(chromeLinux)) candidates.push(chromeLinux);
        if (fs.existsSync(headlessShell)) candidates.push(headlessShell);
      }
    } catch { /* ignore */ }
  }

  if (os.platform() === "linux") {
    candidates.push(
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/snap/bin/chromium"
    );
  } else if (os.platform() === "darwin") {
    candidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium"
    );
  } else if (os.platform() === "win32") {
    const pf = process.env["PROGRAMFILES"] || "C:\\Program Files";
    const pf86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";
    candidates.push(
      path.join(pf, "Google\\Chrome\\Application\\chrome.exe"),
      path.join(pf86, "Google\\Chrome\\Application\\chrome.exe")
    );
  }

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}
