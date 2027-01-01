// Abseil · Fonts — popup view.
//
// Lists every font declared/used on the active tab and downloads the source
// files. Works on any page via on-demand injection of collector.js, so it is
// the universal fallback module (registry puts it last).
"use strict";

import { mergeFrames, isGoogleFont } from "./model.js";
import { whenComplete, lastCompleted, showRevealButton } from "../reveal.js";

const PREVIEW_TEXT = "Aa Bb Cc 123";
const previewIdSeq = (() => {
  let n = 0;
  return () => `fa-prev-${n++}`;
})();

const VIEW_HTML = `
  <div id="fa-summary" class="summary summary-row" hidden>
    <span id="fa-summaryText"></span>
    <label class="toggle" title="Only show fonts that actually render on the page">
      <input type="checkbox" id="fa-usedOnly" /><span>Used only</span>
    </label>
  </div>
  <main id="fa-list" class="list" aria-live="polite">
    <div id="fa-status" class="status">Scanning page…</div>
  </main>
  <footer id="fa-foot" class="foot" hidden>
    <span id="fa-footCount" class="foot-count"></span>
    <div class="foot-actions">
      <button id="fa-downloadAll" class="btn btn-primary">Download all</button>
    </div>
  </footer>
`;

function fmtSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fileLabel(rec) {
  try {
    if (rec.isData) return `embedded (${(rec.ext || "data").toUpperCase()})`;
    const u = new URL(rec.url);
    const base = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || u.hostname);
    return base || rec.url;
  } catch {
    return rec.url;
  }
}

// Where a family is served from: a known font service, the site itself, or another host.
// Same-site means the last two hostname labels match (so cdn.site.com counts as self-hosted).
const siteOf = (host) => host.split(".").slice(-2).join(".");
function fontOrigin(fam, pageUrl) {
  const rec = fam.files.find((f) => !f.isData);
  if (!rec) return "embedded";
  try {
    const host = new URL(rec.url).hostname;
    if (host === "fonts.gstatic.com") return "Google";
    if (/(^|\.)typekit\.net$/.test(host)) return "Adobe";
    if (host === "fonts.bunny.net") return "Bunny";
    const pageHost = new URL(pageUrl).hostname;
    if (siteOf(host) === siteOf(pageHost)) return "self-hosted";
    return host.replace(/^www\./, "");
  } catch {
    return "other";
  }
}

function recToItem(rec) {
  return {
    url: rec.url,
    family: rec.name || rec.family,
    weight: rec.weight,
    style: rec.style,
    ext: rec.ext,
  };
}

// ---- live preview via FontFace (best-effort; CORS may block) --------------
async function loadPreview(el, rec) {
  if (!rec) return;
  const family = previewIdSeq();
  try {
    const ff = new FontFace(family, `url("${rec.url.replace(/"/g, '\\"')}")`);
    const loaded = await ff.load();
    document.fonts.add(loaded);
    el.style.fontFamily = `"${family}", var(--sans)`;
    el.classList.add("loaded");
  } catch {
    // CORS-blocked or unsupported format — leave the default rendering.
  }
}

