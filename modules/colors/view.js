// Abseil · Colors — popup view.
//
// Lists every color on the active tab, first the ones visible on the page, then the ones
// that only appear in its stylesheets. Copies a hex, or exports the list as an SVG of
// swatches (for Figma) or as CSS variables. Shares the Fonts card / row / footer styles.
"use strict";

import { whenComplete, showRevealButton } from "../reveal.js";
import { alphaNote, buildPalette, parseColor, toCss, toSvg } from "./convert.js";

const VIEW_HTML = `
  <div id="co-summary" class="summary" hidden></div>
  <main id="co-list" class="list" aria-live="polite">
    <div id="co-status" class="status">Scanning page…</div>
  </main>
  <footer id="co-foot" class="foot" hidden>
    <span id="co-footCount" class="foot-count"></span>
    <div class="foot-actions">
      <div id="co-menuWrap" class="menu-wrap">
        <button id="co-export" class="btn btn-primary" aria-haspopup="menu" aria-expanded="false" aria-controls="co-menu">Export</button>
        <div id="co-menu" class="menu" role="menu" aria-labelledby="co-export" hidden>
          <button class="menu-item" role="menuitem" data-ext="svg">Figma swatches (.svg)</button>
          <button class="menu-item" role="menuitem" data-ext="css">CSS variables (.css)</button>
        </div>
      </div>
    </div>
  </footer>
`;

