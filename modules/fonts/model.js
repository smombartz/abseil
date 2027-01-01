// Abseil · Fonts — turns the collectors' raw results into the list the popup shows:
// merges frames, groups files by family and works out the names.
// No DOM and no chrome.*, so it can be tested with `node --test tests/`.

export function mergeFrames(frames) {
  const facesByUrl = new Map(); // url -> face-url record (one row per file)
  const used = new Set();
  const networkByUrl = new Map();
  const scriptFonts = []; // document.fonts entries: family, weight, style, but no URL

  for (const f of frames || []) {
    const r = f && f.result;
    if (!r || !r.ok) continue;
    for (const u of r.usedFamilies || []) used.add(u);
    scriptFonts.push(...(r.scriptFonts || []));

    for (const face of r.faces || []) {
      for (const file of face.urls || []) {
        if (facesByUrl.has(file.url)) {
          // prefer a record that carries a known size
          const prev = facesByUrl.get(file.url);
          if (!prev.size && file.size) prev.size = file.size;
          continue;
        }
        facesByUrl.set(file.url, {
          family: face.family,
          weight: face.weight,
          style: face.style,
          stretch: face.stretch,
          url: file.url,
          ext: file.ext,
          format: file.format,
          isData: !!file.isData,
          size: file.size || 0,
        });
      }
    }

    for (const nf of r.networkFonts || []) {
      if (!networkByUrl.has(nf.url) && !facesByUrl.has(nf.url)) {
        networkByUrl.set(nf.url, nf);
      }
    }
  }

  // group declared faces by family
  const famMap = new Map();
  for (const rec of facesByUrl.values()) {
    const display = rec.family || "(unnamed)";
    const key = display.trim().toLowerCase(); // coalesce case/whitespace variants
    if (!famMap.has(key)) {
      famMap.set(key, {
        family: display, // keep first-seen casing for the card title
        used: used.has(key),
        files: [],
      });
    }
    famMap.get(key).files.push(rec);
  }

  for (const fam of famMap.values()) {
    fam.name = displayName(fam);
    for (const rec of fam.files) rec.name = fam.name; // saved files use the shown name
  }

  const orphans = placeNetworkFiles(
    Array.from(networkByUrl.values()).filter((nf) => !facesByUrl.has(nf.url)),
    famMap,
    scriptFonts,
    used
  );

  const families = Array.from(famMap.values()).sort((a, b) => {
    if (a.used !== b.used) return a.used ? -1 : 1; // used first
    return a.name.localeCompare(b.name);
  });

  return { families, orphans };
}

