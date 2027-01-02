# Change log

## 2027-01-02 - Store listing: content scripts moved into the host permission text

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- Removed the separate "Content scripts" row; its explanation is now part of the host permission justification

**Why:**
- The dashboard has no field for content scripts

**Files Modified:**
- `docs/store/listing.md`
- `docs/log.md` - this entry

---

## 2027-01-02 - Store listing uses abseil.mombartz.com

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- Homepage and privacy policy URLs changed from `abseil.vercel.app` to `abseil.mombartz.com`

**Why:**
- The custom domain works now and is the preferred public address

**Files Modified:**
- `docs/store/listing.md`, `docs/store/privacy-policy.md`, `docs/reference.md`
- `docs/log.md` - this entry

---

## 2027-01-02 - Numbered store screenshots in both accepted sizes

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- New numbered screenshots with the size in the name: four at 1280×800 in `docs/store/screenshots/`, and the same four at 640×400 in `640x400/`. The unnumbered ones are kept
- `docs/store/make-screenshots.mjs` writes the numbered names and both sizes
- `docs/store/listing.md` says which files go in which field

**Why:**
- The store reported an incorrect size on upload. The first files were already 1280×800, but shared names with the smaller README images in `docs/screenshots/`

**Files Modified:**
- `docs/store/screenshots/` (8 new files)
- `docs/store/make-screenshots.mjs`
- `docs/store/listing.md`
- `docs/log.md` - this entry

---

## 2027-01-02 - Chrome Web Store: description, store zip, screenshots, and a popup fix

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- `manifest.json`: description shortened from 234 to 122 characters
- `package.sh`: also builds `dist/abseil-<version>-store.zip` with `manifest.json` at the top level, and stops if the description is over 132 characters
- `README.md`: no longer says Abseil makes no network calls; explains the two zips
- `docs/store/make-screenshots.mjs` and four 1280×800 screenshots in `docs/store/screenshots/`
- `popup.css`: the Screenshot tab's "This is a file on your computer" note showed on every page, because `display: flex` beat `hidden`. It is hidden again unless it applies

**Why:**
- The store rejects long descriptions and wants the manifest at the top of the zip; the old network claim contradicted the privacy policy; a listing needs at least one screenshot
- The popup bug turned up while making the screenshots

**Files Modified:**
- `manifest.json`, `package.sh`, `popup.css`, `README.md`, `PROJECT.md`
- `docs/store/listing.md`, `docs/store/make-screenshots.mjs` (new), `docs/store/screenshots/*.png` (new)
- `docs/reference.md`, `docs/log.md`

---

## 2027-01-02 - Chrome Web Store listing and privacy policy drafts

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- `docs/store/listing.md`: text for every Developer Dashboard tab, permission justifications, test instructions, screenshot list, review risks, and what to fix before the first upload
- `docs/store/privacy-policy.md`: points to the policy on the landing page (`site/privacy/index.html`, logged in `site/docs/log.md`)
- `docs/reference.md`: store limits, and every request and stored value the policy has to match
- `PROJECT.md`: rule to keep the store texts and policy in step with the extension

**Why:**
- Abseil isn't on the Chrome Web Store yet; these are the texts needed to submit it, modeled on tabmark's

**Files Modified:**
- `docs/store/listing.md` (new)
- `docs/store/privacy-policy.md` (new)
- `docs/reference.md`
- `PROJECT.md`
- `docs/log.md` - this entry

---

## 2027-01-01 - DashCode Start only serves the landing page

**Session:** `60a43190-ffff-4077-b48b-80d917bf8ad4`

**What Changed:**
- DashCode project `abseil`: removed the `chrome` process (`bash dev-browser.sh`, port 9222). `site` is the only process left, and the note says how to open the test browser by hand
- `dev-browser.sh`: comment updated to match. The script works as before

**Why:**
- Start always runs every process, so viewing the landing page also opened the extension's test browser

