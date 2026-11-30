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
  </div>
`;

function mount({ view, tab, url }) {
  view.innerHTML = VIEW_HTML;

  const nameEl = view.querySelector("#ss-name");
  const visibleBtn = view.querySelector("#ss-visible");
  const fullBtn = view.querySelector("#ss-full");
  const revealBtn = view.querySelector("#ss-reveal");
  const statusEl = view.querySelector("#ss-status");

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
  // tools (Pinterest, Behance): a screenshot is useful on any page.
  fallback: true,
  everywhere: true,
  match: ({ url }) => /^https?:/i.test(url || ""),
  mount,
};
