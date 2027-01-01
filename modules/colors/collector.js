// Abseil · Colors — page collector.
// Injected with executeScript({ files: ['modules/stylesheets.js', 'modules/colors/collector.js'] });
// the first file provides the shared stylesheet reader.
// Runs in the extension's isolated world, in every reachable frame, and RETURNS a data
// object (executeScript awaits the promise of the trailing IIFE).
//
// It reports raw CSS values only; convert.js turns them into hex, merges and sorts them:
//   used      { role, value, count }  computed colors of visible elements
//   declared  { role, value, count }  color properties in the CSS, var()s left in place
//   vars      { name, value }         custom properties
(async () => {
  "use strict";

  const { readStylesheets } = globalThis.__abseilStylesheets;
  const MAX_ELEMENTS = 25000; // safety cap for pathological pages, as in Fonts

  const result = { ok: true, frameUrl: location.href, used: [], declared: [], vars: [] };

  // Tracking pixels and hidden iframes have pages of their own, but nobody sees them.
  if (window.top !== window.self && (innerWidth < 2 || innerHeight < 2)) return result;

  // Colors inside image files don't count, and data: URLs can be huge.
  const URL_RE = /url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)/gi;
  const clean = (value) => (/url\(/i.test(value) ? value.replace(URL_RE, "none") : value).trim();

  const counter = () => {
    const map = new Map();
    return {
      add(role, value) {
        const key = `${role}|${value}`;
        const e = map.get(key);
        if (e) e.count++;
        else map.set(key, { role, value, count: 1 });
      },
      list: () => Array.from(map.values()),
    };
  };
  const used = counter();
  const declared = counter();

  // ---- 1. What visible elements actually look like ------------------------
  const SIDES = ["Top", "Right", "Bottom", "Left"];
  const SHAPES = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan"]);
  const TEXT_FIELDS = new Set(["input", "textarea", "select"]);
  const INVISIBLE = /^(?:transparent|rgba\(\d+, \d+, \d+, 0\))$/;

  const hasOwnText = (el) => {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) return true;
    return false;
  };

  // Each element counts once per role and color.
  const readStyle = (cs, { text, shape = false }) => {
    const seen = new Set();
    const add = (role, value) => {
      const v = clean(value || "");
      if (!v || v === "none" || INVISIBLE.test(v) || seen.has(`${role}|${v}`)) return;
      seen.add(`${role}|${v}`);
      used.add(role, v);
    };
    // text-fill-color is what's painted; it follows `color` unless set
    if (text) {
      add("text", cs.webkitTextFillColor || cs.color);
      if (cs.textShadow !== "none") add("shadow", cs.textShadow);
      if (cs.textDecorationLine !== "none" && cs.textDecorationColor !== cs.color) add("underline", cs.textDecorationColor);
    }
    if (shape) {
      add("fill", cs.fill);
      if (parseFloat(cs.strokeWidth) > 0) add("stroke", cs.stroke);
      return;
    }
    add("background", cs.backgroundColor);
    if (cs.backgroundImage !== "none") add("gradient", cs.backgroundImage);
    for (const side of SIDES) {
      if (parseFloat(cs[`border${side}Width`]) > 0) add("border", cs[`border${side}Color`]);
    }
    if (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) add("outline", cs.outlineColor);
    if (cs.boxShadow !== "none") add("shadow", cs.boxShadow);
    if (cs.filter !== "none") add("shadow", cs.filter);
    if (cs.accentColor !== "auto") add("accent", cs.accentColor);
  };

  // Open shadow roots (web components) hold elements and stylesheets of their own.
  const roots = [document];
  const styled = []; // elements with a style="" attribute
  let count = 0;
  for (let i = 0; i < roots.length; i++) {
    for (const el of roots[i].querySelectorAll("*")) {
      if (count++ >= MAX_ELEMENTS) break;
      if (el.shadowRoot) roots.push(el.shadowRoot);
      if (el.hasAttribute("style")) styled.push(el);
      try {
        const tag = el.localName;
        if (tag === "stop") {
          // gradient stops have no box; they show if their <svg> does
          if (el.ownerSVGElement && el.ownerSVGElement.checkVisibility()) used.add("gradient", getComputedStyle(el).stopColor);
          continue;
        }
        if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
        const svg = el.namespaceURI === "http://www.w3.org/2000/svg" && tag !== "svg";
        const cs = getComputedStyle(el);
        if (svg) {
          if (SHAPES.has(tag)) readStyle(cs, { text: false, shape: true });
          continue;
        }
        readStyle(cs, { text: TEXT_FIELDS.has(tag) || hasOwnText(el) });
        for (const pseudo of ["::before", "::after"]) {
          const ps = getComputedStyle(el, pseudo);
          if (ps.content === "none" || ps.content === "normal" || ps.display === "none") continue;
          readStyle(ps, { text: /[^\s"]/.test(clean(ps.content).replace(/^none$/, "")) });
        }
      } catch {
        /* skip an element that can't be read */
      }
    }
  }

  // ---- 2. Everything the CSS declares --------------------------------------
  const ROLES = [
    [/^(?:color|-webkit-text-fill-color|text-emphasis-color)$/, "text"],
    [/^background-color$/, "background"],
    [/^(?:background-image|border-image-source|mask-image|-webkit-mask-image)$/, "gradient"],
    [/^(?:border-.*color|column-rule-color)$/, "border"],
    [/^outline-color$/, "outline"],
    [/^(?:box-shadow|text-shadow|filter|backdrop-filter|flood-color)$/, "shadow"],
    [/^fill$/, "fill"],
    [/^(?:stroke|-webkit-text-stroke-color)$/, "stroke"],
    [/^stop-color$/, "gradient"],
    [/^text-decoration-color$/, "underline"],
    [/^caret-color$/, "caret"],
    [/^accent-color$/, "accent"],
    [/^scrollbar-color$/, "scrollbar"],
  ];
  const roleCache = new Map();
  const roleOf = (prop) => {
    if (!roleCache.has(prop)) roleCache.set(prop, (ROLES.find(([re]) => re.test(prop)) || [])[1] || "");
    return roleCache.get(prop);
  };
  // `background: var(--x)` leaves its longhands empty; the value is only on the shorthand.
  const SHORTHANDS = [
    ["background", "background"],
    ["border", "border"],
    ["border-color", "border"],
    ["border-top", "border"],
    ["border-right", "border"],
    ["border-bottom", "border"],
    ["border-left", "border"],
    ["border-block", "border"],
    ["border-inline", "border"],
    ["border-block-start", "border"],
    ["border-block-end", "border"],
    ["border-inline-start", "border"],
    ["border-inline-end", "border"],
    ["border-block-color", "border"],
    ["border-inline-color", "border"],
    ["border-image", "gradient"],
    ["column-rule", "border"],
    ["outline", "outline"],
    ["text-decoration", "underline"],
    ["-webkit-text-stroke", "stroke"],
    ["text-emphasis", "text"],
    ["mask", "gradient"],
  ];

  const seenVars = new Set();
  const addVar = (name, value) => {
    const v = clean(value);
    const key = `${name}|${v}`;
    if (!v || seenVars.has(key)) return;
    seenVars.add(key);
    result.vars.push({ name, value: v });
  };

  const readDeclarations = (style) => {
    // A variable set in the same rule wins: Tailwind's `--tw-bg-opacity: 1; background-color:
    // rgb(255 0 0 / var(--tw-bg-opacity))` must not pick up other rules' opacities.
    const local = (value) =>
      value.replace(/var\(\s*(--[^\s,()]+)\s*(?:,[^()]*)?\)/g, (all, name) => style.getPropertyValue(name).trim() || all);
    const declare = (role, value) => {
      const v = clean(/var\(/i.test(value) ? local(value) : value);
      if (v && v !== "none") declared.add(role, v);
    };
    let pending = false;
    const seen = new Set(); // the four border sides usually share one color
    for (let i = 0; i < style.length; i++) {
      const prop = style.item(i); // not style[i]: @position-try styles only support item()
      if (prop.startsWith("--")) {
        addVar(prop, style.getPropertyValue(prop));
        continue;
      }
      const role = roleOf(prop);
      if (!role) continue;
      const value = style.getPropertyValue(prop);
      if (!value) pending = true;
      else if (!seen.has(`${role}|${value}`)) {
        seen.add(`${role}|${value}`);
        declare(role, value);
      }
    }
    if (!pending) return;
    for (const [prop, role] of SHORTHANDS) {
      const value = style.getPropertyValue(prop);
      if (/var\(/i.test(value)) declare(role, value);
    }
  };

  const sheets = roots.flatMap((root) => [...(root.styleSheets || []), ...(root.adoptedStyleSheets || [])]);
  await readStylesheets((rule) => {
    try {
      if (rule.style) readDeclarations(rule.style);
      // @property --x { syntax: "<color>"; initial-value: red }
      else if (rule.initialValue && String(rule.name).startsWith("--")) addVar(rule.name, rule.initialValue);
    } catch {
      /* one unusual rule must not cost us the whole page */
    }
  }, sheets);
  for (const el of styled) if (el.style) readDeclarations(el.style);

  result.used = used.list();
  result.declared = declared.list();
  return result;
})();
