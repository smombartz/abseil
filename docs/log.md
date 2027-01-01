# Change log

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
