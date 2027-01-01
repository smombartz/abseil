// Abseil landing — live popup demo.
//
// Rebuilds the extension popup (same markup and class names as popup.js and
// modules/*/view.js, styled by the scoped assets/popup-mock.css) and fakes the
// browser side: the page context, the scans, the copies, the captures and the
// downloads. Nothing is actually downloaded, copied or captured.
"use strict";

(() => {
  const popup = document.getElementById("demo-popup");
  const browser = document.querySelector(".browser");
  const urlEl = document.getElementById("demo-url");
  const pageEl = document.getElementById("demo-page");
  const ctxButtons = [...document.querySelectorAll(".ctx")];

  const REVEAL_LABEL = /Mac/i.test(navigator.platform) ? "Show in Finder" : "Show in folder";
  const SMALL_PX = 64; // same "Hide small" threshold as modules/images/view.js
  const PREVIEW_TEXT = "Aa Bb Cc 123";

  const CONTEXTS = {
    web: { url: "fieldnotes.studio/journal/rope-access" },
    pinterest: { url: "pinterest.com/fieldnotes/rope-and-rock/" },
    behance: { url: "behance.net/gallery/203911/Vertical-Type" },
    browser: { url: "chrome://extensions" },
  };

  // Tabs on an ordinary web page, in registry order.
  const WEB_TABS = [
    { id: "fonts", label: "Fonts" },
    { id: "images", label: "Images" },
    { id: "colors", label: "Colors" },
    { id: "screenshot", label: "Screenshot" },
  ];

  // Page tools with a filter. `where` says whether the switch sits in the summary row or the header.
  const PAGE_TOOLS = {
    fonts: {
      build: (on) => fontsPane(on),
      toggle: { label: "Used only", title: "Only show fonts that actually render on the page", where: "summary" },
    },
    images: {
      build: (on) => imagesPane(on),
      toggle: { label: "Hide small", title: `Hide icons and images smaller than ${SMALL_PX}px`, where: "summary" },
    },
    colors: {
      build: (on) => colorsPane(on),
      toggle: { label: "Used only", title: "Only show colors that are visible on the page", where: "header" },
    },
  };

  const GALLERIES = {
    pinterest: {
      badge: "Pinterest",
      title: "Pinterest board",
      sub: "Download every pin at full resolution. Avatars, UI images, and “more like this” suggestions are skipped.",
      startLabel: "Download this board",
      collecting: "Scrolling to load all pins…",
      total: 96,
      idle: "Open a Pinterest board, then hit download.",
    },
    behance: {
      badge: "Behance",
      title: "Behance project",
      sub: "Download every image in this project at full resolution. Related projects, “more by” thumbnails, and avatars are skipped.",
      startLabel: "Download this project",
      collecting: "Scrolling to load all images…",
      total: 24,
      idle: "Open a Behance project, then hit download.",
    },
  };

  let pageTab = "fonts"; // remembered page-tool tab, like abseil:pageTab
  let galleryTab = "tool"; // "tool" or "screenshot" on Pinterest and Behance; reset per context
  let currentCtx = "web";
  let timers = []; // running fake jobs, cleared on re-render

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const pad = (n) => String(n).padStart(2, "0");
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  // ---- fake feedback (mirrors the view modules' button states) ----
  function fakeDownload(btn, okText = "Saved") {
    if (btn.disabled) return;
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "…";
    later(() => {
      btn.textContent = okText;
      btn.classList.add("done");
      later(() => {
        btn.textContent = original;
        btn.classList.remove("done");
        btn.disabled = false;
      }, 2200);
    }, 450 + Math.random() * 350);
  }

  function fakeDownloadAll(btn, total) {
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = "Downloading…";
    later(() => {
      btn.textContent = `Saved ${total}/${total}`;
      later(() => {
        btn.textContent = "Download all";
        btn.disabled = false;
      }, 2400);
    }, 1100);
  }

  function fakeCopy(btn) {
    const original = btn.textContent;
    btn.textContent = "Copied";
    btn.classList.add("done");
    later(() => {
      btn.textContent = original;
      btn.classList.remove("done");
    }, 1600);
  }

  // ---- shell ----
  // With tabs, the wordmark gives way to the tabs, as in the popup. Arrow keys move between tabs.
  function header({ badge, tabs, current, onTab }) {
    const bar = el("header", "bar");
    const brand = el("div", "brand");
    const icon = el("img");
    icon.src = "assets/icon.svg";
    icon.alt = "";
    icon.width = icon.height = 22;
    brand.append(icon);

    if (tabs) {
      const list = el("div", "tabs");
      list.setAttribute("role", "tablist");
      list.setAttribute("aria-label", "Page tools");
      for (const t of tabs) {
        const b = el("button", "badge tab", t.label);
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", String(t.id === current));
        b.tabIndex = t.id === current ? 0 : -1;
        b.addEventListener("click", () => onTab(t.id));
        list.append(b);
      }
      list.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const ids = tabs.map((t) => t.id);
        const i = ids.indexOf(current);
        onTab(ids[(i + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length]);
        popup.querySelector('.badge.tab[aria-selected="true"]')?.focus();
      });
      brand.append(list);
    } else {
      brand.append(el("span", "brand-name", "Abseil"));
      if (badge) brand.append(el("span", "badge", badge));
    }
    const actions = el("div", "bar-actions");
    bar.append(brand, actions);
    return { bar, actions };
  }

  function toggle(label, title, onChange) {
    const lab = el("label", "toggle");
    lab.title = title;
    const input = el("input");
    input.type = "checkbox";
    input.addEventListener("change", () => onChange(input.checked));
    lab.append(input, el("span", null, label));
    return lab;
  }

  function footer(countText, total) {
    const foot = el("div", "foot");
    const all = el("button", "btn btn-primary", "Download all");
    all.type = "button";
    all.addEventListener("click", () => fakeDownloadAll(all, total));
    const actions = el("div", "foot-actions");
    actions.append(all);
    foot.append(el("span", "foot-count", countText), actions);
    return foot;
  }

  function fileRow({ name, ext, details, thumb, open }) {
    const row = el("div", "file");
    if (thumb) {
      const t = el("div", "thumb");
      const img = el("img");
      img.src = thumb;
      img.alt = "";
      img.loading = "lazy";
      t.append(img);
      row.append(t);
    }
    const meta = el("div", "file-meta");
    meta.append(el("div", "file-name", name));
    const sub = el("div", "file-sub");
    sub.append(el("span", "pill", ext));
    if (details) sub.append(el("span", null, details));
    meta.append(sub);
    row.append(meta);
    if (open) {
      const o = el("button", "btn btn-dl", "Open");
      o.type = "button";
      o.title = "Open in a new tab";
      o.addEventListener("click", () => window.open(open, "_blank", "noopener"));
      row.append(o);
    }
    const dl = el("button", "btn btn-dl", "Download");
    dl.type = "button";
    dl.addEventListener("click", () => fakeDownload(dl));
    row.append(dl);
    return row;
  }

  // A card that opens and closes: the name is the button, and the header and preview toggle too.
  // Links and buttons inside the header don't toggle it. Closed at first.
  function collapsible(group, name, areas, files) {
    name.classList.add("fam-toggle");
    const apply = () => {
      files.hidden = !group.open;
      name.setAttribute("aria-expanded", String(!!group.open));
    };
    for (const area of areas) {
      area.classList.add("card-toggle");
      area.addEventListener("click", (e) => {
        if (e.target.closest("a, .btn")) return;
        group.open = !group.open;
        apply();
      });
    }
    apply();
  }

  // ---- Fonts ----
  const FAMILIES = [
    {
      name: "Calibre",
      css: '"Calibre"',
      used: true,
      origin: "self-hosted",
      files: [
        { name: "Calibre-300.woff2", ext: "WOFF2", details: "300 · 27.3 KB" },
        { name: "Calibre-800.woff2", ext: "WOFF2", details: "800 · 28.5 KB" },
        { name: "Calibre-900.woff2", ext: "WOFF2", details: "900 · 26.1 KB" },
      ],
    },
    {
      name: "Instrument Serif",
      css: '"Instrument Serif"',
      used: true,
      google: true,
      origin: "Google",
      files: [
        { name: "instrument-serif-latin-400-normal.woff2", ext: "WOFF2", details: "400" },
        { name: "instrument-serif-latin-400-italic.woff2", ext: "WOFF2", details: "italic" },
      ],
    },
    {
      // loaded by script with new FontFace(): named from its filename, so it is tagged "network"
      name: "Canela Deck",
      css: null,
      used: false,
      guessed: true,
      origin: "commercialtype.com",
      files: [{ name: "CanelaDeck-Bold-Web.woff2", ext: "WOFF2", details: "700 · 35.5 KB" }],
    },
    {
      name: "Field Mono",
      css: null, // declared but never used, so there's nothing to preview
      used: false,
      origin: "self-hosted",
      files: [{ name: "FieldMono-Regular.woff", ext: "WOFF", details: "400" }],
    },
  ];

  function fontCard(fam) {
    const card = el("div", "card");
    const head = el("div", "card-head");
    const name = el("button", "fam", fam.name);
    name.type = "button";
    const tags = el("div", "tags");
    if (fam.google) {
      const g = el("a", "tag google", "Google");
      g.href = "https://fonts.google.com/specimen/Instrument+Serif";
      g.target = "_blank";
      g.rel = "noopener";
      g.title = "Google Fonts — open the specimen page";
      tags.append(g);
    }
    const tag = el("span", "tag" + (fam.used ? " used" : ""), fam.used ? "used" : fam.guessed ? "network" : "declared");
    if (fam.guessed) tag.title = "Seen on the network only. The name comes from the filename.";
    tags.append(tag);
    const famBtn = el("button", "btn btn-dl btn-fam");
    famBtn.type = "button";
    if (fam.files.length > 1) {
      famBtn.textContent = "Download all";
      famBtn.title = `Download all ${fam.files.length} files of ${fam.name}`;
      famBtn.addEventListener("click", () => fakeDownload(famBtn, `Saved ${fam.files.length}`));
    } else {
      famBtn.textContent = "Download";
      famBtn.title = `Download ${fam.name}`;
      famBtn.addEventListener("click", () => fakeDownload(famBtn));
    }
    tags.append(famBtn);
    head.append(name, tags);

    const preview = el("div", "preview", PREVIEW_TEXT);
    if (fam.css) {
      preview.style.fontFamily = `${fam.css}, var(--sans)`;
      document.fonts
        .load(`22px ${fam.css}`)
        .then((f) => f.length && preview.classList.add("loaded"))
        .catch(() => {});
    }
    const files = el("div", "files");
    fam.files.forEach((f) => files.append(fileRow(f)));
    card.append(head, preview, files);
    collapsible(fam, name, [head, preview], files);
    return card;
  }

  function fontsPane(usedOnly) {
    const fams = FAMILIES.filter((f) => !usedOnly || f.used);
    const files = fams.reduce((n, f) => n + f.files.length, 0);
    const origins = new Map();
    fams.forEach((f) => origins.set(f.origin, (origins.get(f.origin) || 0) + 1));
    const originText = [...origins].map(([o, n]) => `<b>${n}</b> ${o}`).join(", ");
    return {
      summary:
        `<b>${fams.length}</b> ${plural(fams.length, "family", "families")} · <b>${files}</b> ${plural(files, "file")}` +
        (originText ? ` · ${originText}` : ""),
      cards: fams.map(fontCard),
      foot: footer(plural(files, "file"), files),
    };
  }

  // ---- Images (thumbnails are generated SVGs, opened as blob URLs) ----
  const svgUrl = (w, h, body) =>
    URL.createObjectURL(
      new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`], {
        type: "image/svg+xml",
      })
    );
  const ART = {
    hero: svgUrl(160, 107, '<rect width="160" height="107" fill="#95b9ac"/><circle cx="104" cy="44" r="26" fill="#f06543"/><path d="M0 107 L52 40 L84 76 L108 58 L160 107Z" fill="#005a58"/>'),
    rope: svgUrl(120, 120, '<rect width="120" height="120" fill="#ffede8"/><path d="M20 10 C90 30 30 60 100 110" stroke="#f06543" stroke-width="10" fill="none" stroke-linecap="round"/>'),
    map: svgUrl(150, 100, '<rect width="150" height="100" fill="#d9f5f4"/><path d="M10 80 Q40 20 75 50 T140 20" stroke="#005a58" stroke-width="4" fill="none" stroke-dasharray="8 6"/><circle cx="140" cy="20" r="6" fill="#f06543"/>'),
    grain: svgUrl(64, 64, '<rect width="64" height="64" fill="#e2e2e2"/><g fill="#000" opacity=".15"><circle cx="8" cy="12" r="1.5"/><circle cx="40" cy="6" r="1.5"/><circle cx="22" cy="34" r="1.5"/><circle cx="54" cy="44" r="1.5"/><circle cx="12" cy="56" r="1.5"/><circle cx="36" cy="52" r="1.5"/></g>'),
    og: svgUrl(120, 63, '<rect width="120" height="63" fill="#000"/><circle cx="96" cy="31" r="18" fill="#f06543"/><rect x="12" y="22" width="56" height="7" fill="#fff"/><rect x="12" y="35" width="38" height="5" fill="#fff" opacity=".5"/>'),
  };
  const IMAGES = [
    { group: "img", name: "hero-rappel.avif", ext: "AVIF", w: 1600, h: 1067, size: "184 KB", thumb: ART.hero },
    { group: "img", name: "logo.svg", ext: "SVG", w: 400, h: 345, size: "1.7 KB", thumb: "assets/logo.svg" },
    { group: "img", name: "rope-detail.png", ext: "PNG", w: 640, h: 640, size: "92 KB", thumb: ART.rope },
    { group: "img", name: "route-map.webp", ext: "WEBP", w: 1200, h: 800, size: "141 KB", thumb: ART.map },
    { group: "css", name: "grain.png", ext: "PNG", w: 48, h: 48, size: "1.1 KB", thumb: ART.grain },
    { group: "meta", name: "favicon.svg", ext: "SVG", w: 32, h: 32, size: "1.7 KB", thumb: "assets/icon.svg" },
    { group: "meta", name: "og-image.jpg", ext: "JPG", w: 1200, h: 630, size: "76 KB", thumb: ART.og },
  ];
  const GROUPS = [
    { kind: "img", title: "Images", tag: "img" },
    { kind: "css", title: "Backgrounds", tag: "css" },
    { kind: "meta", title: "Icons & previews", tag: "meta" },
  ];

  function imagesPane(hideSmall) {
    const recs = IMAGES.filter((r) => !hideSmall || (r.w >= SMALL_PX && r.h >= SMALL_PX));
    const groups = GROUPS.filter((g) => recs.some((r) => r.group === g.kind));
    const cards = groups.map((g) => {
      const items = recs.filter((r) => r.group === g.kind);
      const card = el("div", "card");
      const head = el("div", "card-head");
      head.append(el("div", "fam", g.title));
      const tags = el("div", "tags");
      tags.append(el("span", "tag" + (g.kind === "img" ? " used" : ""), `${items.length} · ${g.tag}`));
      head.append(tags);
      const list = el("div", "files");
      items.forEach((r) =>
        list.append(
          fileRow({
            name: r.name,
            ext: r.ext,
            details: `${r.w}×${r.h} · ${r.size}`,
            thumb: r.thumb,
            open: r.thumb,
          })
        )
      );
      card.append(head, list);
      return card;
    });
    return {
      summary: `<b>${recs.length}</b> images · <b>${groups.length}</b> ${groups.length === 1 ? "source" : "sources"}`,
      cards,
      foot: footer(`${recs.length} images`, recs.length),
    };
  }

  // ---- Colors ----
  const COLORS = {
    page: [
      { hex: "#1a1a1a", names: ["--ink"], roles: ["text", "heading"], uses: 31 },
      { hex: "#f06543", names: ["--accent", "--red-500"], roles: ["background", "button", "link"], uses: 23 },
      { hex: "#005a58", names: ["--teal-700"], roles: ["text", "border"], uses: 9 },
      { hex: "#ffffff", names: [], roles: ["background"], uses: 11 },
      { hex: "#ffede8", names: [], roles: ["background"], uses: 6 },
      { hex: "#95b9ac", names: [], roles: ["background"], uses: 4 },
    ],
    stylesheet: [
      { hex: "#d9f5f4", names: [], roles: ["background"], uses: 2 },
      { hex: "#e2e2e2", names: ["--grey-200"], roles: ["border"], uses: 3 },
      { hex: "#8ab4f8", names: [], roles: ["color"], uses: 1 },
    ],
  };

  function colorRow(row, used) {
    const r = el("div", "file");
    const swatch = el("div", "swatch");
    swatch.style.backgroundColor = row.hex;
    const meta = el("div", "file-meta");
    const nm = el("div", "file-name", row.hex);
    if (row.names.length) {
      nm.append(el("span", "co-var", row.names[0] + (row.names.length > 1 ? ` +${row.names.length - 1}` : "")));
      nm.title = row.names.join("\n");
    }
    const more = row.roles.length - 3;
    const roles = row.roles.slice(0, 3).join(", ") + (more > 0 ? ` +${more}` : "");
    const uses = used ? plural(row.uses, "use") : plural(row.uses, "declaration");
    meta.append(nm, el("div", "file-sub", [roles, uses].join(" · ")));
    const copy = el("button", "btn btn-dl", "Copy");
    copy.type = "button";
    copy.setAttribute("aria-label", `Copy ${row.hex}`);
    copy.addEventListener("click", () => fakeCopy(copy));
    r.append(swatch, meta, copy);
    return r;
  }

  function colorCard(title, rows, used) {
    const card = el("div", "card");
    const head = el("div", "card-head");
    const tags = el("div", "tags");
    tags.append(el("span", "tag" + (used ? " used" : ""), String(rows.length)));
    head.append(el("div", "fam", title), tags);
    const files = el("div", "files");
    rows.forEach((r) => files.append(colorRow(r, used)));
    card.append(head, files);
    return card;
  }

  // Export menu: opens upward from the footer button, as in modules/colors/view.js.
  function colorsFoot(total) {
    const foot = el("div", "foot");
    const actions = el("div", "foot-actions");
    const wrap = el("div", "menu-wrap");
    const exp = el("button", "btn btn-primary", "Export");
    exp.type = "button";
    exp.setAttribute("aria-haspopup", "menu");
    exp.setAttribute("aria-expanded", "false");
    const menu = el("div", "menu");
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    const items = [
      el("button", "menu-item", "Figma swatches (.svg)"),
      el("button", "menu-item", "CSS variables (.css)"),
    ];
    items.forEach((item) => {
      item.type = "button";
      item.setAttribute("role", "menuitem");
      item.addEventListener("click", () => {
        setOpen(false);
        fakeDownload(exp);
      });
    });
    menu.append(...items);
    wrap.append(exp, menu);
    actions.append(wrap);

    const setOpen = (open) => {
      menu.hidden = !open;
      exp.setAttribute("aria-expanded", String(open));
      if (open) items[0].focus();
    };
    exp.addEventListener("click", () => setOpen(menu.hidden));
    wrap.addEventListener("keydown", (e) => {
      if (menu.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        exp.focus();
      }
    });
    wrap.addEventListener("focusout", (e) => {
      if (!wrap.contains(e.relatedTarget)) setOpen(false);
    });
    foot.append(el("span", "foot-count", plural(total, "color")), actions);
    return foot;
  }

  function colorsPane(usedOnly) {
    const groups = [{ title: "On the page", rows: COLORS.page, used: true }];
    if (!usedOnly) groups.push({ title: "Only in the stylesheet", rows: COLORS.stylesheet, used: false });
    const total = groups.reduce((n, g) => n + g.rows.length, 0);
    return {
      summary:
        `<b>${COLORS.page.length}</b> on the page` +
        (usedOnly ? "" : ` · <b>${COLORS.stylesheet.length}</b> only in the stylesheet`),
      cards: groups.map((g) => colorCard(g.title, g.rows, g.used)),
      foot: colorsFoot(total),
    };
  }

  // ---- Gallery downloaders (Pinterest, Behance) ----
  function galleryPane({ title, sub, startLabel, collecting, total, idle }) {
    const view = el("div", "view");
    const gal = el("div", "gal");
    const hero = el("div", "gal-hero card");
    hero.append(el("div", "gal-hero-title", title), el("div", "gal-hero-sub", sub));
    const actions = el("div", "gal-actions");
    const start = el("button", "btn btn-primary gal-btn", startLabel);
    const reveal = el("button", "btn gal-btn", REVEAL_LABEL);
    const stop = el("button", "btn gal-btn", "Stop");
    [start, reveal, stop].forEach((b) => (b.type = "button"));
    reveal.hidden = stop.hidden = true;
    actions.append(start, reveal, stop);
    const status = el("div", "gal-status", idle);
    status.setAttribute("role", "status");
    gal.append(hero, actions, status);
    view.append(gal);

    let done = 0;
    let running = false;
    const setBusy = (busy) => {
      running = busy;
      start.disabled = busy;
      start.textContent = busy ? "Working…" : startLabel;
      stop.hidden = !busy;
      status.classList.toggle("busy", busy);
    };

    start.addEventListener("click", () => {
      clearTimers();
      done = 0;
      reveal.hidden = true;
      status.classList.remove("done");
      status.textContent = "Starting… keep this tab open.";
      setBusy(true);
      let found = 0;
      const scroll = () => {
        found = Math.min(total, found + 6 + Math.floor(Math.random() * 10));
        status.textContent = `${collecting} ${found} found.`;
        if (found < total) later(scroll, 180);
        else later(download, 300);
      };
      const download = () => {
        done = Math.min(total, done + 3 + Math.floor(Math.random() * 4));
        status.textContent = `Downloading… ${done}/${total}`;
        if (done < total) return later(download, 120);
        setBusy(false);
        status.textContent = `Done — ${done}/${total} images.`;
        status.classList.add("done");
        reveal.hidden = false;
      };
      later(scroll, 500);
    });

    stop.addEventListener("click", () => {
      if (!running) return;
      clearTimers();
      setBusy(false);
      status.textContent = done ? `Stopped after queueing ${done} files.` : "Stopped.";
    });

    reveal.addEventListener("click", () => {
      reveal.textContent = "Opened your Downloads folder (in the real thing)";
      later(() => (reveal.textContent = REVEAL_LABEL), 2200);
    });
    return view;
  }

  // ---- Screenshot (any web page) ----
  function screenshotName(url, date = new Date()) {
    const host = url.split("/")[0].replace(/^www\./, "");
    const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(
      date.getHours()
    )}${pad(date.getMinutes())}`;
    return `${host}-${stamp}.png`;
  }

  function screenshotPane(url) {
    const name = screenshotName(url);
    const view = el("div", "view");
    const gal = el("div", "gal");
    const hero = el("div", "gal-hero card");
    hero.append(el("div", "gal-hero-title", "Screenshot"));
    const sub = el("div", "gal-hero-sub", "Save this page as a PNG, named after the site and the time: ");
    sub.append(el("span", "ss-name", name));
    hero.append(sub);

    const actions = el("div", "gal-actions");
    const visible = el("button", "btn btn-primary gal-btn", "Visible area");
    const full = el("button", "btn gal-btn", "Full page");
    const reveal = el("button", "btn gal-btn", REVEAL_LABEL);
    [visible, full, reveal].forEach((b) => (b.type = "button"));
    reveal.hidden = true;
    actions.append(visible, full, reveal);

    const status = el("div", "gal-status");
    status.setAttribute("role", "status");
    gal.append(hero, actions, status);
    view.append(gal);

    const setStatus = (text, kind = "") => {
      status.textContent = text;
      status.className = "gal-status" + (kind ? ` ${kind}` : "");
    };
    const setBusy = (busy) => {
      visible.disabled = busy;
      full.disabled = busy;
      if (busy) reveal.hidden = true;
    };
    const finish = () => {
      setBusy(false);
      setStatus(`Saved ${name}`, "done");
      reveal.hidden = false;
    };

    visible.addEventListener("click", () => {
      clearTimers();
      setBusy(true);
      setStatus("Capturing…", "busy");
      later(finish, 500);
    });

    full.addEventListener("click", () => {
      clearTimers();
      setBusy(true);
      const screens = 4;
      let n = 0;
      const step = () => {
        n += 1;
        if (n <= screens) {
          setStatus(`Scrolling the page… ${n} of ${screens}`, "busy");
          later(step, 350);
        } else {
          setStatus("Stitching the screens together…", "busy");
          later(finish, 600);
        }
      };
      step();
    });

    reveal.addEventListener("click", () => {
      reveal.textContent = "Opened your Downloads folder (in the real thing)";
      later(() => (reveal.textContent = REVEAL_LABEL), 2200);
    });
    return view;
  }

  // ---- mounting ----
  function mountWeb() {
    const { bar, actions } = header({
      tabs: WEB_TABS,
      current: pageTab,
      onTab: (id) => {
        pageTab = id;
        render(currentCtx);
      },
    });

    if (pageTab === "screenshot") {
      popup.append(bar, screenshotPane(CONTEXTS.web.url));
      return;
    }

    const tool = PAGE_TOOLS[pageTab];
    const view = el("div", "view");
    const sumText = el("span");
    const sum = el("div", "summary");
    const tog = toggle(tool.toggle.label, tool.toggle.title, (on) => fill(on));
    if (tool.toggle.where === "summary") {
      sum.classList.add("summary-row");
      sum.append(sumText, tog);
    } else {
      sum.append(sumText);
      actions.append(tog);
    }

    // The summary and its switch stay put; only the list and footer are rebuilt.
    const fill = (on) => {
      const out = tool.build(on);
      sumText.innerHTML = out.summary;
      const list = el("div", "list");
      list.append(...out.cards);
      view.replaceChildren(sum, list, out.foot);
    };
    fill(false);
    popup.append(bar, view);
  }

  function mountGallery(ctx, g) {
    popup.classList.add("is-compact");
    const { bar } = header({
      tabs: [
        { id: "tool", label: g.badge },
        { id: "screenshot", label: "Screenshot" },
      ],
      current: galleryTab,
      onTab: (id) => {
        galleryTab = id;
        render(ctx);
      },
    });
    popup.append(bar, galleryTab === "screenshot" ? screenshotPane(CONTEXTS[ctx].url) : galleryPane(g));
  }

  function mountBrowserPage() {
    popup.classList.add("is-compact");
    const { bar } = header({});
    const view = el("div", "view");
    const s = el("div", "status");
    s.innerHTML = "Abseil can’t read browser pages.<br>Open a normal website and try again.";
    view.append(s);
    popup.append(bar, view);
  }

  // ---- page skeletons behind the popup ----
  function skeleton(ctx) {
    const sk = (cls, style) => `<div class="sk ${cls}"${style ? ` style="${style}"` : ""}></div>`;
    if (ctx === "web") {
      return (
        `<div style="width:56%">${sk("sk-title")}${sk("sk-hero")}</div>` +
        `<div class="sk-cols"><div>${sk("sk-line")}${sk("sk-line")}${sk("sk-line", "width:70%")}</div>` +
        `<div>${sk("sk-line")}${sk("sk-line", "width:85%")}</div></div>`
      );
    }
    if (ctx === "pinterest") {
      const hs = [180, 240, 150, 210, 260, 170, 220, 140, 250, 190, 160, 230, 200, 150, 240, 210, 170, 250, 140, 220, 190, 260, 160, 200];
      return `<div class="sk-masonry">${hs.map((h) => sk("sk-pin", `height:${h}px`)).join("")}</div>`;
    }
    if (ctx === "behance") {
      return `<div class="sk-stack">${sk("sk-title", "width:70%")}${[300, 200, 260]
        .map((h) => sk("sk-shot", `height:${h}px`))
        .join("")}</div>`;
    }
    return `<div class="sk-ext">${sk("sk-title", "grid-column:1/-1;width:50%")}${Array(4)
      .fill(sk("sk-extcard"))
      .join("")}</div>`;
  }

  // ---- context switching ----
  function render(ctx) {
    clearTimers();
    popup.replaceChildren();
    popup.classList.remove("is-compact");
    if (ctx === "web") mountWeb();
    else if (GALLERIES[ctx]) mountGallery(ctx, GALLERIES[ctx]);
    else mountBrowserPage();
  }

  function setContext(ctx) {
    if (!CONTEXTS[ctx]) return;
    currentCtx = ctx;
    galleryTab = "tool";
    ctxButtons.forEach((b) => {
      const on = b.dataset.ctx === ctx;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    browser.dataset.ctx = ctx;
    urlEl.textContent = CONTEXTS[ctx].url;
    pageEl.innerHTML = skeleton(ctx);
    render(ctx);
  }

  ctxButtons.forEach((b) => b.addEventListener("click", () => setContext(b.dataset.ctx)));
  document.querySelector(".ctx-switch").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = ctxButtons.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const next = ctxButtons[(i + (e.key === "ArrowRight" ? 1 : ctxButtons.length - 1)) % ctxButtons.length];
    setContext(next.dataset.ctx);
    next.focus();
  });

  // "Try it in the demo" links in the tools section
  document.querySelectorAll("[data-try]").forEach((b) =>
    b.addEventListener("click", () => {
      const [ctx, tab] = b.dataset.try.split(":");
      if (tab && ctx === "web") pageTab = tab;
      setContext(ctx); // resets galleryTab, so a gallery tab is set afterwards
      if (tab && ctx !== "web") {
        galleryTab = tab;
        render(ctx);
      }
      document.getElementById("demo").scrollIntoView({ block: "start" });
    })
  );

  setContext("web");
})();
