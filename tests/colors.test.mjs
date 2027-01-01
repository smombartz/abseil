// Run with: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { alphaNote, parseColor, extractColors, buildPalette, toCss, toSvg } from "../modules/colors/convert.js";

const hex = (s) => {
  const c = parseColor(s);
  return c && c.hex + (c.alpha < 1 ? `@${c.alpha}` : "");
};
const frame = (o) => ({ result: { ok: true, used: [], declared: [], vars: [], ...o } });
const used = (role, value, count = 1) => ({ role, value, count });
const v = (name, value) => ({ name, value });

test("parseColor: every syntax lands on the same uppercase hex", () => {
  for (const s of ["#f06543", "#F06543FF", "rgb(240, 101, 67)", "rgb(240 101 67 / 100%)", "color(srgb 0.941176 0.396078 0.262745)"])
    assert.equal(hex(s), "#F06543", s);
  assert.equal(hex("#abc"), "#AABBCC");
  assert.equal(hex("hsl(120 100% 25%)"), "#008000");
  assert.equal(hex("hsl(0.5turn, 100%, 50%)"), "#00FFFF");
  assert.equal(hex("hwb(0 0% 0%)"), "#FF0000");
  assert.equal(hex("rebeccapurple"), "#663399");
  assert.equal(hex("rgb(100% 0% none)"), "#FF0000");
});

test("parseColor: lab/oklch and wide gamut get the nearest ordinary hex", () => {
  assert.equal(hex("oklch(100% 0 0)"), "#FFFFFF");
  assert.equal(hex("oklab(0.62796 0.22486 0.12585)"), "#FF0000");
  assert.equal(hex("lab(50% 0 0)"), "#777777");
  assert.equal(hex("oklch(63.7% 0.237 25.331)"), "#FB2C36"); // Tailwind v4 red-500
  assert.equal(hex("color(display-p3 1 0 0)"), "#FF0000");
});

test("parseColor: alpha", () => {
  assert.equal(hex("#00000080"), "#000000@0.5");
  assert.equal(hex("#0008"), "#000000@0.53");
  assert.equal(hex("rgba(0, 0, 0, .1)"), "#000000@0.1");
  assert.equal(hex("hsl(0 0% 100% / 25%)"), "#FFFFFF@0.25");
});

test("parseColor: rejects what isn't a plain color", () => {
  for (const s of ["currentcolor", "inherit", "transparent", "#12", "#12345", "rgb(var(--x))", "rgb(calc(1 + 2) 0 0)", "240 10% 4%", "", "12px", "constructor"])
    assert.equal(parseColor(s), null, s);
});

test("extractColors: finds colors inside gradients and shadows, ignores url()", () => {
  const list = (s, o) => extractColors(s, o).map((c) => c.hex);
  assert.deepEqual(list("linear-gradient(90deg, rgb(255, 0, 0) 0%, tan 50%, #00f)"), ["#FF0000", "#D2B48C", "#0000FF"]);
  assert.deepEqual(list("0 0 4px rgba(0,0,0,.2), inset 0 1px white"), ["#000000", "#FFFFFF"]);
  assert.deepEqual(list('url("x.svg#fff") #123456'), ["#123456"]);
  assert.deepEqual(list("light-dark(#fff, #000)"), ["#FFFFFF", "#000000"]);
  assert.deepEqual(list("red-ish tan-2"), []);
  assert.deepEqual(list("Tan, sans-serif", { named: false }), []);
});

test("extractColors: hands other color functions to the browser, whole", () => {
  const seen = [];
  const resolve = (s) => (seen.push(s), "rgb(128, 0, 128)");
  assert.deepEqual(extractColors("1px solid color-mix(in srgb, red, blue)", { resolve }).map((c) => c.hex), ["#800080"]);
  assert.deepEqual(seen, ["color-mix(in srgb, red, blue)"]);
  // unresolvable: fall back to its ingredients
  assert.deepEqual(extractColors("color-mix(in srgb, red, blue)").map((c) => c.hex), ["#FF0000", "#0000FF"]);
});

test("buildPalette: merges notations, counts uses, sorts most used first", () => {
  const p = buildPalette([
    frame({ used: [used("text", "rgb(0, 0, 0)", 5), used("background", "rgb(255, 255, 255)", 2), used("border", "color(srgb 1 1 1)", 9)] }),
    frame({ used: [used("text", "rgb(0, 0, 0)", 1)] }),
    { result: null },
    undefined,
  ]);
  assert.deepEqual(p.page.map((r) => [r.hex, r.uses, r.roles]), [["#FFFFFF", 11, ["border", "background"]], ["#000000", 6, ["text"]]]);
  assert.deepEqual(p.stylesheet, []);
});

test("buildPalette: only-in-stylesheet group, and page colors aren't repeated there", () => {
  const p = buildPalette([
    frame({
      used: [used("text", "rgb(0, 0, 0)", 5)],
      declared: [used("text", "#000", 3), used("background", "rgb(255, 0, 0)", 2)],
    }),
  ]);
  assert.deepEqual(p.page.map((r) => r.hex), ["#000000"]);
  assert.deepEqual(p.stylesheet.map((r) => [r.hex, r.uses, r.roles]), [["#FF0000", 2, ["background"]]]);
});

test("buildPalette: transparent versions sit on the solid color's row", () => {
  const p = buildPalette([frame({ used: [used("text", "rgb(0, 0, 0)", 1), used("shadow", "rgba(0, 0, 0, 0.1) 0px 1px 2px", 4), used("background", "rgba(0, 0, 0, 0)", 99)] })]);
  assert.equal(p.page.length, 1);
  assert.deepEqual([p.page[0].solid, p.page[0].alphas, p.page[0].uses], [true, [10], 5]);
  const q = buildPalette([frame({ used: [used("shadow", "rgba(0, 0, 0, 0.1) 0px 1px 2px")] })]);
  assert.deepEqual([q.page[0].solid, q.page[0].alphas], [false, [10]]);
});

