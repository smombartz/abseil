// Abseil landing — live popup demo.
//
// Rebuilds the extension popup (same markup and class names as extension/popup.js
// and modules/*/view.js, styled by the scoped assets/popup-mock.css) and fakes the
// browser side: the page context, the font/image scan and the downloads. Nothing
// is actually downloaded.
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

  let pageTab = "fonts"; // remembered Fonts/Images tab, like abseil:pageTab
  let timers = []; // running fake jobs, cleared on context switch

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  // ---- fake download feedback (mirrors the view modules' button states) ----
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

  // ---- shell ----
  function header({ badge, tabs, onTab }) {
    const bar = el("header", "bar");
    const brand = el("div", "brand");
    const icon = el("img");
    icon.src = "assets/icon.svg";
    icon.alt = "";
    icon.width = icon.height = 22;
    brand.append(icon, el("span", "brand-name", "Abseil"));

    if (badge) brand.append(el("span", "badge", badge));
    if (tabs) {
      const list = el("div", "tabs");
      list.setAttribute("role", "tablist");
      list.setAttribute("aria-label", "Page tools");
      for (const t of tabs) {
        const b = el("button", "badge tab", t.label);
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", String(t.id === pageTab));
        b.tabIndex = t.id === pageTab ? 0 : -1;
        b.addEventListener("click", () => onTab(t.id));
        list.append(b);
      }
      list.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const next = pageTab === "fonts" ? "images" : "fonts";
        onTab(next);
        popup.querySelector('.badge.tab[aria-selected="true"]').focus();
      });
      brand.append(list);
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

  function listView({ summary, cards, footCount, total }) {
    const frag = document.createDocumentFragment();
    const sum = el("div", "summary");
    sum.innerHTML = summary;
    const list = el("div", "list");
    cards.forEach((c) => list.append(c));
    const foot = el("div", "foot");
    const all = el("button", "btn btn-primary", "Download all");
    all.type = "button";
    all.addEventListener("click", () => fakeDownloadAll(all, total));
    const fa = el("div", "foot-actions");
    fa.append(all);
    foot.append(el("span", "foot-count", footCount), fa);
    frag.append(sum, list, foot);
    return frag;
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
      name: "Field Mono",
      css: null, // declared but never used, so there's nothing to preview
      used: false,
      origin: "self-hosted",
      files: [{ name: "FieldMono-Regular.woff", ext: "WOFF", details: "400" }],
    },
  ];

  function fontsPane(usedOnly) {
    const fams = FAMILIES.filter((f) => !usedOnly || f.used);
    const files = fams.reduce((n, f) => n + f.files.length, 0);
    const origins = {};
    fams.forEach((f) => (origins[f.origin] = (origins[f.origin] || 0) + 1));
    const originText = Object.entries(origins)
      .map(([o, n]) => `<b>${n}</b> ${o}`)
      .join(" · ");

    const cards = fams.map((fam) => {
      const card = el("div", "card");
      const head = el("div", "card-head");
      head.append(el("div", "fam", fam.name));
      const tags = el("div", "tags");
      tags.append(el("span", "tag" + (fam.used ? " used" : ""), fam.used ? "used" : "declared"));
      if (fam.google) {
        const g = el("a", "tag google", "Google");
        g.href = "https://fonts.google.com/specimen/Instrument+Serif";
        g.target = "_blank";
        g.rel = "noopener";
        g.title = "Google Fonts — open the specimen page";
        tags.append(g);
      }
      if (fam.files.length > 1) {
        const b = el("button", "btn btn-dl btn-fam", "Download all");
        b.type = "button";
        b.title = `Download all ${fam.files.length} files of ${fam.name} into Fonts/${fam.name}/`;
        b.addEventListener("click", () => fakeDownload(b, `Saved ${fam.files.length}`));
        tags.append(b);
      }
      head.append(tags);
      const preview = el("div", "preview", PREVIEW_TEXT);
      if (fam.css) {
        preview.style.fontFamily = `${fam.css}, var(--sans)`;
        document.fonts
          .load(`22px ${fam.css}`)
          .then((f) => f.length && preview.classList.add("loaded"))
          .catch(() => {});
      }
      const list = el("div", "files");
      fam.files.forEach((f) => list.append(fileRow(f)));
      card.append(head, preview, list);
      return card;
    });

    return listView({
      summary:
        `<b>${fams.length}</b> ${fams.length === 1 ? "family" : "families"} · <b>${files}</b> files` +
        (originText ? ` · ${originText}` : ""),
      cards,
      footCount: `${files} files`,
      total: files,
    });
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
    return listView({
      summary: `<b>${recs.length}</b> images · <b>${groups.length}</b> sources`,
      cards,
      footCount: `${recs.length} images`,
      total: recs.length,
    });
  }

  // ---- Fonts / Images as header tabs ----
  function mountWeb() {
    const { bar, actions } = header({
      tabs: [
        { id: "fonts", label: "Fonts" },
        { id: "images", label: "Images" },
      ],
      onTab: (id) => {
        pageTab = id;
        render("web");
      },
    });
    const view = el("div", "view");
    const fill = (on) => {
      view.replaceChildren(pageTab === "fonts" ? fontsPane(on) : imagesPane(on));
    };
    actions.append(
      pageTab === "fonts"
        ? toggle("Used only", "Only show fonts that actually render on the page", fill)
        : toggle("Hide small", `Hide icons and images smaller than ${SMALL_PX}px`, fill)
    );
    fill(false);
    popup.append(bar, view);
  }

  // ---- Pinterest / Behance gallery downloaders ----
  function mountGallery({ badge, title, sub, startLabel, collecting, total, idle }) {
    popup.classList.add("is-compact");
    const { bar } = header({ badge });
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
    popup.append(bar, view);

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
    else if (ctx === "pinterest")
      mountGallery({
        badge: "Pinterest",
        title: "Pinterest board",
        sub: "Download every pin at full resolution. Avatars, UI images, and “more like this” suggestions are skipped.",
        startLabel: "Download this board",
        collecting: "Scrolling to load all pins…",
        total: 96,
        idle: "Open a Pinterest board, then hit download.",
      });
    else if (ctx === "behance")
      mountGallery({
        badge: "Behance",
        title: "Behance project",
        sub: "Download every image in this project at full resolution. Related projects, “more by” thumbnails, and avatars are skipped.",
        startLabel: "Download this project",
        collecting: "Scrolling to load all images…",
        total: 24,
        idle: "Open a Behance project, then hit download.",
      });
    else mountBrowserPage();
  }

  function setContext(ctx) {
    if (!CONTEXTS[ctx]) return;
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
      if (tab) pageTab = tab;
      setContext(ctx);
      document.getElementById("demo").scrollIntoView({ block: "start" });
    })
  );

  setContext("web");
})();
