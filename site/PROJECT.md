# Abseil Landing

Project-specific context and rules for Claude. `CLAUDE.md` imports this file and holds the general
rules shared by every project; where the two disagree, this file wins.

## Overview

The landing page for **Abseil**, a Chrome extension that "rappels into the page you're on" and
brings back its fonts, its images, a whole Pinterest board or every image in a Behance project.
It's a single static page: plain HTML + CSS + a little vanilla JS, with no build step and no dependencies.
The extension itself lives next door in `../extension`.

**Key Features:**
- Sections: hero, live popup demo, tools, how it works, privacy, install steps, FAQ
- Interactive mock of the extension popup (`assets/demo.js` + `assets/popup-mock.css`)
- Styled from the "Ink Field" design system in `design-system/` (Calibre + Instrument Serif,
  brand red `#F06543`, deep teal second accent)

---

## Project Rules

- No build step. Keep it plain static files that open straight from disk.
- Use the tokens in `design-system/tokens.css` rather than raw values. `design-system/DESIGN.md`
  explains the system.
- Dev server: DashCode runs `dashcode-serve .` on port 3007.
- Deploy: Vercel project `abseil-landing` (team Studio M), connected to GitHub. Pushes to `master`
  deploy to production, other branches get previews. No build step: Vercel serves the folder as is.

---

## Current Project State

### File Inventory
- `index.html`: the whole page
- `assets/site.css`: page styles · `assets/popup-mock.css`: popup demo styles
- `assets/demo.js`: popup demo behaviour · `assets/logo.svg`, `assets/icon.svg`
- `design-system/`: `DESIGN.md`, `tokens.css`/`tokens.json`, `specimen.html`, `fonts/` (Calibre,
  licensed), `reference/` screenshot. `.extraction/` is raw extractor output, git-ignored
- `Calibre-*.woff2` at the root: duplicates of `design-system/fonts/`, not referenced by the page

### Active Features
- Complete first version of the page, deployed on Vercel
