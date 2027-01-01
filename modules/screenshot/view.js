// Abseil · Screenshot — popup view.
//
// Two buttons: the visible area, or the full page (scrolled and stitched). The
// work happens in the service worker (background.js), so a full-page capture
// keeps going if the popup closes; reopening it picks up the progress.
"use strict";

import { REVEAL_LABEL, whenComplete } from "../reveal.js";
import { screenshotName } from "./name.js";

const VIEW_HTML = `
  <div class="gal">
    <div class="gal-hero card">
      <div class="gal-hero-title">Screenshot</div>
      <div class="gal-hero-sub">
        Save this page as a PNG, named after the site and the time:
        <span id="ss-name" class="ss-name"></span>
      </div>
    </div>
    <div class="gal-actions">
      <button id="ss-visible" class="btn btn-primary gal-btn"
              title="Capture what you see in the window right now">Visible area</button>
      <button id="ss-full" class="btn gal-btn"
              title="Scroll the whole page and stitch it into one image">Full page</button>
      <button id="ss-reveal" class="btn gal-btn" hidden>${REVEAL_LABEL}</button>
    </div>
    <div id="ss-status" class="gal-status" role="status" aria-live="polite"></div>
    <div id="ss-file" class="card ss-file" hidden>
      <div class="gal-hero-sub">
        This is a file on your computer. Chrome only lets Abseil capture local files once
        <b>Allow access to file URLs</b> is on in Abseil’s details.
      </div>
      <button id="ss-file-open" class="btn gal-btn">Open Abseil’s details</button>
    </div>
  </div>
`;

const isFileUrl = (url) => /^file:/i.test(url || "");

// Local files need the per-extension "Allow access to file URLs" switch, which is off by default.
async function fileAccessAllowed() {
  try {
    return await chrome.extension.isAllowedFileSchemeAccess();
  } catch {
    return true; // unknown: let the capture try and report its own error
  }
}

function openExtensionDetails() {
  chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
}

function mount({ view, tab, url }) {
  view.innerHTML = VIEW_HTML;

  const nameEl = view.querySelector("#ss-name");
  const visibleBtn = view.querySelector("#ss-visible");
  const fullBtn = view.querySelector("#ss-full");
  const revealBtn = view.querySelector("#ss-reveal");
  const statusEl = view.querySelector("#ss-status");
  const fileEl = view.querySelector("#ss-file");
  const localFile = isFileUrl(url);

  nameEl.textContent = screenshotName(url);

  let running = false;

  function setStatus(text, kind = "") {
    statusEl.textContent = text;
    statusEl.classList.toggle("busy", kind === "busy");
    statusEl.classList.toggle("done", kind === "done");
    statusEl.classList.toggle("fail", kind === "fail");
  }

  function setRunning(on) {
    running = on;
    visibleBtn.disabled = on;
    fullBtn.disabled = on;
    if (on) revealBtn.hidden = true;
  }

  function finish(res) {
    if (!running) return; // already handled (reply and broadcast both arrive)
    setRunning(false);
    if (!res || !res.ok) {
      setStatus((res && res.error) || "Couldn’t take the screenshot.", "fail");
      // A refused capture on a local file almost always means file access is off.
      if (localFile) fileEl.hidden = false;
      return;
    }
    const notes = [];
    if (res.trimmed) notes.push("very long page, cut off at the bottom");
    if (res.scaled) notes.push("scaled down to fit");
    setStatus(`Saved ${res.name}${notes.length ? ` (${notes.join(", ")})` : ""}`, "done");
    whenComplete(res.id).then((ok) => {
      if (!ok) return;
      revealBtn.dataset.id = String(res.id);
      revealBtn.hidden = false;
    });
  }

  async function start(mode) {
    setRunning(true);
    setStatus(mode === "full" ? "Scrolling the page…" : "Capturing…", "busy");
    try {
      const res = await chrome.runtime.sendMessage({ module: "screenshot", type: "capture", mode, tabId: tab.id });
      finish(res);
    } catch (e) {
      finish({ ok: false, error: e && e.message });
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.module !== "screenshot") return;
    if (msg.type === "progress" && running) setStatus(msg.text, "busy");
    if (msg.type === "done") finish(msg.result);
  });

  // Reopened while a capture is still going: show its progress.
  chrome.runtime
    .sendMessage({ module: "screenshot", type: "getState" })
    .then((state) => {
      if (state && state.busy) {
        setRunning(true);
        setStatus(state.text || "Working…", "busy");
      }
    })
    .catch(() => {});

  if (localFile) {
    fileAccessAllowed().then((ok) => {
      if (!ok) fileEl.hidden = false;
    });
    view.querySelector("#ss-file-open").addEventListener("click", openExtensionDetails);
  }

  visibleBtn.addEventListener("click", () => start("visible"));
  fullBtn.addEventListener("click", () => start("full"));
  revealBtn.addEventListener("click", () => {
    try {
      chrome.downloads.show(Number(revealBtn.dataset.id));
    } catch {
      // the file was moved or deleted since; nothing to reveal
    }
  });
}

export default {
  id: "screenshot",
  label: "Screenshot",
  // A page tool like Fonts and Images, and also offered next to the specific
  // tools (Pinterest, Behance): a screenshot is useful on any page, local
  // files (file://) included. On those it's the only tool shown.
  fallback: true,
  everywhere: true,
  match: ({ url }) => /^(https?|file):/i.test(url || ""),
  mount,
};