const MAX_ROLES = 3;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Lets the browser work out what convert.js can't (color-mix(), relative colors…).
const ctx = document.createElement("canvas").getContext("2d");
function resolveColor(css) {
  // an assignment canvas can't parse is ignored, leaving the marker in place
  ctx.fillStyle = "#010203";
  ctx.fillStyle = css;
  if (ctx.fillStyle === "#010203") return "";
  if (parseColor(ctx.fillStyle)) return ctx.fillStyle;
  // a color space convert.js doesn't know: paint it and read the pixel back
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r} ${g} ${b} / ${a / 255})`;
}

function mount({ view, barActions, tab, host }) {
  view.innerHTML = VIEW_HTML;

  const listEl = view.querySelector("#co-list");
  const statusEl = view.querySelector("#co-status");
  const summaryEl = view.querySelector("#co-summary");
  const footEl = view.querySelector("#co-foot");
  const footCountEl = view.querySelector("#co-footCount");
  const menuWrapEl = view.querySelector("#co-menuWrap");
  const exportBtn = view.querySelector("#co-export");
  const menuEl = view.querySelector("#co-menu");
  const menuItems = Array.from(menuEl.querySelectorAll(".menu-item"));

  // "Used only" toggle lives in the shared header action slot.
  const toggleLabel = document.createElement("label");
  toggleLabel.className = "toggle";
  toggleLabel.title = "Only show colors that are visible on the page";
  toggleLabel.innerHTML = `<input type="checkbox" id="co-usedOnly" /><span>Used only</span>`;
  barActions.appendChild(toggleLabel);
  const usedOnlyEl = toggleLabel.querySelector("#co-usedOnly");

  let model = null; // { page: [...], stylesheet: [...] }

  function setStatus(html) {
    // #co-status lives inside #co-list, which render() clears — re-attach it.
    if (!statusEl.isConnected) listEl.appendChild(statusEl);
    statusEl.innerHTML = html;
    statusEl.hidden = false;
  }

  // The groups on screen right now; exports use the same list.
  function visibleGroups() {
    const groups = [{ title: "On the page", rows: model.page, used: true }];
    if (!usedOnlyEl.checked) groups.push({ title: "Only in the stylesheet", rows: model.stylesheet, used: false });
    return groups.filter((g) => g.rows.length);
  }

  function render() {
    if (!model) return;
    closeMenu();
    listEl.innerHTML = "";
    const groups = visibleGroups();
    const total = groups.reduce((n, g) => n + g.rows.length, 0);

    if (!total) {
      setStatus(
        model.stylesheet.length
          ? "No colors found on the visible page.<br>Untick “Used only” to see the ones in its stylesheet."
          : "No colors found on this page.<br><span style='color:var(--muted);font-size:11px'>Colors inside photos and other image files aren’t listed.</span>"
      );
      summaryEl.hidden = true;
      footEl.hidden = true;
      return;
    }
    statusEl.hidden = true;

    summaryEl.innerHTML =
      `<b>${model.page.length}</b> on the page` +
      (usedOnlyEl.checked ? "" : ` · <b>${model.stylesheet.length}</b> only in the stylesheet`);
    summaryEl.hidden = false;

    for (const g of groups) listEl.appendChild(renderGroup(g));

    footCountEl.textContent = plural(total, "color");
    footEl.hidden = false;
  }

  function renderGroup({ title, rows, used }) {
    const card = document.createElement("div");
    card.className = "card";

    const head = document.createElement("div");
    head.className = "card-head";
    const name = document.createElement("div");
    name.className = "fam";
    name.textContent = title;
    const tags = document.createElement("div");
    tags.className = "tags";
    const tag = document.createElement("span");
    tag.className = "tag" + (used ? " used" : "");
    tag.textContent = rows.length;
    tags.appendChild(tag);
    head.append(name, tags);

    const files = document.createElement("div");
    files.className = "files";
    for (const row of rows) files.appendChild(renderRow(row, used));
    card.append(head, files);
    return card;
  }

  function renderRow(row, used) {
    const el = document.createElement("div");
    el.className = "file";

    const swatch = document.createElement("div");
    swatch.className = "swatch";
    swatch.style.backgroundColor = row.hex;

    const meta = document.createElement("div");
    meta.className = "file-meta";
    const nm = document.createElement("div");
    nm.className = "file-name";
    nm.textContent = row.hex;
    if (row.names.length) {
      const varEl = document.createElement("span");
      varEl.className = "co-var";
      varEl.textContent = row.names[0] + (row.names.length > 1 ? ` +${row.names.length - 1}` : "");
      nm.appendChild(varEl);
      nm.title = row.names.join("\n");
    }
    const sub = document.createElement("div");
    sub.className = "file-sub";
    // Busy colors have many roles and transparencies: shorten the line, keep all in the tooltip.
    const uses = used ? plural(row.uses, "use") : plural(row.uses, "declaration");
    const more = row.roles.length - MAX_ROLES;
    const roles = row.roles.slice(0, MAX_ROLES).join(", ") + (more > 0 ? ` +${more}` : "");
    sub.textContent = [roles, uses, alphaNote(row, 3)].filter(Boolean).join(" · ");
    sub.title = [row.roles.join(", "), uses, alphaNote(row)].filter(Boolean).join("\n");
    meta.append(nm, sub);

    const btn = document.createElement("button");
    btn.className = "btn btn-dl";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", `Copy ${row.hex}`);
    btn.addEventListener("click", () => copy(row.hex, btn));

    el.append(swatch, meta, btn);
    return el;
  }

  // Show a transient result on a button, then restore it.
  function flash(btn, ok, text, original) {
    btn.textContent = text;
    btn.classList.remove("done", "fail");
    btn.classList.add(ok ? "done" : "fail");
    clearTimeout(btn._flash);
    btn._flash = setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("done", "fail");
    }, 1600);
  }

  async function copy(hex, btn) {
    try {
      await navigator.clipboard.writeText(hex);
      flash(btn, true, "Copied", "Copy");
    } catch {
      flash(btn, false, "Failed", "Copy");
    }
  }

  // ---- export menu ----
  function openMenu() {
    menuEl.hidden = false;
    exportBtn.setAttribute("aria-expanded", "true");
    menuItems[0].focus();
  }

  function closeMenu(refocus = false) {
    if (menuEl.hidden) return;
    menuEl.hidden = true;
    exportBtn.setAttribute("aria-expanded", "false");
    if (refocus) exportBtn.focus();
  }

  async function exportAs(ext) {
    closeMenu(true);
    const groups = visibleGroups();
    const text = ext === "svg" ? toSvg(groups) : toCss(groups.flatMap((g) => g.rows), host);
    exportBtn.disabled = true;
    let res;
    try {
      res = await chrome.runtime.sendMessage({ module: "colors", type: "export", site: host, ext, text });
    } catch (e) {
      res = { ok: false, error: (e && e.message) || "" };
    }
    exportBtn.disabled = false;
    exportBtn.title = res && res.ok ? "" : (res && res.error) || "Export failed";
    flash(exportBtn, !!(res && res.ok), res && res.ok ? "Saved" : "Failed", "Export");
    if (res && res.ok) whenComplete(res.id).then((ok) => ok && showRevealButton(menuWrapEl, res.id, "btn"));
  }

  exportBtn.addEventListener("click", () => (menuEl.hidden ? openMenu() : closeMenu()));
  for (const item of menuItems) item.addEventListener("click", () => exportAs(item.dataset.ext));
  menuWrapEl.addEventListener("keydown", (e) => {
    if (menuEl.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault(); // close the menu, not the popup
      closeMenu(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = menuItems.indexOf(document.activeElement) + step;
      menuItems[(next + menuItems.length) % menuItems.length].focus();
    }
  });
  menuWrapEl.addEventListener("focusout", (e) => {
    if (!menuWrapEl.contains(e.relatedTarget)) closeMenu();
  });

  async function scan() {
    let frames;
    try {
      frames = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["modules/stylesheets.js", "modules/colors/collector.js"],
      });
    } catch (e) {
      setStatus(
        "Couldn’t scan this page.<br><span style='color:var(--muted);font-size:11px'>" +
          (e && e.message ? e.message : "Injection was blocked.") +
          "</span>"
      );
      return;
    }
    // null results mean the collector itself failed, which isn't the same as "no colors"
    if (!frames.some((f) => f && f.result && f.result.ok)) {
      setStatus("Couldn’t read this page’s colors.<br>Reload the page and try again.");
      return;
    }
    model = buildPalette(frames, { resolve: resolveColor });
    render();
  }

  usedOnlyEl.addEventListener("change", render);
  scan();
}

export default {
  id: "colors",
  label: "Colors",
  // Page tool, shown as a tab next to Fonts and Images on any normal web page.
  fallback: true,
  match: ({ url }) => /^https?:/i.test(url || ""),
  mount,
};
