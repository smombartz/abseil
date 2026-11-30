// Abseil · Screenshot — background handler.
//
// Visible area: one chrome.tabs.captureVisibleTab.
// Full page: scroll the page one viewport at a time, capture each frame, and stitch
// them on an OffscreenCanvas. It runs here, not in the popup, so it keeps going if
// the popup closes. Saves to Downloads/Abseil/Screenshots/<host>-<date>_<time>.png.

import { screenshotName } from "./name.js";

const DOWNLOAD_DIR = "Abseil/Screenshots";

// Chrome allows 2 captureVisibleTab calls per second per extension.
const CAPTURE_GAP_MS = 550;
// Stop scrolling past this (infinite-scroll pages never end).
const MAX_CSS_HEIGHT = 25000;
// Chrome's canvas limits: 32,767 px per side, 268 megapixels in all.
const MAX_SIDE = 32767;
const MAX_AREA = 268435456;

let busy = false;
let lastStatus = "";
let lastCaptureAt = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function report(text) {
  lastStatus = text;
  // The popup may be closed; nobody listening is fine.
  chrome.runtime.sendMessage({ module: "screenshot", type: "progress", text }).catch(() => {});
}

// Tell a popup that was reopened mid-capture how it ended.
function broadcastDone(result) {
  chrome.runtime.sendMessage({ module: "screenshot", type: "done", result }).catch(() => {});
}

async function capture(windowId) {
  for (let attempt = 0; ; attempt++) {
    const wait = lastCaptureAt + CAPTURE_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCaptureAt = Date.now();
    try {
      return await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
    } catch (e) {
      // Rate-limited anyway (another extension, a fast double click): back off once.
      if (attempt === 0 && /MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/.test(String(e && e.message))) {
        await sleep(1000);
        continue;
      }
      throw e;
    }
  }
}

// captureVisibleTab grabs whatever tab is showing, so make sure it's still ours.
async function assertActive(tabId) {
  const t = await chrome.tabs.get(tabId);
  if (!t.active) throw new Error("You switched tabs, so the screenshot stopped.");
}

async function save(url, pageUrl) {
  const name = screenshotName(pageUrl);
  const id = await chrome.downloads.download({
    url,
    filename: `${DOWNLOAD_DIR}/${name}`,
    saveAs: false,
    conflictAction: "uniquify",
  });
  return { id, name };
}

// Service workers have no URL.createObjectURL, so downloads get a data: URL.
async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return `data:${blob.type || "image/png"};base64,${btoa(bin)}`;
}

// ---- functions injected into the page (each must be self-contained) ----

function pagePrepare() {
  const de = document.documentElement;
  const style = document.createElement("style");
  style.textContent =
    "html,body{scroll-behavior:auto!important;scrollbar-width:none!important}" +
    "html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}";
  (document.head || de).appendChild(style);
  window.__abseilShot = { x: window.scrollX, y: window.scrollY, style, hidden: [], fixedHidden: false };
  return { vw: window.innerWidth, vh: window.innerHeight };
}

async function pageScroll(y, hideFixed) {
  const st = window.__abseilShot;
  if (hideFixed && st && !st.fixedHidden) {
    // Fixed/sticky headers would repeat in every frame; they're already in the first one.
    st.fixedHidden = true;
    for (const el of document.body ? document.body.querySelectorAll("*") : []) {
      const pos = getComputedStyle(el).position;
      if (pos !== "fixed" && pos !== "sticky") continue;
      st.hidden.push([el, el.style.getPropertyValue("visibility"), el.style.getPropertyPriority("visibility")]);
      el.style.setProperty("visibility", "hidden", "important");
    }
  }
  window.scrollTo(0, y);
  // Let the page paint (and lazy images start) before the capture.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await new Promise((r) => setTimeout(r, 150));
  const de = document.documentElement;
  const body = document.body;
  const total = Math.max(
    de.scrollHeight,
    body ? body.scrollHeight : 0,
    document.scrollingElement ? document.scrollingElement.scrollHeight : 0
  );
  return { y: window.scrollY, vh: window.innerHeight, total };
}

