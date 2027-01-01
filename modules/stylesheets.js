// Abseil — stylesheet reader, shared by the page collectors (Fonts, Colors).
//
// Injected right before a collector:
//   executeScript({ files: ["modules/stylesheets.js", "modules/fonts/collector.js"] })
// Both files run in the same isolated world, so the collector picks the reader up from
// globalThis.__abseilStylesheets. executeScript returns the LAST file's value, which is
// the collector's. This file can be injected again for the next tab; it just redefines it.
(() => {
  "use strict";

  const resolveUrl = (url, base) => {
    try {
      return new URL(url, base || document.baseURI).href;
    } catch {
      return url;
    }
  };

  // Calls onRule(rule, base) for every CSS rule in the given sheets: nested groups
  // (@media, @supports, @layer, @container, nested style rules), @imports, and
  // cross-origin sheets whose cssRules are locked but whose text can be fetched.
  // `base` is the URL that relative url()s in the rule resolve against.
  async function readStylesheets(onRule, sheets = Array.from(document.styleSheets)) {
    // Cross-origin sheets (e.g. fonts.googleapis.com) whose cssRules can't be read.
    const unreadableSheets = new Set();

    const walkRules = (ruleList, sheetBase) => {
      if (!ruleList) return;
      for (const rule of ruleList) {
        if (rule.styleSheet) {
          // CSSImportRule (@import url(...)). The imported sheet is NOT listed in
          // document.styleSheets — it hangs off rule.styleSheet. Cross-origin imports
          // throw on cssRules access and are fetched below.
          try {
            walkRules(rule.styleSheet.cssRules, rule.styleSheet.href || sheetBase);
          } catch {
            const href = rule.styleSheet.href || (rule.href && resolveUrl(rule.href, sheetBase));
            if (href) unreadableSheets.add(href);
          }
          continue;
        }
        onRule(rule, sheetBase);
        if (rule.cssRules) walkRules(rule.cssRules, sheetBase);
      }
    };

    for (const sheet of sheets) {
      let rules = null;
      try {
        rules = sheet.cssRules; // throws for cross-origin sheets without CORS
      } catch {
        rules = null;
        if (sheet.href) unreadableSheets.add(sheet.href);
      }
      walkRules(rules, sheet.href || document.baseURI);
    }

    // Font CDNs (Google Fonts, Typekit, Bunny…) send Access-Control-Allow-Origin: *,
    // so the CSS text is fetchable even though cssRules is locked. It is usually a
    // cache hit. A constructed sheet drops @import, so imports are followed by hand
    // (depth-limited).
    const IMPORT_RE = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?/gi;
    const fetchedSheets = new Set();
    const fetchSheet = async (href, depth) => {
      if (depth > 3 || fetchedSheets.has(href) || !/^https?:/i.test(href)) return;
      fetchedSheets.add(href);
      let text;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4000);
        const res = await fetch(href, { signal: ctrl.signal, credentials: "omit" });
        clearTimeout(timer);
        if (!res.ok) return;
        text = await res.text();
      } catch {
        return; // no CORS headers / network error — the sheet stays unread
      }
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        walkRules(sheet.cssRules, href);
      } catch {
        /* unparseable */
      }
      const imports = [];
      for (const m of text.matchAll(IMPORT_RE)) imports.push(resolveUrl(m[1], href));
      await Promise.all(imports.map((u) => fetchSheet(u, depth + 1)));
    };
    await Promise.all(Array.from(unreadableSheets).map((href) => fetchSheet(href, 0)));
  }

  globalThis.__abseilStylesheets = { readStylesheets, resolveUrl };
})();
