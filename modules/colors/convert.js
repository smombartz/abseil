// Abseil · Colors — pure color logic: parse, merge, sort, and build the export files.
//
// No DOM or chrome.* in here, so it runs under Node too (tests/colors.test.mjs). The few
// functions only a browser can evaluate (color-mix(), relative colors…) go through an
// optional `resolve(cssColor) => cssColor | ""` that the view passes in.
"use strict";

// ---- parsing ----------------------------------------------------------------

const NAMED = Object.fromEntries(
  (
    "aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 " +
    "black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 " +
    "chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff " +
    "darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 " +
    "darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 " +
    "darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f " +
    "darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff dimgray:696969 dimgrey:696969 " +
    "dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc " +
    "ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 " +
    "honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa " +
    "lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff " +
    "lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 " +
    "lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 " +
    "lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 " +
    "mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 " +
    "mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 " +
    "mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 " +
    "olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 " +
    "paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f pink:ffc0cb plum:dda0dd " +
    "powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 " +
    "saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d silver:c0c0c0 " +
    "skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f steelblue:4682b4 " +
    "tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 white:ffffff " +
    "whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32"
  )
    .split(" ")
    .map((pair) => pair.split(":"))
);

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// r, g, b as 0–1 (clipped: a color outside sRGB gets the nearest ordinary hex).
function make(r, g, b, alpha = 1) {
  const byte = (n) => Math.round(clamp(n, 0, 1) * 255).toString(16).padStart(2, "0");
  return { hex: `#${byte(r)}${byte(g)}${byte(b)}`.toUpperCase(), alpha: Math.round(clamp(alpha, 0, 1) * 100) / 100 };
}

const NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(%|deg|grad|rad|turn)?$/i;
const TURN = { deg: 360, grad: 400, rad: 2 * Math.PI, turn: 1 };

// A channel as a number; `per` is what 100% stands for. NaN if it isn't a plain number.
function channel(token, per) {
  if (/^none$/i.test(token)) return 0;
  const m = NUM.exec(token);
  if (!m || (m[1] && m[1] !== "%")) return NaN;
  return m[1] ? (parseFloat(token) / 100) * per : parseFloat(token);
}

function hue(token) {
  if (/^none$/i.test(token)) return 0;
  const m = NUM.exec(token);
  if (!m || m[1] === "%") return NaN;
  const deg = (parseFloat(token) / TURN[(m[1] || "deg").toLowerCase()]) * 360;
  return ((deg % 360) + 360) % 360;
}

const gamma = (c) => (Math.abs(c) <= 0.0031308 ? 12.92 * c : Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055));
const linear = (c) => (Math.abs(c) <= 0.04045 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4);

function hslToRgb(h, s, l) {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

function hwbToRgb(h, w, b) {
  if (w + b >= 1) return Array(3).fill(w / (w + b));
  return hslToRgb(h, 1, 0.5).map((c) => c * (1 - w - b) + w);
}

function oklabToRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(gamma);
}

function labToRgb(L, a, b) {
  const fy = (L + 16) / 116;
  const inv = (f) => (f ** 3 > 216 / 24389 ? f ** 3 : (116 * f - 16) / (24389 / 27));
  // D50 white, then Bradford-adapted D50 -> linear sRGB
  const x = inv(fy + a / 500) * 0.9642956764;
  const y = inv(fy);
  const z = inv(fy - b / 200) * 0.8251046025;
  return [
    3.1341358529 * x - 1.6173863321 * y - 0.4906619460 * z,
    -0.9787954765 * x + 1.9162543773 * y + 0.0334428736 * z,
    0.0719553798 * x - 0.2289767598 * y + 1.4053860351 * z,
  ].map(gamma);
}

function p3ToRgb(r, g, b) {
  [r, g, b] = [r, g, b].map(linear);
  return [
    1.2249401763 * r - 0.2249401763 * g,
    -0.0420569547 * r + 1.0420569547 * g,
    -0.0196375546 * r - 0.0786360456 * g + 1.0982736001 * b,
  ].map(gamma);
}

const polar = (c, h) => [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];