function pageRestore() {
  const st = window.__abseilShot;
  if (!st) return;
  for (const [el, value, priority] of st.hidden) {
    if (value) el.style.setProperty("visibility", value, priority);
    else el.style.removeProperty("visibility");
  }
  st.style.remove();
  window.scrollTo(st.x, st.y);
  delete window.__abseilShot;
}

// ---- capture modes ----

async function shotVisible(tab) {
  report("Capturing…");
  const dataUrl = await capture(tab.windowId);
  return save(dataUrl, tab.url);
}

async function shotFull(tab) {
  const run = async (func, args = []) => {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
    return res && res.result;
  };

  report("Preparing the page…");
  const { vw } = await run(pagePrepare);
  const frames = []; // { y, blob }
  let height = 0;
  let trimmed = false;

  try {
    let y = 0;
    for (let i = 0; ; i++) {
      const pos = await run(pageScroll, [y, i > 0]);
      // The page wouldn't scroll any further: what we have is the whole page.
      if (i > 0 && pos.y <= frames[frames.length - 1].y) break;
      await assertActive(tab.id);
      const dataUrl = await capture(tab.windowId);
      frames.push({ y: pos.y, blob: await (await fetch(dataUrl)).blob() });

      const total = Math.min(pos.total, MAX_CSS_HEIGHT);
      if (pos.total > MAX_CSS_HEIGHT) trimmed = true;
      height = Math.min(total, pos.y + pos.vh);
      const count = Math.max(frames.length, Math.ceil(total / pos.vh));
      report(`Capturing ${frames.length} of ${count}…`);
      if (pos.y + pos.vh >= total) break;
      y = pos.y + pos.vh;
    }
  } finally {
    await run(pageRestore).catch(() => {});
  }

  report("Stitching…");
  const first = await createImageBitmap(frames[0].blob);
  const scale = first.width / vw; // device pixels per CSS pixel (includes zoom)
  first.close();
  const fullW = Math.round(vw * scale);
  const fullH = Math.round(height * scale);
  const fit = Math.min(1, MAX_SIDE / fullW, MAX_SIDE / fullH, Math.sqrt(MAX_AREA / (fullW * fullH)));
  const canvas = new OffscreenCanvas(Math.round(fullW * fit), Math.round(fullH * fit));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  // Decode one frame at a time so a long page doesn't hold every bitmap at once.
  for (const f of frames) {
    const bmp = await createImageBitmap(f.blob);
    ctx.drawImage(bmp, 0, Math.round(f.y * scale * fit), Math.round(bmp.width * fit), Math.round(bmp.height * fit));
    bmp.close();
  }

  report("Saving…");
  const png = await canvas.convertToBlob({ type: "image/png" });
  const saved = await save(await blobToDataUrl(png), tab.url);
  return { ...saved, trimmed, scaled: fit < 1, width: canvas.width, height: canvas.height };
}

// Routed here by background.js for messages where msg.module === "screenshot".
export function handle(msg, _sender, sendResponse) {
  if (msg.type === "getState") {
    sendResponse({ busy, text: busy ? lastStatus : "" });
    return false;
  }

  if (msg.type === "capture") {
    if (busy) {
      sendResponse({ ok: false, error: "A screenshot is already in progress." });
      return false;
    }
    busy = true;
    (async () => {
      let result;
      try {
        const tab = await chrome.tabs.get(msg.tabId);
        const res = msg.mode === "full" ? await shotFull(tab) : await shotVisible(tab);
        result = { ok: true, ...res };
      } catch (e) {
        result = { ok: false, error: String((e && e.message) || e) };
      }
      busy = false;
      lastStatus = "";
      sendResponse(result);
      broadcastDone(result);
    })();
    return true; // keep the channel open for the async response
  }

  return false;
}
