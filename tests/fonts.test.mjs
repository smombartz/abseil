// Run with: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { mergeFrames, nameFromFile } from "../modules/fonts/model.js";

const DIR = "https://example.com/webfonts/";
const url = (file) => (file.startsWith("http") ? file : DIR + file);
const net = (file) => ({ url: url(file), ext: "woff2", size: 10 });
const face = (family, ...files) => ({
  family, weight: "400", style: "normal", stretch: "",
  urls: files.map((f) => ({ url: url(f), ext: "woff2", format: "woff2", isData: false, size: 0 })),
});
const loaded = (family, weight = "normal", style = "normal") => ({ family, weight, style });
const frame = (o) => ({ result: { ok: true, faces: [], networkFonts: [], scriptFonts: [], usedFamilies: [], ...o } });
const names = (m) => m.families.map((f) => f.name);

test("nameFromFile: drops style words, hashes and web-font suffixes", () => {
  assert.equal(nameFromFile(net("CanelaDeck-BoldItalic-Web.woff2")), "Canela Deck");
  assert.equal(nameFromFile(net("a34f9d1e66c4-s.p.woff2")), "");
});

test("nameFromFile: style words written as one word are dropped too", () => {
  for (const s of ["Semibold", "extrabold", "ultralightitalic", "bolditalic", "Demibold-Italic"])
    assert.equal(nameFromFile(net(`foobar-${s}.woff2`)), "Foobar", s);
});

test("mergeFrames: a short CSS alias is titled after its files", () => {
  const m = mergeFrames([frame({ faces: [face("fg", "FoundersGrotesk-Light.woff2")], usedFamilies: ["fg"] })]);
  assert.equal(m.families[0].name, "Founders Grotesk");
  assert.equal(m.families[0].used, true);
});

test("nameFromFile: ignores the Cyrillic and Greek markers", () => {
  assert.equal(nameFromFile(net("CanelaDeck-BoldItalic-Cy-Gr-Web.woff2")), "Canela Deck");
  assert.equal(nameFromFile(net("StyreneUIB-Regular-Cy-Web.woff2")), "Styrene UIB");
});

test("a script-loaded font gets its own card, with its name, CSS name and used flag", () => {
  const m = mergeFrames([frame({
    networkFonts: [net("CanelaDeck-Bold-Web.woff2")],
    scriptFonts: [loaded("Canela-Deck", "700")],
    usedFamilies: ["canela-deck"],
  })]);
  assert.deepEqual(names(m), ["Canela Deck"]);
  const [fam] = m.families;
  assert.equal(fam.family, "Canela-Deck");
  assert.equal(fam.used, true);
  assert.ok(!fam.guessed);
  assert.equal(fam.files[0].name, "Canela Deck");
  assert.equal(fam.files[0].size, 10);
  assert.equal(m.orphans.length, 0);
});

test("a script family that already has spaces keeps the page's spelling", () => {
  const m = mergeFrames([frame({
    networkFonts: [net("StyreneUIB-Regular-Web.woff2")],
    scriptFonts: [loaded("Styrene UI B")],
  })]);
  assert.deepEqual(names(m), ["Styrene UI B"]);
});

test("without a document.fonts match the filename names the card, marked as a guess", () => {
  const m = mergeFrames([frame({ networkFonts: [net("CanelaDeck-Bold.woff2"), net("CanelaDeck-Light.woff2")] })]);
  assert.deepEqual(names(m), ["Canela Deck"]);
  assert.equal(m.families[0].guessed, true);
  assert.equal(m.families[0].used, false);
  assert.equal(m.families[0].files.length, 2);
});

test("a network file joins the CSS family it is named after, also behind an alias", () => {
  const m = mergeFrames([frame({
    faces: [face("fg", "FoundersGrotesk-Light.woff2"), face("Styrene UI B", "b.woff2")],
    networkFonts: [net("FoundersGrotesk-Bold.woff2"), net("StyreneUIB-Bold.woff2")],
  })]);
  assert.deepEqual(names(m), ["Founders Grotesk", "Styrene UI B"]);
  assert.deepEqual(m.families.map((f) => f.files.length), [2, 2]);
  assert.ok(m.families.every((f) => !f.guessed));
});

test("files without a usable name stay in the orphans, Google's hashed ones too", () => {
  const m = mergeFrames([frame({ networkFonts: [
    net("a34f9d1e66c4-s.p.woff2"),
    net("https://fonts.gstatic.com/s/inter/v20/abcdefghij.woff2"),
  ] })]);
  assert.equal(m.families.length, 0);
  assert.equal(m.orphans.length, 2);
});

test("weight and style come from the filename", () => {
  const cases = {
    "Foobar-Bold": ["700", "normal"],
    "Foobar-SemiboldItalic": ["600", "italic"],
    "Foobar-Extra-Light": ["200", "normal"],
    "Foobar-Black-Oblique": ["900", "oblique"],
    "Foobar-500": ["500", "normal"],
    "Blackletter-Regular": ["400", "normal"],
  };
  for (const [file, want] of Object.entries(cases)) {
    const m = mergeFrames([frame({ networkFonts: [net(`${file}.woff2`)] })]);
    const [rec] = m.families[0].files;
    assert.deepEqual([rec.weight, rec.style], want, file);
  }
});

test("a filename without a weight takes it from document.fonts, if only one entry fits", () => {
  const files = { networkFonts: [net("Foobar-Variable.woff2")] };
  const one = mergeFrames([frame({ ...files, scriptFonts: [loaded("Foobar", "100 900", "italic")] })]);
  assert.equal(one.families[0].files[0].weight, "100 900");
  assert.equal(one.families[0].files[0].style, "italic");
  const two = mergeFrames([frame({ ...files, scriptFonts: [loaded("Foobar", "300"), loaded("Foobar", "700")] })]);
  assert.equal(two.families[0].files[0].weight, "");
});

test("a file declared in one frame and only seen on the network in another is listed once", () => {
  const m = mergeFrames([
    frame({ networkFonts: [net("Foobar-Bold.woff2")] }),
    frame({ faces: [face("Foobar", "Foobar-Bold.woff2")] }),
  ]);
  assert.equal(m.families[0].files.length, 1);
  assert.equal(m.orphans.length, 0);
});
