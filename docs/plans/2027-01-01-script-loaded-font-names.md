# Name fonts that JavaScript loads

**Status:** built on 2027-01-01, not committed. Open: Sascha's check in the popup.

**Goal:** font files without a readable `@font-face` rule get their own family card instead of landing in "Other font files". Example: https://commercialtype.com/catalog/canela/canela_deck/bold creates its samples with `new FontFace("Canela-Deck", …)`.

## Approach

- Guess the family from the filename (`nameFromFile()`, so far only used for short CSS aliases).
- Check the guess against `document.fonts`, which lists script-added fonts with family, weight and style, but no URL. Names are compared by letters and digits only ("Canela Deck" = "Canela-Deck").
- **Match:** a normal family card, with the "used" tag if the page renders it.
- **Filename only:** a card tagged "network"; whether it is used is unknown, so "Used only" hides it.
- **No usable name:** stays in "Other font files", with a message that doesn't guess the cause.
- Weight and style come from the filename; if it has no weight, from `document.fonts` when only one entry fits.

## Steps

- [x] Move the grouping and naming code from `modules/fonts/view.js` to `modules/fonts/model.js` (no DOM, testable in Node)
- [x] Tests, then the matching logic in `model.js`
- [x] `collector.js`: return `document.fonts`, and include those families in the "used" scan
- [x] `view.js`: "network" tag and new "Other font files" text
- [x] Check the collector's data on the example page
- [x] README, `docs/reference.md`, `PROJECT.md`, `docs/log.md`
- [ ] Sascha checks it in the popup

## Left for later

- Fetching CORS-blocked stylesheets from the extension instead of the page
- Reading the name table inside the font file (WOFF2 needs a Brotli decoder)

## Changes

- The live page's filenames contain `-Cy-Gr-`, so "Cy" and "Gr" (Cyrillic, Greek) are now ignored in filenames.
- One-word styles ("Semibold", "bolditalic") are now recognized; before, they would have split a family into several cards.