const FUNCTIONS = {
  rgb: (t) => t.map((x) => channel(x, 255) / 255),
  hsl: ([h, s, l]) => hslToRgb(hue(h), clamp(channel(s, 100) / 100, 0, 1), channel(l, 100) / 100),
  hwb: ([h, w, b]) => hwbToRgb(hue(h), channel(w, 100) / 100, channel(b, 100) / 100),
  lab: ([l, a, b]) => labToRgb(channel(l, 100), channel(a, 125), channel(b, 125)),
  lch: ([l, c, h]) => labToRgb(channel(l, 100), ...polar(channel(c, 150), hue(h))),
  oklab: ([l, a, b]) => oklabToRgb(channel(l, 1), channel(a, 0.4), channel(b, 0.4)),
  oklch: ([l, c, h]) => oklabToRgb(channel(l, 1), ...polar(channel(c, 0.4), hue(h))),
};
const SPACES = {
  srgb: (...c) => c,
  "srgb-linear": (...c) => c.map(gamma),
  "display-p3": p3ToRgb,
};

// One plain CSS color -> { hex: "#RRGGBB", alpha: 0–1 }. null for anything else, including
// keywords (currentcolor, inherit, transparent) and colors with var() or calc() inside.
export function parseColor(text) {
  const s = String(text || "").trim().toLowerCase();
  if (Object.hasOwn(NAMED, s)) return { hex: `#${NAMED[s].toUpperCase()}`, alpha: 1 };

  if (s[0] === "#") {
    if (!/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return null;
    const full = s.length < 7 ? s.slice(1).replace(/./g, "$&$&") : s.slice(1);
    const [r, g, b, a = 255] = full.match(/../g).map((h) => parseInt(h, 16));
    return make(r / 255, g / 255, b / 255, a / 255);
  }

  const m = /^([a-z]+)\(([^()]*)\)$/.exec(s);
  if (!m) return null;
  let name = m[1].replace(/^(rgb|hsl)a$/, "$1");
  let tokens;
  let alpha = "1";
  if (m[2].includes(",")) {
    tokens = m[2].split(",").map((t) => t.trim());
    if (tokens.length === 4) alpha = tokens.pop();
  } else {
    const [main, a, extra] = m[2].split("/");
    if (extra !== undefined) return null;
    tokens = main.trim().split(/\s+/);
    if (a !== undefined) alpha = a.trim();
  }
  let toRgb;
  if (name === "color") {
    const space = tokens.shift();
    const convert = Object.hasOwn(SPACES, space) ? SPACES[space] : null;
    toRgb = convert && ((t) => convert(...t.map((x) => channel(x, 1))));
  } else {
    toRgb = Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : null;
  }
  if (!toRgb || tokens.length !== 3) return null;
  const rgb = toRgb(tokens);
  const a = channel(alpha, 1);
  return [...rgb, a].every(Number.isFinite) ? make(...rgb, a) : null;
}

// Index just past the ")" that closes the "(" at `open`, minding quoted strings.
function closeParen(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      for (i++; i < s.length && s[i] !== c; i++) if (s[i] === "\\") i++;
    } else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i + 1;
  }
  return s.length;
}

const PLAIN_FN = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i;
const BROWSER_FN = /^(?:color-mix|contrast-color|device-cmyk)$/i;

// Every visible color in a CSS value: [{ hex, alpha, whole }]. `whole` means the value is
// nothing but that color. `named: false` ignores names like "tan" unless they are the whole
// value or sit in a gradient (for custom properties, which can hold anything).
export function extractColors(value, { named = true, resolve = null } = {}) {
  const s = String(value || "").trim();
  const out = [];
  const push = (color, start, end) => {
    if (color && color.alpha > 0) out.push({ ...color, whole: start === 0 && end === s.length });
  };
  const TOKEN = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-z]+|-?[a-z_-][\w-]*|\d[\w.%]*/gi;
  let m;
  while ((m = TOKEN.exec(s))) {
    const start = m.index;
    const word = m[0];
    let end = TOKEN.lastIndex;
    if (word[0] === "#") {
      push(parseColor(word), start, end);
      continue;
    }
    if (!/^[a-z_-]/i.test(word)) continue;
    if (s[end] !== "(") {
      if (named || (start === 0 && end === s.length)) push(parseColor(word), start, end);
      continue;
    }
    const open = end;
    end = closeParen(s, open);
    TOKEN.lastIndex = end;
    if (/^url$/i.test(word)) continue;
    const call = s.slice(start, end);
    let color = PLAIN_FN.test(word) ? parseColor(call) : null;
    const isColorFn = PLAIN_FN.test(word) || BROWSER_FN.test(word);
    if (!color && isColorFn && resolve && !/var\(|currentcolor/i.test(call)) color = parseColor(resolve(call));
    if (color) {
      push(color, start, end);
      continue;
    }
    // gradients, drop-shadow(), light-dark()… or a color function nobody could evaluate
    const inner = extractColors(s.slice(open + 1, end - 1), {
      named: named || isColorFn || /gradient$|^light-dark$/i.test(word),
      resolve,
    });
    for (const c of inner) out.push({ ...c, whole: false });
  }
  return out;
}

