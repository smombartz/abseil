# Change log

## 2027-01-02 - Privacy wording corrected, 1.0.1 zip rebuilt

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- Privacy section and FAQ: replaced "no network calls of its own" with what Abseil does request, and linked the privacy policy
- `assets/site.css`: link color in the dark privacy section
- `assets/popup-mock.css`: regenerated after a fix in the extension's `popup.css`
- `downloads/abseil-1.0.1.zip`: rebuilt with the shorter manifest description and the popup fix. The version is unchanged

**Why:**
- The old claim was wrong and contradicted the new privacy policy

**Files Modified:**
- `index.html`, `assets/site.css`, `assets/popup-mock.css`, `downloads/abseil-1.0.1.zip`, `docs/log.md`

---

## 2027-01-02 - Privacy policy page

**Session:** `668ff0a6-d134-4ca2-8b4a-a06c4021fa81`

**What Changed:**
- New page `privacy/index.html`: what the extension reads, stores, requests and changes
- Footer of `index.html` links to it
- `assets/site.css`: `.doc` styles for text pages and the footer link color

**Why:**
- The Chrome Web Store needs a public privacy policy URL

**Files Modified:**
- `privacy/index.html` (new)
- `index.html` - footer link
- `assets/site.css` - text page styles
- `docs/log.md` - this entry

---

## 2027-01-02 - Custom domain abseil.mombartz.com

**Session:** `0b341943-8362-4f45-a213-e6f36656af7f`

**What Changed:**
- Added `abseil.mombartz.com` to the Vercel project `abseil` (production)
- Sascha added the matching CNAME record in Cloudflare (DNS only); the domain now serves the site over HTTPS
- Documented hosting and domain setup in `docs/reference.md`

**Why:**
- The site was only reachable at `abseil.vercel.app`. `abseil.mombartz.com` fell through to the `*.mombartz.com` wildcard record, which points at another host, and returned a 526 error

**Files Modified:**
- `docs/reference.md` - new "Hosting and domain" section
- `docs/log.md` - this entry

---

## 2027-01-01 - Landing page: Colors, Screenshot, Images and Fonts updates

**Session:** `4140ef9b-3fd5-4565-bd57-76582118da90`

**What Changed:**
- Copy: title, meta description, hero lead, tools section now "Six tools" with new Colors and Screenshot cards; Fonts and Images cards updated; "How it picks a tool" steps 02 and 03 and the table cover Colors and Screenshot; FAQ access answer mentions colors and screenshots; two new FAQs ("network" tag, screenshots of local files)
- Live demo: the popup now has Fonts, Images, Colors and Screenshot tabs (arrow keys cycle them); Pinterest and Behance get a second Screenshot tab
- Fonts in the demo: families start collapsed, "Used only" sits in the summary row, one "network" family, single-file families have a "Download" button
- Images in the demo: "Hide small" in the summary row, dimensions on each row
- Colors and Screenshot are new in the demo; Export opens a menu with SVG and CSS
- `assets/popup-mock.css` regenerated from the extension's `popup.css` (400px wide); new `scripts/scope-popup-css.mjs` does the regeneration
- Layout: tool grid 3 columns (2 and 1 on narrower screens); popup anchor 400px wide
- Version 1.0.1 zip unchanged; it already matches the extension code

**Why:**
- The page described the extension as of October 2026. Colors, Screenshot and the Fonts and Images changes since then were missing, and the demo showed the old popup

**Files Modified:**
- `index.html` - copy and new tool cards, table rows, FAQ
- `assets/demo.js` - rewritten for the current popup (tabs, Colors, Screenshot, gallery Screenshot tab)
- `assets/popup-mock.css` - regenerated from the extension's `popup.css`
- `assets/site.css` - tool grid and popup width
- `scripts/scope-popup-css.mjs` (new) - regenerates `popup-mock.css`
- `docs/reference.md` - how the popup mock is regenerated
- `docs/plans/2027-01-01-landing-new-tools.md` (repo root, new) - plan
- `.dashcode/roadmap.json` (repo root) - step "Add the Colors tab to the abseil-landing page" ticked

---

## 2027-01-01 - Version 1.0.1 download on the install section

**Session:** `1d24c941-1a62-4dc3-8aaa-aaf99b6cbca7`

**What Changed:**
- Added `downloads/abseil-1.0.1.zip`, the packaged extension from `../abseil/package.sh` (runtime files only)
- Install section: a "Download Abseil 1.0.1 (.zip)" button and a version line under the lead
- Install step 03 now says to choose the unzipped `abseil-1.0.1` folder instead of `extension`
- Added `.download` and `.download-meta` styles to `assets/site.css`

**Why:**
- Visitors need the current version of the extension, packaged for "Load unpacked"; the old step pointed at an `extension` folder that the zip does not contain

**Files Modified:**
- `index.html`
- `assets/site.css`
- `downloads/abseil-1.0.1.zip` (new)

---

## 2026-10-25 - Tools label shortened and set in white

**Session:** `38101576-bc7b-4b5c-933a-9c3361a85598`

**What Changed:**
- Tools section eyebrow now reads "Four tools" instead of "Four tools, one icon"
- Added `.eyebrow-on-sage` (white text) for eyebrows on the sage band, matching the existing `.eyebrow-on-dark` modifier

**Why:**
- User request: shorter label, and the red accent text was weak on the green background

**Files Modified:**
- `index.html`
- `assets/site.css`

---

## 2026-10-25 - Copy pass on the landing page

**Session:** `38101576-bc7b-4b5c-933a-9c3361a85598`

**What Changed:**
- Rewrote prose in `index.html` to remove AI-writing tells: em dashes, staged headlines ("It knows where you are.", "Click once. The page decides."), clipped "nothing else" tails, vague labels ("Specific tools first")
- New headings: "What it brings back." (tools) and "The address picks the tool." (how it works)
- Fonts card now says Google Fonts families link to their specimen page instead of "a Google tag"
- Popup demo strings in `assets/demo.js` left alone, since they mirror the extension UI

**Why:**
- Make the copy read as written by a person and state each point plainly

**Files Modified:**
- `index.html`

---

## 2026-10-25 - Vercel project connected to GitHub

**Session:** `60b3b47d-86de-48ab-9ada-ada5c71377fe`

**What Changed:**
- Created Vercel project `abseil-landing` (team Studio M) and linked this folder to it
- Connected it to GitHub `smombartz/abseil-landing`; pushes to `master` deploy to production
- `vercel link` added `.vercel` to `.gitignore`
- Noted the deploy setup in `PROJECT.md`

**Why:**
- Put the landing page online with deploys on every push

**Files Modified:**
- `.gitignore`
- `PROJECT.md`

---

## 2026-10-25 - Added DashCode starter files and git

**Session:** `60b3b47d-86de-48ab-9ada-ada5c71377fe`

**What Changed:**
- Created the DashCode starter files this folder was missing
- Filled in `PROJECT.md` and `README.md` with what the page is and how it's built
- Initialised git and added `.gitignore` (ignores `.DS_Store` and `design-system/.extraction/`)

**Why:**
- Existing folder added to DashCode

**Files Modified:**
- `CLAUDE.md`
- `PROJECT.md`
- `README.md`
- `docs/reference.md`
- `docs/log.md`
- `docs/plans/`
- `.gitignore`

---