**Files Modified:**
- `dev-browser.sh` - comment
- `docs/plans/2027-01-01-one-repo.md` - step 8 note
- `docs/log.md` - this entry

---

## 2027-01-01 - After the repo merge: first build, DashCode accent, old repo archived

**Session:** `60a43190-ffff-4077-b48b-80d917bf8ad4`

**What Changed:**
- Pushed `187dcbc` and `94c9cbe`. The first production build from `site/` is READY; the live page and zip match the commit
- `site/README.md`: the serve command is `dashcode-serve site`, run from the repo root
- DashCode project `abseil`: accent changed from `#0d9488` to `#f06543`, the site icon's color. The emoji stays 🧗
- `smombartz/abseil-landing` archived on GitHub
- Copied the git-ignored `design-system/.extraction/` from the old folder into `site/`
- DashCode project `abseil`: added the `site` process (`dashcode-serve site`, port 3007) next to `chrome`, and the note now describes both. The user removed the "Abseil Landing" project first, which freed the port
- DashCode project `abseil`: Open URL is `http://localhost:3007` (was the GitHub repo), because DashCode takes a project's favicon from that page. GitHub is now a link
- Deleted `~/Code/abseil-landing`. Its commits are in this repo's history, and its local files were compared with the copies in `site/` first
- Published the landing page update (Colors, Screenshot, Images, Fonts), logged in `site/docs/log.md`

**Why:**
- Finish the move to one repo and retire the old one

**Files Modified:**
- `site/README.md` - serve command
- `docs/plans/2027-01-01-one-repo.md` - progress and changes
- `docs/log.md` - this entry

---

## 2027-01-01 - Vercel project builds from site/ in the abseil repo

**Session:** `b0fb95b1-1955-482d-88b1-50499f3acf24`

**What Changed:**
- Vercel project `abseil`: Root Directory set to `site`, and "Include source files outside of the Root Directory in the Build Step" turned on (`sourceFilesOutsideRootDirectory: true`)
- The Git link is `smombartz/abseil`, production branch `main` (switched in the Vercel dashboard before this change; confirmed through the Vercel API)
- The live site and the zip still return 200. No new deployment was started by the change

**Why:**
- The site is in `site/` of this repo. Vercel has to build from there, and the outside-root option lets the build read the shared files around it

**Files Modified:**
- `docs/log.md` - this entry

---

## 2027-01-01 - Vercel project renamed to abseil

**Session:** `b0fb95b1-1955-482d-88b1-50499f3acf24`

**What Changed:**
- Vercel project `abseil-landing` renamed to `abseil` (same project ID `prj_lul7urmRlkVlTQE1xWwBbUiFc571`, so the dashboard URL is `vercel.com/mombartz/abseil`)
- Domains and the production deployment are unchanged; `abseil.vercel.app` and the zip URL return 200
- `PROJECT.md` and the local `site/.vercel/project.json` now use the new name

**Why:**
- The project should match the repo name now that the site lives in `abseil`

**Files Modified:**
- `PROJECT.md` - project name
- `docs/plans/2027-01-01-one-repo.md` - step 7c
- `docs/log.md` - this entry

---

## 2027-01-01 - One repo: landing page moved into site/

**Session:** `b0fb95b1-1955-482d-88b1-50499f3acf24`

**What Changed:**
- Merged the history of `smombartz/abseil-landing` into this repo (`fb21716`), with its files under `site/`. The four landing commits are kept
- `site/CLAUDE.md` and `site/PROJECT.md` removed. Root `PROJECT.md` now covers the extension and the site, with the site's rules under their own heading
- `README.md`: new "Landing page" section
- `package.sh`: after packaging, copies the zip to `site/downloads/` when that folder exists. It does not delete old zips
- `site/docs/reference.md`: paths fixed (`../package.sh`, `../dist/`) and a note about the merge
- `docs/reference.md`: new "Repo layout" section
- `.vercel/` and `site/.env.local` copied into `site/` (both git-ignored)