// ---- merging ----------------------------------------------------------------

const MAX_VARIANTS = 32; // a variable can have many values (one per theme); don't explode

// Returns expand(value): the value with every var() replaced by what it can stand for,
// one string per combination. vars: Map of name -> list of raw values.
function varExpander(vars) {
  const done = new Map(); // name -> expanded values, so shared variables are worked out once
  const active = new Set(); // names being expanded right now; meeting one again is a cycle

  const valuesOf = (name) => {
    if (done.has(name)) return done.get(name);
    if (active.has(name)) return [];
    active.add(name);
    const out = Array.from(new Set(vars.get(name).flatMap(expand))).slice(0, MAX_VARIANTS);
    active.delete(name);
    done.set(name, out);
    return out;
  };

  function expand(value) {
    const m = /\bvar\(/i.exec(value);
    if (!m) return [value];
    const end = closeParen(value, m.index + 3);
    const inner = value.slice(m.index + 4, end - 1);
    const comma = inner.indexOf(",");
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const options = vars.has(name) ? valuesOf(name) : comma < 0 ? [] : expand(inner.slice(comma + 1).trim());
    const rests = options.length ? expand(value.slice(end)) : [];
    const out = new Set();
    for (const option of options) {
      for (const rest of rests) {
        out.add(value.slice(0, m.index) + option + rest);
        if (out.size >= MAX_VARIANTS) return Array.from(out);
      }
    }
    return Array.from(out);
  }
  return expand;
}

// hsl(var(--x)) or hsl(var(--x) / 0.5): the variable holds bare channels ("240 10% 4%").
const CHANNEL_VAR = /\b(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(\s*var\(\s*(--[^\s,()]+)\s*\)\s*(?:\/[^()]*(?:\([^()]*\)[^()]*)?)?\)/gi;

function addTo(map, { hex, alpha }, role, count) {
  let e = map.get(hex);
  if (!e) map.set(hex, (e = { uses: 0, roles: new Map(), alphas: new Set(), solid: false }));
  e.uses += count;
  e.roles.set(role, (e.roles.get(role) || 0) + count);
  if (alpha >= 1) e.solid = true;
  else e.alphas.add(Math.round(alpha * 100));
}

// frames: executeScript results of colors/collector.js, one per frame.
// Returns { page, stylesheet }, each a list of rows, most used first:
//   { hex, uses, roles, names, alphas, solid }
// alphas are the percentages its transparent versions are used at; solid is false when
// there are only transparent versions.
export function buildPalette(frames, { resolve = null } = {}) {
  const page = new Map();
  const sheet = new Map();
  const names = new Map(); // hex -> { direct: Set, alias: Set }
  const nameIt = (hex, name, kind) => {
    if (!names.has(hex)) names.set(hex, { direct: new Set(), alias: new Set() });
    names.get(hex)[kind].add(name);
  };
  const cache = new Map();
  const colorsIn = (value, named) => {
    const key = `${named}|${value}`;
    if (!cache.has(key)) cache.set(key, extractColors(value, { named, resolve }));
    return cache.get(key);
  };

  for (const f of frames || []) {
    const r = f && f.result;
    if (!r || !r.ok) continue;

    for (const u of r.used || []) for (const c of colorsIn(u.value, true)) addTo(page, c, u.role, u.count);

    // Variables are scoped to their frame's stylesheets.
    const vars = new Map();
    for (const { name, value } of r.vars || []) {
      if (!vars.has(name)) vars.set(name, []);
      if (!vars.get(name).includes(value)) vars.get(name).push(value);
    }

    const expand = varExpander(vars);

    const nameChannels = (value) => {
      for (const [, fn, name] of value.matchAll(CHANNEL_VAR)) {
        for (const raw of vars.get(name) || []) {
          for (const v of expand(raw)) {
            const c = parseColor(`${fn}(${v})`);
            if (c && c.alpha >= 1) nameIt(c.hex, name, "direct");
          }
        }
      }
    };

    for (const [name, values] of vars) {
      for (const raw of values) {
        nameChannels(raw);
        for (const value of expand(raw)) {
          for (const c of colorsIn(value, false)) {
            addTo(sheet, c, "variable", 1);
            if (c.whole && c.alpha >= 1) nameIt(c.hex, name, /\bvar\(/i.test(raw) ? "alias" : "direct");
          }
        }
      }
    }

    for (const d of r.declared || []) {
      nameChannels(d.value);
      for (const value of expand(d.value)) {
        for (const c of colorsIn(value, true)) addTo(sheet, c, d.role, d.count);
      }
    }
  }

  // Tailwind's --tw-* are its internals; any other name says more about the color.
  const rankNames = ({ direct, alias }) => {
    const all = Array.from(new Set([...direct, ...alias]));
    const internal = (name) => name.startsWith("--tw-");
    return [...all.filter((name) => !internal(name)), ...all.filter(internal)];
  };

  const toRow = (hex, e, other) => {
    const roles = Array.from(e.roles).sort((a, b) => b[1] - a[1]).map(([role]) => role);
    const real = roles.filter((role) => role !== "variable");
    const n = names.get(hex);
    return {
      hex,
      uses: e.uses,
      roles: real.length ? real : roles,
      names: n ? rankNames(n) : [],
      alphas: Array.from(new Set([...e.alphas, ...(other ? other.alphas : [])])).sort((a, b) => a - b),
      solid: e.solid || !!(other && other.solid),
    };
  };
  const byUse = (a, b) => b.uses - a.uses || a.hex.localeCompare(b.hex);
  return {
    page: Array.from(page, ([hex, e]) => toRow(hex, e, sheet.get(hex))).sort(byUse),
    stylesheet: Array.from(sheet)
      .filter(([hex]) => !page.has(hex))
      .map(([hex, e]) => toRow(hex, e))
      .sort(byUse),
  };
}

// "also at 10%, 50%" / "only at 10%", or "" when the color is only used solid.
// With `max`, a longer list becomes a range: "also at 2–90%".
export function alphaNote({ alphas, solid }, max = Infinity) {
  if (!alphas.length) return "";
  const list = alphas.length > max ? `${alphas[0]}–${alphas.at(-1)}%` : alphas.map((a) => `${a}%`).join(", ");
  return `${solid ? "also" : "only"} at ${list}`;
}

// ---- export files -------------------------------------------------------------

// The rows as a CSS file: the site's own variable names where it has them, otherwise
// --color-<hex>. A name that's already taken (themes reuse them) gets -2, -3…
export function toCss(rows, site) {
  const wanted = rows.map((r) => r.names[0] || `--color-${r.hex.slice(1).toLowerCase()}`);
  const reserved = new Set(wanted);
  const taken = new Set();
  const lines = rows.map((row, i) => {
    let name = wanted[i];
    for (let n = 2; taken.has(name); n++) {
      const next = `${wanted[i]}-${n}`;
      if (!reserved.has(next)) name = next;
    }
    taken.add(name);
    const note = alphaNote(row);
    const ident = name.replace(/[^\w\-\u0080-\uffff]/g, "\\$&");
    return `  ${ident}: ${row.hex};${note ? ` /* ${note} */` : ""}`;
  });
  return `/* Colors from ${site}, exported by Abseil */\n:root {\n${lines.join("\n")}\n}\n`;
}

const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const short = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

// The rows as labelled squares, for dropping onto a Figma canvas. Figma names layers
// after `id`, so each square's layer carries its hex and variable name.
export function toSvg(groups) {
  const COLS = 8;
  const SIZE = 96;
  const STEP_X = 136;
  const STEP_Y = 152;
  const TEXT = `font-family="Inter, Helvetica, Arial, sans-serif"`;
  const parts = [];
  let y = 0;
  for (const { title, rows } of groups) {
    if (!rows.length) continue;
    parts.push(`<text x="0" y="${y + 16}" ${TEXT} font-size="16" font-weight="700" fill="#111111">${xml(title)}</text>`);
    y += 36;
    rows.forEach((row, i) => {
      const x = (i % COLS) * STEP_X;
      const top = y + Math.floor(i / COLS) * STEP_Y;
      const name = row.names[0] || "";
      parts.push(
        `<rect id="${xml(name ? `${row.hex} ${name}` : row.hex)}" x="${x}" y="${top}" width="${SIZE}" height="${SIZE}" rx="8" fill="${row.hex}"/>`,
        `<text x="${x}" y="${top + SIZE + 18}" ${TEXT} font-size="12" font-weight="600" fill="#111111">${row.hex}</text>`
      );
      if (name) {
        parts.push(`<text x="${x}" y="${top + SIZE + 34}" ${TEXT} font-size="10" fill="#666666">${xml(short(name, 22))}</text>`);
      }
    });
    y += Math.ceil(rows.length / COLS) * STEP_Y + 16;
  }
  const width = COLS * STEP_X;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y}" viewBox="0 0 ${width} ${y}">\n${parts.join("\n")}\n</svg>\n`;
}
