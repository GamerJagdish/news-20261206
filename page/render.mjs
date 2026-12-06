// Turns page/front.html into entry.png (1024 x 1024) with a headless Edge or
// Chromium driven over the DevTools protocol, then shows that PNG at 300 px
// and 512 px and saves those views in out/, so the page can be read at the
// sizes a judge may see it.
// Usage: node page/render.mjs   (set BROWSER=<path> to pick a browser)
//
// The browser runs with a fresh profile and its own debugging port: a plain
// `--screenshot` run can exit at once without writing anything when other
// Edge instances are open on the machine.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = join(root, "out");
mkdirSync(out, { recursive: true });

const candidates = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].filter(Boolean);
const browserPath = candidates.find((p) => existsSync(p));
if (!browserPath) throw new Error("no Edge or Chromium found; set BROWSER to one");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function debuggerUrl(port) {
  for (let i = 0; i < 75; i++) {
    try {
      const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      return v.webSocketDebuggerUrl;
    } catch {
      await wait(200);
    }
  }
  throw new Error(`the browser never opened debugging port ${port}`);
}

// A tiny DevTools client: send(method, params, session) -> Promise<result>.
function client(ws) {
  let next = 0;
  const waiting = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    const w = waiting.get(msg.id);
    if (!w) return;
    waiting.delete(msg.id);
    if (msg.error) w.reject(new Error(msg.error.message)); else w.resolve(msg.result);
  });
  return (method, params = {}, sessionId) => new Promise((ok, fail) => {
    waiting.set(++next, { resolve: ok, reject: fail });
    ws.send(JSON.stringify({ id: next, method, params, sessionId }));
  });
}

// One screenshot of a page at size x size CSS px, one device px each.
async function capture(page, png, size) {
  const profile = mkdtempSync(join(tmpdir(), "news1206-"));
  const port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(browserPath, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    "--force-device-scale-factor=1", "about:blank",
  ], { stdio: "ignore" });
  try {
    const ws = new WebSocket(await debuggerUrl(port));
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));
    const send = client(ws);
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send("Page.enable", {}, sessionId);
    await send("Page.navigate", { url: pathToFileURL(page).href }, sessionId);
    // Wait for the page's script to finish and its fonts to load.
    for (let i = 0; i < 50; i++) {
      const r = await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && document.fonts.status === 'loaded'", returnByValue: true }, sessionId);
      if (r.result.value) break;
      await wait(100);
    }
    await wait(300);
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: size, height: size, scale: 1 } }, sessionId);
    writeFileSync(png, Buffer.from(shot.data, "base64"));
    ws.close();
  } finally {
    proc.kill();
    await wait(300);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* a locked profile file is left for the OS to clear */ }
  }
}

const entry = join(root, "entry.png");
await capture(join(here, "front.html"), entry, 1024);
console.log(`entry.png: ${statSync(entry).size} bytes`);

for (const px of [300, 512]) {
  const view = join(out, `view-${px}.html`);
  writeFileSync(view, "<!doctype html><html><body style=\"margin:0;background:#fff\">" +
    `<img src="${pathToFileURL(entry).href}" width="${px}" height="${px}" style="display:block"></body></html>`);
  await capture(view, join(out, `preview-${px}.png`), px);
}
console.log("out/preview-300.png and out/preview-512.png written");