// "Canela Deck", "Canela-Deck" and "CanelaDeck" are the same family.
const nameKey = (s) => (s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// Files seen only on the network have no readable @font-face: a script loaded them, or
// their stylesheet is locked. Names them after their filename, checked against the
// declared families and document.fonts, and adds them to famMap. Returns the files
// without a usable name.
function placeNetworkFiles(networkFonts, famMap, scriptFonts, used) {
  const byName = new Map(); // nameKey -> family
  const index = (fam) => {
    for (const key of [nameKey(fam.family), nameKey(fam.name)]) {
      if (key && !byName.has(key)) byName.set(key, fam);
    }
  };
  for (const fam of famMap.values()) index(fam);

  const orphans = [];
  for (const nf of networkFonts) {
    const rec = {
      family: "",
      weight: "",
      style: "",
      url: nf.url,
      ext: nf.ext,
      format: "",
      isData: false,
      size: nf.size || 0,
    };
    const file = isGoogleFont(rec) ? { name: "" } : parseFileName(rec);
    if (!file.name) {
      orphans.push(rec);
      continue;
    }
    const key = nameKey(file.name);
    const loaded = scriptFonts.filter((s) => nameKey(s.family) === key);

    let fam = byName.get(key);
    if (!fam) {
      const family = loaded.length ? loaded[0].family : file.name;
      fam = {
        family,
        // the page's own spelling if it reads as a name, else the filename's
        name: family.includes(" ") ? family : file.name,
        used: used.has(family.trim().toLowerCase()),
        guessed: !loaded.length, // the name comes from the filename alone
        files: [],
      };
      famMap.set(family.trim().toLowerCase(), fam);
      index(fam);
    }

    rec.family = fam.family;
    rec.name = fam.name;
    rec.weight = file.weight;
    rec.style = file.style;
    if (!file.weight) {
      const fits = loaded.filter((s) => !file.style || s.style === file.style);
      if (fits.length === 1) {
        rec.weight = fits[0].weight;
        rec.style = fits[0].style;
      }
    }
    rec.style = rec.style || "normal";
    fam.files.push(rec);
  }
  return orphans;
}

// ---- typeface name from filenames -------------------------------------------
// Sites often give @font-face a short alias (`font-family: fg`) while the files keep
// the real name (`FoundersGrotesk-Light.woff2`). Guess that name from the filename.
const STYLE_WORDS = new Set([
  "thin", "hairline", "light", "regular", "normal", "book", "roman", "medium",
  "bold", "black", "heavy", "italic", "oblique", "it",
  "extra", "ultra", "semi", "demi", "super",
  "variable", "var", "vf",
]);
// The same written as one word: Semibold, extralight, bolditalic
const JOINED_STYLE = /^(extra|ultra|semi|demi)?(thin|hairline|light|regular|book|roman|medium|bold|black|heavy)(italic|oblique)?$/;
const NOISE_WORDS = new Set([
  "font", "fonts", "webfont", "webfonts", "web", "wf", "subset", "latin", "ext", "cyrillic", "cy", "greek", "gr", "vietnamese",
]);

// Checked in order, against the filename's trailing style words joined together.
const WEIGHTS = [
  [/(extra|ultra)light/, "200"],
  [/(extra|ultra)bold/, "800"],
  [/(semi|demi)bold/, "600"],
  [/thin|hairline/, "100"],
  [/light/, "300"],
  [/medium/, "500"],
  [/bold/, "700"],
  [/black|heavy/, "900"],
  [/regular|normal|book|roman/, "400"],
];

export function nameFromFile(rec) {
  return parseFileName(rec).name;
}

// { name, weight, style } as far as the filename tells; "" for what it doesn't.
function parseFileName(rec) {
  const none = { name: "", weight: "", style: "" };
  if (rec.isData) return none;
  let base;
  try {
    base = decodeURIComponent(new URL(rec.url).pathname.split("/").pop() || "");
  } catch {
    return none;
  }
  base = base.replace(/\.(woff2?|ttf|otf|eot|svg)$/i, "");
  const words = base
    .replace(/([a-z])([A-Z])/g, "$1 $2") // FoundersGrotesk -> Founders Grotesk
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2") // SFPro -> SF Pro
    .split(/[\s\-_.+]+/)
    .filter(Boolean)
    .filter((w) => !NOISE_WORDS.has(w.toLowerCase()))
    .filter((w) => !/^v\d+$/i.test(w) && !/^[a-f0-9]{6,}$/i.test(w)); // versions, hashes
  const tail = [];
  while (words.length) {
    const last = words[words.length - 1].toLowerCase();
    if (!STYLE_WORDS.has(last) && !JOINED_STYLE.test(last) && !/^\d+$/.test(last)) break;
    tail.unshift(last);
    words.pop();
  }
  const name = words.map((w) => (w === w.toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
  // reject anything that still looks like a hash or is too short to be a name
  if (name.replace(/[^A-Za-z]/g, "").length < 3 || name.length > 40) return none;
  if (words.some((w) => w.length >= 6 && /\d/.test(w) && /[a-z]/i.test(w))) return none;

  const styles = tail.join("");
  const weight = tail.find((w) => /^[1-9]00$/.test(w)) || (WEIGHTS.find(([re]) => re.test(styles)) || [])[1] || "";
  const style = /italic/.test(styles) || tail.includes("it") ? "italic" : /oblique/.test(styles) ? "oblique" : "";
  return { name, weight, style };
}

// The card title: the CSS family, unless it looks like an alias of the filename name
// (very short, like "c", or the initials of it, like "fg" for Founders Grotesk).
function displayName(fam) {
  if (fam.files.some(isGoogleFont)) return fam.family; // Google names are real, files are hashed
  const counts = new Map();
  for (const rec of fam.files) {
    const n = nameFromFile(rec);
    if (n) counts.set(n, (counts.get(n) || 0) + 1);
  }
  if (!counts.size) return fam.family;
  const guess = Array.from(counts).sort((a, b) => b[1] - a[1])[0][0];
  const css = fam.family.toLowerCase().replace(/[^a-z0-9]/g, "");
  const initials = guess.split(" ").map((w) => w[0].toLowerCase()).join("");
  if (css === guess.toLowerCase().replace(/[^a-z0-9]/g, "")) return fam.family;
  return css.length <= 3 || css === initials ? guess : fam.family;
}

// Google Fonts serves every file from fonts.gstatic.com.
export function isGoogleFont(rec) {
  try {
    return new URL(rec.url).hostname === "fonts.gstatic.com";
  } catch {
    return false;
  }
}