**Why:**
- The extension and the landing page were two repos. One repo makes the download zip, the site and the extension easier to keep in step
- Vercel keeps publishing the site from this repo with Root Directory `site`. Extension paths did not change, so nothing needed rewriting there

**Files Modified:**
- `site/` - landing page files moved in (merge commit `fb21716`)
- `PROJECT.md` - combined extension and site rules
- `README.md` - landing page section
- `package.sh` - copies the zip into `site/downloads/`
- `docs/reference.md` - repo layout section
- `docs/plans/2027-01-01-one-repo.md` - the plan
- `site/CLAUDE.md`, `site/PROJECT.md` - removed
- `site/docs/reference.md` - script paths

---

## 2027-01-01 - Fonts: downloads fetch from the page so hotlink-protected hosts serve them

**Session:** `5af14d3b-c237-4057-88d0-e6c90a1a2107`

**What Changed:**
- Font downloads were handed to `chrome.downloads.download({ url })`, which sends no Referer. commercialtype.com answers 403 to that ("File wasn't available onsite" in Chrome), so nothing was saved
- `background.js` now first fetches the file in the tab with `chrome.scripting.executeScript` (`fetchInPage()`), where the page's Referer and cookies apply, and downloads the result as a `data:` URL. If that fails, or the file is over ~1.9 MB, it falls back to the old direct download
- `view.js` sends `tabId` with the `download` and `downloadAll` messages
- `docs/reference.md`: new section on font downloads and Referer; plan in `docs/plans/2027-01-01-font-download-referer.md`

**Why:**
- Bug: a JS-loaded font on https://commercialtype.com/catalog/canela/canela_deck/bold failed to download. Checked with Node: `CanelaDeck-Bold-Web.woff2` returns 403 without a Referer and 200 (`font/woff2`, 35,501 bytes) with the catalog page as Referer

**Files Modified:**
- `modules/fonts/background.js` - in-tab fetch to data URL, with fallback; `tabId` passed through `download` and `downloadAll`
- `modules/fonts/view.js` - sends `tabId` in the three download messages
- `docs/reference.md` - font download / Referer section
- `docs/plans/2027-01-01-font-download-referer.md` - new plan

---

## 2027-01-01 - Fonts: names for fonts loaded by JavaScript

**Session:** `f830fe0e-c6bc-4a1a-bb8d-5a7f4616529a`

**What Changed:**
- Font files without a readable `@font-face` rule get a family card, named after their filename and checked against `document.fonts` (also gives the "used" tag)
- If only the filename is known, the card is tagged "network"; files with no usable name stay in "Other font files", whose text no longer blames a cross-origin stylesheet
- Filename guesser: ignores "Cy" and "Gr", recognizes one-word styles such as "Semibold" and "bolditalic", and reads weight and style
- Grouping and naming moved from `view.js` to the new `model.js`, with tests

**Why:**
- On pages such as commercialtype.com, which load fonts with `new FontFace()`, the fonts were listed as "family unknown"

**Files Modified:**
- `modules/fonts/model.js` (new)
- `modules/fonts/view.js`
- `modules/fonts/collector.js`
- `tests/fonts.test.mjs` (new)
- `README.md`
- `PROJECT.md`
- `docs/reference.md`
- `docs/plans/2027-01-01-script-loaded-font-names.md` (new)

---

## 2026-12-31 - Fonts: collapsible families, collapsed by default

**Session:** `d645ddf2-0b80-4975-ad08-54d854d19236`

**What Changed:**
- Each font family shows only its name, tags, download button and preview; clicking the header or preview opens the file list
- "Other font files" collapses the same way
- Families with a single file now have a "Download" button in the header, since their file row is hidden while collapsed

**Why:**
- Requested: a shorter, easier to scan font list

**Files Modified:**
- `modules/fonts/view.js`
- `popup.css`
- `README.md`
- `docs/reference.md`

