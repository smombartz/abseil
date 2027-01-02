// Makes the Chrome Web Store screenshots in docs/store/screenshots/, numbered in upload order:
// <n>-<name>-1280x800.png, and the same at half size in 640x400/ (the only two sizes the store takes).
//
//   ./package.sh && node docs/store/make-screenshots.mjs            all of them
//   ./package.sh && node docs/store/make-screenshots.mjs fonts      only the named ones
//
// Opens the packaged extension in headless Chrome for Testing, opens the real popup on a real page, and
// captures both. The popup is then placed over the page at the top right, where Chrome shows it
// (DevTools captures a page and a popup separately). Each shot gets its own browser with a throwaway
// profile, and they run side by side. No dependencies; needs Node 22+.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = join(root, "docs/store/screenshots");
const { version } = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const ext = join(root, "dist", `abseil-${version}`);

// Page size in CSS px. 1.28 × 1000×625 = 1280×800.
const SCALE = 1.28;
const W = 1000;
const H = 625;

// `ready` must become true in the popup; then `before` runs, and `after` must become true.
// The order here is the upload order.
const SHOTS = [
  { file: "fonts", url: "https://abseil.vercel.app/", tab: "fonts",
    ready: `document.querySelectorAll("button.fam").length > 0`,
    before: `[...document.querySelectorAll("button.fam")].find((b) => b.textContent.includes("Instrument Serif"))?.click()` },
  // Hokusai's prints are in the public domain.
  { file: "images", url: "https://commons.wikimedia.org/wiki/36_Views_of_Mount_Fuji", tab: "images",
    ready: `document.querySelectorAll("#pane-images .thumb img").length > 0` },
  { file: "colors", url: "https://abseil.vercel.app/", tab: "colors",
    ready: `document.querySelectorAll("#co-list .swatch").length > 0`,
    before: `document.getElementById("co-export").click(); document.querySelector("#co-list").scrollTop = 0` },
  { file: "screenshot", url: "https://abseil.vercel.app/", tab: "screenshot",
    ready: `!!document.getElementById("ss-full")`,
    before: `document.getElementById("ss-full").click()`,
    after: `!document.getElementById("ss-reveal").hidden` },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, test, ms = 30000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) {
    const value = await test();
    if (value) return value;
  }
  throw new Error(`Timed out waiting for ${what}`);
}