function mount({ view, tab }) {
  view.innerHTML = VIEW_HTML;

  const listEl = view.querySelector("#fa-list");
  const statusEl = view.querySelector("#fa-status");
  const summaryEl = view.querySelector("#fa-summary");
  const summaryTextEl = view.querySelector("#fa-summaryText");
  const usedOnlyEl = view.querySelector("#fa-usedOnly");
  const footEl = view.querySelector("#fa-foot");
  const footCountEl = view.querySelector("#fa-footCount");
  const downloadAllBtn = view.querySelector("#fa-downloadAll");

  let model = null; // { families: [...], orphans: [...] }

  function setStatus(html) {
    // #status lives inside #list, which render() clears with innerHTML = "". Re-attach it
    // so empty-state and error messages always reach the document.
    if (!statusEl.isConnected) listEl.appendChild(statusEl);
    statusEl.innerHTML = html;
    statusEl.hidden = false;
  }

  function allVisibleRecords() {
    const usedOnly = usedOnlyEl.checked;
    const recs = [];
    for (const fam of model.families) {
      if (usedOnly && !fam.used) continue;
      recs.push(...fam.files);
    }
    if (!usedOnly) {
      for (const o of model.orphans) recs.push(o);
    }
    return recs;
  }

  function render() {
    if (!model) return;
    const usedOnly = usedOnlyEl.checked;
    listEl.innerHTML = "";

    const visibleFamilies = model.families.filter((f) => !usedOnly || f.used);
    const showOrphans = !usedOnly && model.orphans.length > 0;
    const totalFiles = allVisibleRecords().length;

    if (totalFiles === 0) {
      const msg = usedOnly
        ? "No <i>rendered</i> web fonts found.<br>Untick “Used only” to see all declared fonts."
        : "No downloadable font files found on this page.<br><span style='color:var(--muted);font-size:11px'>The page may use only system fonts, or serve fonts that can’t be detected.</span>";
      setStatus(msg);
      // keep the row while the filter is on, or there'd be no way to untick it
      summaryTextEl.innerHTML = "<b>0</b> families · <b>0</b> files";
      summaryEl.hidden = !usedOnly;
      footEl.hidden = true;
      return;
    }
    statusEl.hidden = true;

    // summary (count the "Other font files" card as one group too)
    const famCount = visibleFamilies.length + (showOrphans ? 1 : 0);
    const origins = new Map(); // origin -> family count, in first-seen (sorted) order
    for (const fam of visibleFamilies) {
      const o = fontOrigin(fam, tab.url);
      origins.set(o, (origins.get(o) || 0) + 1);
    }
    const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const originText = Array.from(origins, ([o, n]) => `<b>${n}</b> ${esc(o)}`).join(", ");
    summaryTextEl.innerHTML =
      `<b>${famCount}</b> ${famCount === 1 ? "family" : "families"} · <b>${totalFiles}</b> ${
        totalFiles === 1 ? "file" : "files"
      }` + (originText ? ` · ${originText}` : "");
    summaryEl.hidden = false;

    for (const fam of visibleFamilies) {
      listEl.appendChild(renderFamily(fam));
    }
    if (showOrphans) {
      listEl.appendChild(renderOrphans(model.orphans));
    }

    footCountEl.textContent = `${totalFiles} ${totalFiles === 1 ? "file" : "files"}`;
    // reset the footer action so a re-render never leaves it stuck in a transient state
    downloadAllBtn.disabled = false;
    downloadAllBtn.textContent = "Download all";
    footEl.hidden = false;
  }

  // Makes a card collapsible: `group.open` keeps the state across re-renders (closed at
  // first). The name is the real button; the rest of the header and the preview line
  // toggle too, except for the links and buttons inside them.
  function collapsible(group, name, clickAreas, files) {
    name.classList.add("fam-toggle");
    const apply = () => {
      files.hidden = !group.open;
      name.setAttribute("aria-expanded", String(!!group.open));
    };
    for (const area of clickAreas) {
      area.classList.add("card-toggle");
      area.addEventListener("click", (e) => {
        if (e.target.closest("a, .btn")) return;
        group.open = !group.open;
        apply();
      });
    }
    apply();
  }

  function renderFamily(fam) {
    const card = document.createElement("div");
    card.className = "card";

    const head = document.createElement("div");
    head.className = "card-head";
    const name = document.createElement("button");
    name.type = "button";
    name.className = "fam";
    name.textContent = fam.name;
    if (fam.name !== fam.family) {
      // the title came from the filenames; keep the page's own alias visible
      const alias = document.createElement("span");
      alias.className = "fam-alias";
      alias.textContent = `CSS name: ${fam.family}`;
      name.appendChild(alias);
    }
    const tags = document.createElement("div");
    tags.className = "tags";
    const tag = document.createElement("span");
    tag.className = "tag" + (fam.used ? " used" : "");
    tag.textContent = fam.used ? "used" : fam.guessed ? "network" : "declared";
    if (fam.guessed) tag.title = "Seen on the network only. The name comes from the filename.";
    if (fam.files.some(isGoogleFont)) {
      // links to the specimen page, where the family is free to download
      const g = document.createElement("a");
      g.className = "tag google";
      g.textContent = "Google";
      g.href = `https://fonts.google.com/specimen/${encodeURIComponent(fam.family).replace(/%20/g, "+")}`;
      g.target = "_blank";
      g.rel = "noopener";
      g.title = "Google Fonts — open the specimen page";
      tags.appendChild(g);
    }
    tags.appendChild(tag);
    // grab the whole family (every weight/style/format) without opening the card
    const famBtn = document.createElement("button");
    famBtn.className = "btn btn-dl btn-fam";
    if (fam.files.length > 1) {
      famBtn.textContent = "Download all";
      famBtn.title = `Download all ${fam.files.length} files of ${fam.name}`;
      famBtn.addEventListener("click", () => downloadFamily(fam, famBtn));
    } else {
      famBtn.textContent = "Download";
      famBtn.title = `Download ${fam.name}`;
      famBtn.addEventListener("click", () => downloadOne(fam.files[0], famBtn, famBtn.className));
    }
    famBtn.setAttribute("aria-label", famBtn.title);
    tags.appendChild(famBtn);
    head.appendChild(name);
    head.appendChild(tags);
    card.appendChild(head);

    // live preview, loaded from the first file
    const preview = document.createElement("div");
    preview.className = "preview";
    preview.textContent = PREVIEW_TEXT;
    card.appendChild(preview);
    loadPreview(preview, fam.files[0]);

    const files = document.createElement("div");
    files.className = "files";
    for (const rec of fam.files) files.appendChild(renderFile(rec));
    card.appendChild(files);
    collapsible(fam, name, [head, preview], files);
    return card;
  }

  function renderOrphans(orphans) {
    const card = document.createElement("div");
    card.className = "card";
    const head = document.createElement("div");
    head.className = "card-head";
    const name = document.createElement("button");
    name.type = "button";
    name.className = "fam";
    name.textContent = "Other font files";
    const tags = document.createElement("div");
    tags.className = "tags";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "network";
    tags.appendChild(tag);
    head.appendChild(name);
    head.appendChild(tags);
    card.appendChild(head);

    const sub = document.createElement("div");
    sub.className = "preview";
    sub.style.fontSize = "11px";
    sub.style.opacity = "1";
    sub.textContent = "Loaded over the network. No font name found for these files.";
    card.appendChild(sub);

    const files = document.createElement("div");
    files.className = "files";
    for (const rec of orphans) files.appendChild(renderFile(rec));
    card.appendChild(files);
    collapsible(orphans, name, [head, sub], files);
    return card;
  }

  function renderFile(rec) {
    const row = document.createElement("div");
    row.className = "file";

    const meta = document.createElement("div");
    meta.className = "file-meta";
    const nm = document.createElement("div");
    nm.className = "file-name";
    nm.textContent = fileLabel(rec);
    nm.title = rec.isData ? "Embedded data: font" : rec.url;
    const sub = document.createElement("div");
    sub.className = "file-sub";
    const ext = (rec.ext || rec.format || "").toUpperCase();
    if (ext) {
      const pill = document.createElement("span");
      pill.className = "pill";
      pill.textContent = ext;
      sub.appendChild(pill);
    }
    const parts = [];
    if (rec.weight && rec.weight !== "normal") parts.push(rec.weight);
    if (rec.style && rec.style !== "normal") parts.push(rec.style);
    if (rec.size) parts.push(fmtSize(rec.size));
    if (parts.length) {
      const span = document.createElement("span");
      span.textContent = parts.join(" · ");
      sub.appendChild(span);
    }
    meta.appendChild(nm);
    meta.appendChild(sub);

    const btn = document.createElement("button");
    btn.className = "btn btn-dl";
    btn.textContent = "Download";
    btn.setAttribute("aria-label", "Download " + fileLabel(rec)); // distinct accessible name per file
    btn.addEventListener("click", () => downloadOne(rec, btn));

    row.appendChild(meta);
    row.appendChild(btn);
    return row;
  }

  async function downloadOne(rec, btn, revealClass) {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "…";
    try {
      const res = await chrome.runtime.sendMessage({
        module: "fonts",
        type: "download",
        item: recToItem(rec),
        tabId: tab.id, // the page fetches the file itself (its Referer), see background.js
      });
      if (res && res.ok) {
        btn.textContent = "Saved";
        btn.classList.add("done");
        whenComplete(res.id).then((ok) => ok && showRevealButton(btn, res.id, revealClass));
      } else {
        btn.textContent = "Failed";
        btn.classList.add("fail");
        btn.title = (res && res.error) || "Download failed";
      }
    } catch (e) {
      btn.textContent = "Failed";
      btn.classList.add("fail");
      btn.title = e && e.message ? e.message : "Download failed";
    } finally {
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = original;
        btn.classList.remove("done", "fail");
      }, 2200);
    }
  }

  // Once a batch has finished writing, offer to reveal it (they all share one folder).
  function revealBatch(res, btn, className) {
    const ids = ((res && res.results) || []).filter((r) => r.ok).map((r) => r.id);
    if (!ids.length) return;
    lastCompleted(ids).then((id) => id !== null && showRevealButton(btn, id, className));
  }

  async function downloadFamily(fam, btn) {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "…";
    try {
      const res = await chrome.runtime.sendMessage({
        module: "fonts",
        type: "downloadAll",
        items: fam.files.map(recToItem),
        folder: fam.name, // saved into Abseil/Fonts/<family>/
        tabId: tab.id,
      });
      revealBatch(res, btn, "btn btn-dl btn-fam");
      if (res && res.ok && res.okCount === res.total) {
        btn.textContent = `Saved ${res.okCount}`;
        btn.classList.add("done");
      } else if (res && res.ok) {
        btn.textContent = `Saved ${res.okCount}/${res.total}`;
        btn.classList.add(res.okCount ? "done" : "fail");
      } else {
        btn.textContent = "Failed";
        btn.classList.add("fail");
      }
    } catch (e) {
      btn.textContent = "Failed";
      btn.classList.add("fail");
      btn.title = e && e.message ? e.message : "Download failed";
    } finally {
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = original;
        btn.classList.remove("done", "fail");
      }, 2600);
    }
  }

  async function downloadAll() {
    const recs = allVisibleRecords();
    if (!recs.length) return;
    downloadAllBtn.disabled = true;
    downloadAllBtn.textContent = "Downloading…";
    usedOnlyEl.disabled = true; // freeze the visible set while the batch is in flight
    try {
      const res = await chrome.runtime.sendMessage({
        module: "fonts",
        type: "downloadAll",
        items: recs.map(recToItem),
        tabId: tab.id,
      });
      revealBatch(res, downloadAllBtn, "btn");
      if (res && res.ok) {
        downloadAllBtn.textContent = `Saved ${res.okCount}/${res.total}`;
      } else {
        downloadAllBtn.textContent = "Failed";
      }
    } catch {
      downloadAllBtn.textContent = "Failed";
    } finally {
      usedOnlyEl.disabled = false;
      setTimeout(() => {
        downloadAllBtn.disabled = false;
        downloadAllBtn.textContent = "Download all";
      }, 2600);
    }
  }

  async function scan() {
    let frames;
    try {
      frames = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["modules/stylesheets.js", "modules/fonts/collector.js"],
      });
    } catch (e) {
      setStatus(
        "Couldn’t scan this page.<br><span style='color:var(--muted);font-size:11px'>" +
          (e && e.message ? e.message : "Injection was blocked.") +
          "</span>"
      );
      return;
    }
    model = mergeFrames(frames);
    render();
  }

  usedOnlyEl.addEventListener("change", render);
  downloadAllBtn.addEventListener("click", downloadAll);
  scan();
}

export default {
  id: "fonts",
  label: "Fonts",
  // Universal fallback: any normal web page. `fallback` makes the shell try
  // specific modules first, so Fonts only runs when nothing else claims the page.
  // Restricted schemes are filtered out by the shell before matching runs.
  fallback: true,
  match: ({ url }) => /^https?:/i.test(url || ""),
  mount,
};