---

## 2026-12-31 - Version 1.0.1

**Session:** `430f059c-4aa2-4812-80de-97039dfc1722`

**What Changed:**
- Extension version raised from 1.0.0 to 1.0.1

**Why:**
- Requested

**Files Modified:**
- `manifest.json`

---

## 2026-12-31 - Fonts and Images filter checkboxes moved to the summary row

**Session:** `09bd8a84-1058-4ad8-89b4-0971431f13b9`

**What Changed:**
- "Used only" (Fonts) and "Hide small" (Images) moved from the header to the right end of the summary row ("3 families · 42 files · 3 Google")
- The row stays visible with zero counts when the filter hides everything, so the checkbox can still be unticked

**Why:**
- Requested: the filter belongs next to the counts it changes

**Files Modified:**
- `modules/fonts/view.js`
- `modules/images/view.js`
- `popup.css`
- `docs/reference.md`, `docs/log.md`

---

## 2026-12-31 - Colors tab

**Session:** `430f059c-4aa2-4812-80de-97039dfc1722`

**What Changed:**
- New Colors tab on ordinary websites: every color as hex, grouped into "On the page" and "Only in the stylesheet", with where it's used, use count, CSS variable names and transparent versions
- Copy button per color, "Used only" switch, and Export to Figma swatches (`.svg`) or CSS variables (`.css`) in `Downloads/Abseil/Colors/`
- The stylesheet code moved from the Fonts collector to `modules/stylesheets.js`, shared by Fonts and Colors; Fonts finds the same files as before on four test pages
- Popup is 400px wide instead of 384px, tab pills are slightly tighter, and the "Abseil" wordmark is hidden when tabs show
- Added tests for the color logic (`node --test tests/`) and `docs/reference.md`

**Why:**
- Feature request: quickly find and copy the one or two colors needed for a Figma project (plan: `docs/plans/2026-12-31-colors-tab.md`)

**Files Modified:**
- `modules/colors/` (`collector.js`, `convert.js`, `view.js`, `background.js`)
- `modules/stylesheets.js`
- `modules/fonts/collector.js`, `modules/fonts/view.js`
- `modules/registry.js`, `background.js`, `popup.js`, `popup.css`, `manifest.json`
- `tests/colors.test.mjs`
- `README.md`, `PROJECT.md`, `docs/reference.md`, `docs/plans/2026-12-31-colors-tab.md`, `docs/log.md`, `.dashcode/roadmap.json`

---

## 2026-12-14 - Screenshot works on local files (file://)

**Session:** `ed963a76-27cd-4aca-9d10-f0fd59c93a90`

**What Changed:**
- Screenshot now matches `file:` URLs too, so a local HTML file opens the popup on the Screenshot tool (Fonts and Images still need http(s))
- Local files are named after the file, e.g. `index-20261214_0905.png` instead of `page-…`
- If Chrome's **Allow access to file URLs** switch is off for Abseil (`chrome.extension.isAllowedFileSchemeAccess()`), or a capture on a local file fails, the view shows a note and an "Open Abseil's details" button (`chrome://extensions/?id=<id>`)
- README routing table gets a local-file row

**Why:**
- Bug report: on `file:///…/index.html` the popup said "Abseil has nothing to grab here" because every page tool only matched `^https?:`

**Files Modified:**
- `modules/screenshot/view.js`
- `modules/screenshot/name.js`
- `popup.css`
- `README.md`
- `docs/log.md`

---

## 2026-11-30 - Screenshot tool (visible area or full page)

**Session:** `903044e8-cb11-4f58-904d-8910456b9bca`