function findChrome() {
  const cache = join(homedir(), ".cache/puppeteer/chrome");
  const builds = readdirSync(cache).filter((d) => d.startsWith("mac"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const build = join(cache, builds.at(-1));
  const dir = readdirSync(build).find((d) => d.startsWith("chrome-mac"));
  return join(build, dir, "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let n = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    const w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    m.error ? w.no(new Error(m.error.message)) : w.ok(m.result);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, no) => {
      const id = ++n;
      waiting.set(id, { ok, no });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return { send, close: () => ws.close() };
}

async function take(shot) {
  const profile = mkdtempSync(join(tmpdir(), "abseil-shots-"));
  const chrome = spawn(findChrome(), [
    `--user-data-dir=${profile}`, `--load-extension=${ext}`, `--disable-extensions-except=${ext}`,
    "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--headless=new",
    `--force-device-scale-factor=${SCALE}`, // popups can't be scaled over DevTools
    "--screen-info={2400x1800}", "--window-size=1200,1000", // room for a full-height popup
    "about:blank",
  ], { stdio: "ignore" });

  try {
    const [port, path] = await until("Chrome", () => {
      try { return readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n"); } catch { return null; }
    });
    const cdp = await connect(`ws://127.0.0.1:${port}${path}`);
    const targets = async () => (await cdp.send("Target.getTargets", { filter: [{}] })).targetInfos;
    const attach = async (t) =>
      (await cdp.send("Target.attachToTarget", { targetId: t.targetId, flatten: true })).sessionId;
    const evaluate = async (session, expression) => {
      const r = await cdp.send("Runtime.evaluate",
        { expression, awaitPromise: true, returnByValue: true, userGesture: true }, session);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const shoot = async (session) => (await cdp.send("Page.captureScreenshot", { format: "png" }, session)).data;

    const page = await attach(await until("a tab", async () => (await targets()).find((t) => t.type === "page")));
    // Chrome has built-in extensions with workers of their own; find Abseil's by its manifest name.
    const { id, sw } = await until("Abseil's service worker", async () => {
      for (const t of await targets()) {
        if (t.type !== "service_worker" || !/^chrome-extension:.*\/background\.js$/.test(t.url)) continue;
        const session = await attach(t);
        const name = await evaluate(session, "chrome.runtime.getManifest?.().name").catch(() => "");
        if (name === "Abseil") return { id: new URL(t.url).host, sw: session };
      }
      return null;
    });
    // Files the tools save go to the throwaway profile, not to Downloads.
    await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: profile });

    await cdp.send("Emulation.setDeviceMetricsOverride",
      { width: W, height: H, deviceScaleFactor: SCALE, mobile: false }, page);
    await cdp.send("Page.navigate", { url: shot.url }, page);
    await until("the page", () => evaluate(page,
      `location.href !== "about:blank" && document.readyState === "complete" && document.fonts.status === "loaded"`));
    await sleep(1000); // late layout and images
    const pagePng = await shoot(page);

    await evaluate(sw, "chrome.action.openPopup()");
    const popup = await until("the popup", async () =>
      (await targets()).find((t) => t.url.startsWith(`chrome-extension://${id}/popup.html`)));
    const ps = await attach(popup);
    await until("the popup's tabs", () => evaluate(ps, `!!document.getElementById("tab-${shot.tab}")`));
    await evaluate(ps, `document.getElementById("tab-${shot.tab}").click()`);
    await until("the scan", () => evaluate(ps, shot.ready));
    if (shot.before) await evaluate(ps, shot.before);
    if (shot.after) await until("the tool to finish", () => evaluate(ps, shot.after), 45000);
    await sleep(2000); // previews, thumbnails and the popup's own resize
    const size = await evaluate(ps, "({ w: innerWidth, h: innerHeight })");
    const popupPng = await shoot(ps);

    const html = `<style>*{margin:0}body{width:${W}px;height:${H}px;overflow:hidden;position:relative}
      .p{position:absolute;inset:0;width:${W}px;height:${H}px}
      .q{position:absolute;top:10px;right:14px;width:${size.w}px;height:${size.h}px;border-radius:10px;
      box-shadow:0 0 0 1px rgba(0,0,0,.35),0 16px 48px rgba(0,0,0,.35)}</style>
      <img class="p" src="data:image/png;base64,${pagePng}"><img class="q" src="data:image/png;base64,${popupPng}">`;
    await cdp.send("Page.navigate", { url: "about:blank" }, page);
    await until("a blank page", () => evaluate(page, `location.href === "about:blank" && document.readyState === "complete"`));
    await evaluate(page, `document.open();document.write(${JSON.stringify(html)});document.close();
      Promise.all([...document.images].map((i) => i.decode())).then(() => true)`);
    const name = `${SHOTS.indexOf(shot) + 1}-${shot.file}`;
    const full = join(out, `${name}-1280x800.png`);
    writeFileSync(full, Buffer.from(await shoot(page), "base64"));
    execFileSync("sips", ["-z", "400", "640", full, "--out", join(out, "640x400", `${name}-640x400.png`)], { stdio: "ignore" });
    console.log(`${name}  popup ${size.w}×${size.h}`);
    cdp.close();
  } finally {
    chrome.kill();
    await new Promise((r) => (chrome.exitCode !== null || chrome.signalCode ? r() : chrome.once("exit", r)));
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

const names = process.argv.slice(2);
mkdirSync(join(out, "640x400"), { recursive: true });
const results = await Promise.allSettled(
  SHOTS.filter((s) => !names.length || names.includes(s.file)).map((s) =>
    take(s).catch((e) => { throw new Error(`${s.file}: ${e.message}`); })));
for (const r of results) if (r.status === "rejected") { console.error(r.reason.message); process.exitCode = 1; }
