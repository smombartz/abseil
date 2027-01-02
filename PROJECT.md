# Abseil

Project-specific context and rules for Claude. `CLAUDE.md` imports this file and holds the general
rules shared by every project; where the two disagree, this file wins.

This repo holds two things: the Chrome extension at the root, and the landing page in `site/`.

---

## Extension (repo root)

**Overview:** Abseil is one Chrome (Manifest V3) extension that pulls assets out of the current page.
The popup shows the right tool for where you are. Unpacked extension, no build step;
`./dev-browser.sh` launches Chrome for Testing with it loaded. See README.md.

**Key Features:**
- Pinterest board → download every pin at full resolution
- Behance project → download every project image at full resolution
- Any other site → Fonts tab (list/download woff2, woff, ttf, otf, eot) and Images tab (thumbnails, open or download)
- Any other site → Colors tab: every color on the page and in its stylesheets; copy hex, export Figma swatches (`.svg`) or CSS variables (`.css`)
- Screenshot tab on every web page (also next to Pinterest/Behance): visible area or full page, saved as `<host>-<YYYYMMDD>_<HHMM>.png`
- Pluggable capability modules in `modules/` (registered in `modules/registry.js`)
- `modules/stylesheets.js` is shared by Fonts and Colors: after changing it, check both
- Tests for the color and font-naming logic: `node --test tests/`
- `./package.sh` builds `dist/abseil-<version>.zip` (copied to `site/downloads/`) and
  `dist/abseil-<version>-store.zip` for the Chrome Web Store
- Chrome Web Store texts are in `docs/store/`. When permissions, stored data or network requests change,
  update `docs/store/listing.md` and the privacy policy in `site/privacy/index.html`

---

## Landing page (`site/`)

The static marketing page for Abseil. Plain HTML + CSS + a little vanilla JS, no build step, no
dependencies. Open `site/index.html` directly, or run `dashcode-serve site` (port 3007).

- **Deploy:** Vercel project `abseil` (was `abseil-landing`; same project ID) serves the `site/` folder
  (Root Directory `site`) from this repo. Pushes to `main` deploy production; other branches get previews.
- **Styling:** use the tokens in `site/design-system/tokens.css`, not raw values.
  `site/design-system/DESIGN.md` explains the system.
- **Sections:** hero, live popup demo, tools, how it works, privacy, install steps, FAQ.
  The popup demo is `site/assets/demo.js` + `site/assets/popup-mock.css`.
- **Extension download:** the install section links to `site/downloads/abseil-<version>.zip`.
  When the extension version changes: run `./package.sh`, then update the file name, version and
  size in the install section of `site/index.html`, and delete the old zip from `site/downloads/`.
- **Logs:** site changes go in `site/docs/log.md` and site notes in `site/docs/reference.md`.
  Extension changes go in the root `docs/log.md` and `docs/reference.md`.
- `site/Calibre-*.woff2` are duplicates of `site/design-system/fonts/`, not referenced by the page.
- `site/design-system/.extraction/` is raw extractor output, git-ignored.

---

## Project Rules

- Nothing in the site may depend on a build step. Keep it plain static files.
- `.vercel/` and `site/.env.local` are local-only secrets. Never commit them.
- Visual checks of either the extension popup or the site are the user's job; logic checks are fine.