**What Changed:**
- New `modules/screenshot/` module: a **Screenshot** tab with "Visible area" and "Full page" buttons
- Saves to `Downloads/Abseil/Screenshots/<host>-<YYYYMMDD>_<HHMM>.png` (local time, `www.` dropped), e.g. `listenlabs.org-20261130_1452.png`; the popup previews the name and offers "Show in Finder"
- Visible area: `chrome.tabs.captureVisibleTab`. Full page: the service worker scrolls the page a screen at a time (≥550 ms apart, Chrome's 2 captures/sec limit), hides scrollbars and, after the first frame, fixed/sticky elements, then stitches the PNG frames on an `OffscreenCanvas` and restores the page. Caps at 25,000 CSS px and scales down to fit Chrome's canvas limits. Runs in the service worker, so it finishes if the popup closes; a reopened popup shows its progress. Stops if you switch tabs
- New registry flag `everywhere`: Screenshot is a fallback tab on normal sites and an extra tab next to Pinterest/Behance. On those pages the popup always opens on the specific tool (the remembered tab only applies to the Fonts/Images/Screenshot set)
- No new permissions (`<all_urls>` already covers `captureVisibleTab`)
- README, PROJECT.md, roadmap and plan (`docs/plans/2026-11-30-screenshot.md`) updated

**Why:**
- Feature request: take a screenshot of the visible area or the full page, named after the URL and the date/time

**Files Modified:**
- `modules/screenshot/view.js`, `modules/screenshot/background.js`, `modules/screenshot/name.js` (new)
- `modules/registry.js`
- `background.js`
- `popup.js`
- `popup.css`
- `README.md`
- `PROJECT.md`
- `.dashcode/roadmap.json`
- `docs/plans/2026-11-30-screenshot.md` (new)
- `docs/log.md`

---

## 2026-11-22 - Packaging script for an installable zip

**Session:** `f1fb8abb-d908-43d7-b06d-e1868fd44154`

**What Changed:**
- New `package.sh`: copies the runtime files (manifest, background, popup, `icon.svg`, `icons/*.png`, every `modules/**/*.js`) into `dist/abseil-<version>/` and zips it to `dist/abseil-<version>.zip`. Checks that every file the manifest names is in the package
- `dist/` added to `.gitignore`
- README: "Packaged build" section

**Why:**
- There was no packaged version to install or share; the only way in was loading the whole repo unpacked. The zip is also the format the Chrome Web Store takes

**Files Modified:**
- `package.sh` (new)
- `.gitignore`
- `README.md`
- `docs/log.md`

---

## 2026-10-25 - Fonts: family downloads go into a per-family subfolder

**Session:** `86723d30-f1e1-43e8-a761-78c5a890cc99`

**What Changed:**
- A family card's "Download all" now saves into `Downloads/Abseil/Fonts/<Family>/`, named by the shown family name (e.g. `Abseil/Fonts/Founders Grotesk/`). The popup sends `folder` with the `downloadAll` message; the background turns it into one safe path segment (`safeSegment()`: no slashes, colons, control characters, leading/trailing dots or reserved Windows names)
- Single-file downloads and the page-wide "Download all" still go flat into `Abseil/Fonts/`
- Saved filenames now use the shown family name too (`Founders Grotesk-300.woff2` instead of `fg-300.woff2`)
- Fixed `sanitize()` in the fonts background: its regex had a mangled control-character range and stripped spaces and hyphens from every name (`FoundersGrotesk`); it now matches the images module (`\u0000-\u001f`)

**Why:**
- Feature request: keep each downloaded family together in its own named folder

**Files Modified:**
- `modules/fonts/background.js`
- `modules/fonts/view.js`
- `README.md`
- `docs/log.md`

---

## 2026-10-25 - Rounded-corner toolbar icon

**Session:** `efa3023f-d1bc-4e82-a4ea-20de4bfc61f2`

**What Changed:**
- New `icons/icon-rounded.svg`: the `icon.svg` mark on a `#F06543` square with rounded corners (`rx="80"` on the 360 canvas, about 22%), corners transparent
- `icons/icon16/32/48/128.png` regenerated from it with `rsvg-convert` (now RGBA), so the Chrome toolbar and extensions page show the rounded icon
- `icon.svg` (the square Figma favicon) and the popup header are unchanged
- README file tree updated
- First tried a fully round (circle) icon, then switched to rounded corners at the user's request

**Why:**
- Requested: the extension icon in Chrome's toolbar should have rounded corners

**Files Modified:**
- `icons/icon-rounded.svg` (new)
- `icons/icon16.png`, `icons/icon32.png`, `icons/icon48.png`, `icons/icon128.png`
- `README.md`

---

## 2026-10-25 - New logo, icon and accent colour from Figma

**Session:** `efa3023f-d1bc-4e82-a4ea-20de4bfc61f2`

**What Changed:**
- `icon.svg` replaced with the new Figma favicon (node 2:53): white mark on a `#F06543` square. The Figma canvas background rect and layer ids were stripped
- New `logo.svg` from Figma (node 2:55): the standalone mark in black on a transparent background
- `icons/icon16/32/48/128.png` regenerated from `icon.svg` with `rsvg-convert`
- Popup header now shows `icon.svg` directly (sharp at any DPI) instead of `icons/icon32.png`
- Accent colour `--accent` changed from `#ff6a3d` to the new brand `#f06543`. The primary button hover is now `#f37b5e`
- README file tree updated for the new assets

**Why:**
- New brand identity designed in Figma (https://www.figma.com/design/oshCnKabNZES8GjDQWn0Mm/Abseil)

**Files Modified:**
- `icon.svg`
- `logo.svg` (new)
- `icons/icon16.png`, `icons/icon32.png`, `icons/icon48.png`, `icons/icon128.png`
- `popup.html`
- `popup.css`
- `README.md`

---

## 2026-10-25 - "Show in Finder" after downloads complete

**Session:** `67ca3a97-a9aa-4991-88be-90b7667e014e`

**What Changed:**
- New shared popup helper `modules/reveal.js`: `whenComplete(id)` watches a download until it is written to disk (or fails), `lastCompleted(ids)` does the same for a batch, and `showRevealButton()` inserts a "Show in Finder" button (labelled "Show in folder" off macOS) that calls `chrome.downloads.show()`
- Fonts: the button appears next to a file's Download button, next to the family "Download all" in the card heading, and next to the footer "Download all", once that download finishes. Batches reveal their last completed file (they all share one folder)
- Images: same for row downloads and the footer "Download all"
- Pinterest/Behance: the background state now carries `lastId` (last completed download). The view shows a full-width "Show in Finder" button when a run isn't active and at least one file completed
- Footer buttons now sit in a `.foot-actions` group so the extra button lines up beside "Download all"

**Why:**
- Feature request: jump straight to downloaded files instead of hunting through Downloads/Abseil

**Files Modified:**
- `modules/reveal.js` (new)
- `modules/fonts/view.js`
- `modules/images/view.js`
- `modules/pinterest/view.js`, `modules/pinterest/background.js`
- `modules/behance/view.js`, `modules/behance/background.js`
- `popup.css`
- `docs/log.md`

---

## 2026-10-25 - Fonts: real typeface name when the CSS family is an alias

**Session:** `86723d30-f1e1-43e8-a761-78c5a890cc99`

**What Changed:**
- New `nameFromFile()` guesses a typeface name from a font's filename: splits CamelCase/separators, drops weight/style words (Light, SemiBold, Italic, 400…), version tags, hashes and generic words (font, webfont, latin…), e.g. `FoundersGrotesk-Light.woff2` → "Founders Grotesk"
- New `displayName()` uses that guess as the card title only when the CSS family looks like an alias: 3 characters or fewer, or the guess's initials (`fg`). Google Fonts families and unparseable/hashed filenames keep the CSS name
- When the title differs, a muted "CSS name: fg" line sits under it (new `.fam-alias` style); families now sort by the shown name

**Why:**
- On veleyross.wedding the site's minified CSS declares `font-family: fg` / `c`, so Abseil showed "fg" and "c" instead of Founders Grotesk and Canela

**Files Modified:**
- `modules/fonts/view.js`
- `popup.css`
- `docs/log.md`

---

## 2026-10-25 - Fonts: per-family "Download all" button

**Session:** `67ca3a97-a9aa-4991-88be-90b7667e014e`

**What Changed:**
- Each font family card with more than one file now has a small "Download all" button in its heading, next to the used/declared tags
- It sends just that family's files to the existing `downloadAll` background handler, then shows "Saved N" (or "Saved N/M" if some failed) before resetting
- New `.btn-fam` style (compact, sized to sit with the tag pills); `.tags` now centres its items vertically

**Why:**
- Feature request: grab every weight/style/format of one family at once, without downloading the whole page's fonts

**Files Modified:**
- `modules/fonts/view.js`
- `popup.css`
- `docs/log.md`

---

## 2026-10-15 - CLAUDE.md split into general CLAUDE.md + PROJECT.md

**Session:** `f8fad04b-426f-4cf7-8c39-ee01d8036b49`

**What Changed:**
- New `PROJECT.md` holds the project-specific part of the old `CLAUDE.md`, verbatim: the Project Overview and Key Features
- `CLAUDE.md` replaced with the new general template, which imports `PROJECT.md` (`@PROJECT.md`); its Documentation, Plans, Verification and Logging rules replace the older wording of the same rules
- Dropped the empty "Current Project State" placeholder section

**Why:**
- General working rules and project context were mixed in one file. With the split, the general rules can be updated in every project by replacing `CLAUDE.md` whole, while project context stays in `PROJECT.md` (which wins where the two disagree)

**Files Modified:**
- `CLAUDE.md`
- `PROJECT.md` (new)
- `docs/log.md`

---

## 2026-09-27 - Logo and screenshots in README

**What Changed:**
- README now opens with the centred Abseil logo (`icon.svg`)
- Added a Screenshots section: a 2×2 grid of the real toolbar popup (Fonts, Images, Pinterest, Behance)
- Screenshots captured with a puppeteer-core script that opens each sample page in Chrome for Testing and triggers the popup via `chrome.action.openPopup()` (smashingmagazine.com, a Behance curated project, a Pinterest search)

**Why:**
- The GitHub repo page had no visuals

**Files Modified:**
- `README.md`
- `docs/screenshots/fonts.png`, `images.png`, `pinterest.png`, `behance.png` (new)

---

## 2026-09-27 - Images tab, Fonts origin info, README update

**What Changed:**
- New Images module (`modules/images/`): lists every image on the page with thumbnails; open or download each
- Popup shell shows multiple fallback modules (Fonts, Images) as header tabs with keyboard nav, lazy mounting and a remembered last tab
- Fonts collector re-fetches and parses cross-origin stylesheets (following `@import`), so Google Fonts, Typekit and similar families are detected
- Fonts view summarises where families are served from and adds a Google tag linking to the specimen page
- README updated to cover all of the above; added `dev-browser.sh` and `IDEAS.md`

**Why:**
- Feature work: image grabbing on any site, better font detection on CDN-hosted fonts

**Files Modified:**
- `modules/images/*`, `modules/registry.js`, `background.js`
- `popup.html`, `popup.css`, `popup.js`
- `modules/fonts/collector.js`, `modules/fonts/view.js`
- `README.md`, `dev-browser.sh`, `IDEAS.md`, `CLAUDE.md`, `docs/log.md`

---

## 2026-09-27 - Added CLAUDE.md and change log

**What Changed:**
- Added `CLAUDE.md` from the standard project boilerplate, with a short Abseil overview and feature list
- Added this `docs/log.md` change log

**Why:**
- Bring Abseil in line with the other projects' agent instructions and logging conventions

**Files Modified:**
- `CLAUDE.md`
- `docs/log.md`

---
