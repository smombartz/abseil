# Colors tab for the Abseil extension

**Status:** approved and built on 2026-12-31, not committed. Open: Sascha's check, then the landing page. Moved here from a conversation in `abseil-landing`.

**Goal:** list every color on the current page, so the one or two needed for a Figma project are quick to find and copy. Extensive beats short.

## What it does

- New **Colors** tab next to Fonts, Images and Screenshot on ordinary websites (`fallback: true`; not on Pinterest or Behance).
- Each row: swatch, hex, where it's used (text, background, border…), use count, CSS variable name if any, **Copy** button.
- Copy gives `#F06543`, ready for Figma's color field.
- Two groups: **On the page** (most used first), then **Only in the stylesheet** (hover states, other themes, unused).
- "Used only" switch, off by default.
- `rgb()`, `hsl()`, `#abc` etc. merge into one row per color. Transparent versions are noted on their solid color's row.
- **Export** opens a two-item menu; both export the rows currently shown, to `Downloads/Abseil/Colors/<site>.<ext>`:
  - **Figma swatches (.svg):** labelled squares to drop onto the canvas.
  - **CSS variables (.css):** keeps the site's variable names, otherwise `--color-f06543`; clashing names get a suffix.
- Not included: colors inside photos and other image files, color editing, saved palettes.

## Approaches considered

1. Separate Colors page reader: leaves Fonts alone, but duplicates its stylesheet code.
2. **Chosen: one stylesheet reader shared by Fonts and Colors.** The code lives in one place; Fonts must be retested.
3. Visible colors only: simplest, but misses hover states, themes and unused colors.

## Steps

- [x] Record what Fonts finds on 3–4 test pages (own fonts, Google Fonts, `@import`, iframes) as a baseline.
- [x] Move the stylesheet code (rule walking, `@import`, fetching cross-origin sheets) from `modules/fonts/collector.js` to `modules/stylesheets.js`. Inject it before each collector via `files: [shared, collector]`, and confirm the collector's result still comes back.
- [x] Switch Fonts to it and check the results match the baseline before going further.
- [x] `modules/colors/collector.js`: computed colors of visible elements (25,000-element cap, as in Fonts) plus all colors and variables declared in the CSS.
- [x] `modules/colors/convert.js`: convert to hex, merge, sort, and build the SVG and CSS files, with a small test script.
- [x] `modules/colors/view.js` and `background.js`: list, switch, copy, export, "Show in Finder". Register in `modules/registry.js` and the root `background.js`.
- [x] `popup.css` and header: the popup is 384px wide, and I estimate four tabs plus a switch won't fit. Proposed fix: hide the "Abseil" wordmark when tabs show, keeping the icon.
- [x] Update README, `PROJECT.md`, the manifest description, roadmap and `docs/log.md`. `package.sh` already picks up new module files.
- [ ] Sascha checks the look and pastes an exported SVG into Figma.
- [ ] Afterwards, in `~/Code/abseil-landing`: Colors tab in the demo (`assets/demo.js`), fifth tool card, "Five tools", saves-to table, intro copy. The Screenshot tab missing from that page is a separate job.

## Watch out for

- This repo has uncommitted Screenshot changes (`README.md`, `docs/log.md`, `popup.css`, `modules/screenshot/`). Keep them intact and out of any Colors commit.
- Stylesheets that block outside reading can hide unused colors; visible ones still show.
- Very vivid wide-gamut colors get the nearest ordinary hex.

## Changes

- **Popup widened from 384 to 400px, tab pills slightly tighter.** Hiding the wordmark alone still left the tabs about 20px over the switch.
- **Long rows are shortened:** three uses, then `+2`; more than three transparencies become a range (`also at 2–90%`). The tooltip has the full list.
- **Tailwind's internal `--tw-*` variables rank last** when a color has several names.
- **Also covered:** web components (open shadow roots), `::before`/`::after`, and colors in `style=""` attributes.
- **A failed scan now says so** instead of "No colors found". Found on GitHub, where a `@position-try` rule broke the first version.