test("buildPalette: variables name their color; aliases come after the original", () => {
  const p = buildPalette([
    frame({
      used: [used("background", "rgb(240, 101, 67)")],
      vars: [v("--btn", "var(--brand)"), v("--brand", "#F06543"), v("--veil", "rgba(240,101,67,.5)"), v("--ring", "0 0 0 2px #0f0"), v("--font", "Tan, serif")],
    }),
  ]);
  assert.deepEqual(p.page[0].names, ["--brand", "--btn"]); // not --veil: that's not the solid color
  assert.deepEqual(p.page[0].alphas, [50]);
  assert.deepEqual(p.stylesheet.map((r) => [r.hex, r.names]), [["#00FF00", []]]);
});

test("buildPalette: Tailwind internals rank below real names", () => {
  const p = buildPalette([frame({ vars: [v("--tw-shadow-color", "#0f172b"), v("--color-slate-900", "#0f172b"), v("--ink", "var(--color-slate-900)")] })]);
  assert.deepEqual(p.stylesheet[0].names, ["--color-slate-900", "--ink", "--tw-shadow-color"]);
});

test("alphaNote: lists, and shortens to a range", () => {
  assert.equal(alphaNote({ solid: true, alphas: [2, 10, 50, 90] }), "also at 2%, 10%, 50%, 90%");
  assert.equal(alphaNote({ solid: true, alphas: [2, 10, 50, 90] }, 3), "also at 2–90%");
  assert.equal(alphaNote({ solid: false, alphas: [10] }, 3), "only at 10%");
  assert.equal(alphaNote({ solid: true, alphas: [] }), "");
});

test("buildPalette: var() in rules, fallbacks, themes and cycles", () => {
  const p = buildPalette([
    frame({
      declared: [used("text", "var(--fg)"), used("border", "var(--nope, rgb(1, 2, 3))"), used("fill", "var(--a)"), used("fill", "var(--gone)")],
      vars: [v("--fg", "#111"), v("--fg", "#eee"), v("--a", "var(--b)"), v("--b", "var(--a)")],
    }),
  ]);
  const by = Object.fromEntries(p.stylesheet.map((r) => [r.hex, r]));
  assert.deepEqual(Object.keys(by).sort(), ["#010203", "#111111", "#EEEEEE"]);
  assert.deepEqual(by["#111111"].roles, ["text"]); // the use, not just "variable"
  assert.deepEqual(by["#EEEEEE"].names, ["--fg"]);
});

test("buildPalette: channel-only variables, as in hsl(var(--background))", () => {
  const p = buildPalette([
    frame({
      used: [used("background", "rgb(255, 0, 0)")],
      declared: [used("background", "hsl(var(--primary) / 0.5)")],
      vars: [v("--primary", "0 100% 50%")],
    }),
  ]);
  assert.deepEqual([p.page[0].names, p.page[0].alphas, p.stylesheet.length], [["--primary"], [50], 0]);
});

test("buildPalette: tangled variables stay fast", () => {
  const vars = [];
  for (let i = 0; i < 40; i++) {
    for (let k = 0; k < 10; k++) vars.push(v(`--v${i}`, `var(--v${(i + 1) % 40}) var(--v${(i + k + 2) % 40})`));
  }
  const t = Date.now();
  buildPalette([frame({ vars, declared: [used("shadow", "var(--v0) var(--v1) var(--v2) red")] })]);
  assert.ok(Date.now() - t < 500, `took ${Date.now() - t} ms`);
});

const row = (hex, o = {}) => ({ hex, names: [], alphas: [], solid: true, roles: [], uses: 1, ...o });

test("toCss: keeps site names, generates the rest, suffixes clashes", () => {
  const css = toCss(
    [row("#FFFFFF", { names: ["--bg"] }), row("#000000", { names: ["--bg"], alphas: [10] }), row("#111111", { names: ["--bg-2"] }), row("#F06543"), row("#222222", { names: ["--w-0.5"] }), row("#333333", { solid: false, alphas: [5, 20] })],
    "example.com"
  );
  assert.match(css, /example\.com/);
  assert.match(css, /^:root \{$/m);
  assert.match(css, /^ {2}--bg: #FFFFFF;$/m);
  assert.match(css, /^ {2}--bg-3: #000000; \/\* also at 10% \*\/$/m);
  assert.match(css, /^ {2}--bg-2: #111111;$/m);
  assert.match(css, /^ {2}--color-f06543: #F06543;$/m);
  assert.match(css, /^ {2}--w-0\\\.5: #222222;$/m);
  assert.match(css, /--color-333333: #333333; \/\* only at 5%, 20% \*\//);
});

test("toSvg: labelled squares, escaped, empty groups left out", () => {
  const svg = toSvg([{ title: "On the page", rows: Array.from({ length: 9 }, (_, i) => row("#00000" + i, { names: i ? [] : ['--a<b&"'] })) }, { title: "Only in the stylesheet", rows: [] }]);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+"/);
  assert.equal((svg.match(/<rect /g) || []).length, 9);
  assert.match(svg, /fill="#000008"/);
  assert.match(svg, /--a&lt;b&amp;&quot;/);
  assert.match(svg, />On the page</);
  assert.doesNotMatch(svg, /Only in the stylesheet/);
});
