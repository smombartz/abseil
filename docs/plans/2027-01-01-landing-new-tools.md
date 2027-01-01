# Landing page: Colors, Screenshot, Images and Fonts updates

## Context
The landing page was written on 2026-10-25. Since then the extension gained a Colors tab and a
Screenshot tool, and Fonts and Images changed. The page mentions none of it, and its live demo
("It's the real interface") shows the old popup. Scope chosen: features in copy and demo, no
picture files. The download zip (1.0.1) already matches the extension code, so it stays.

## Where the work happens
**`~/Code/abseil/site/`, not `~/Code/abseil-landing/`.** The repo merge
(`docs/plans/2027-01-01-one-repo.md`) moved the page there. Its commits are in (latest `94c9cbe`);
only `.dashcode/roadmap.json` is still uncommitted.

## Steps
All paths are under `~/Code/abseil/`.

1. Save this plan to `docs/plans/2027-01-01-landing-new-tools.md` and keep it current.
2. **Popup styles** (`site/assets/popup-mock.css`): regenerate from the current `popup.css` with a
   small script kept in `site/scripts/scope-popup-css.mjs` (every selector prefixed with
   `.abs-popup`, body becomes `.abs-popup` at 400px wide with a fixed 520px height). Also widen
   `.popup-anchor` in `site/assets/site.css` from 384px to 400px.
3. **Demo** (`site/assets/demo.js`), mirroring `modules/*/view.js`:
   - Header tabs Fonts, Images, Colors, Screenshot; arrow keys cycle through the tabs shown.
   - Pinterest and Behance get a second Screenshot tab.
   - Fonts: collapsed families, "Used only" in the summary row, one "network" family, and a
     "Download" button on single-file families.
   - Images: "Hide small" in the summary row, with dimensions on each row.
   - Colors (new): "On the page" and "Only in the stylesheet" cards, Copy per row, "Used only"
     in the header, Export menu (Figma swatches `.svg`, CSS variables `.css`).
   - Screenshot (new): filename preview, Visible area, Full page, fake progress.
4. **Copy** (`site/index.html`), text below. `.tool-grid` in `site/assets/site.css` goes from
   4 columns to 3 (2 on narrow screens, 1 on phones).
5. **Logs and notes**: entry in `site/docs/log.md`; a short section in `site/docs/reference.md` on
   regenerating `popup-mock.css`; tick step "Add the Colors tab to the abseil-landing page" in
   `.dashcode/roadmap.json`.

## Copy (already passed through the humanizer rules)
- **Title:** Abseil: fonts, images, colors and screenshots from any page
- **Meta description:** Abseil is a Chrome extension that rappels into the page you're on and
  brings back its fonts, images and colors, a screenshot, a whole Pinterest board or every image in
  a Behance project.
- **Hero lead:** Abseil is a single toolbar icon for saving fonts, images, colors, screenshots and
  whole boards. Click it and you get the tools that fit the page you're on.
- **Tools eyebrow:** Six tools
- **Fonts:** Every font family and file on the page (woff2, woff, ttf, otf or eot) with a live
  preview and the server it comes from. Families start collapsed, and fonts loaded by JavaScript are
  named from their filenames. Google Fonts families link to their specimen page. Save a single file, or
  a whole family into its own folder.
- **Images:** Every image, CSS background, icon and preview on the page, shown as thumbnails with
  their dimensions. Hide the small ones, open any of them in a tab, or take the lot.
- **Colors** (new, "Any website"): Every color as a hex code, first the ones visible on the page,
  then the ones found only in its stylesheets, with use counts and CSS variable names. Copy one, or
  export the list as Figma swatches (.svg) or CSS variables (.css).
- **Screenshot** (new, "Any page"): The visible area or the full page as a PNG, named after the site
  and the time. It works on local HTML files too.
- **How, step 02:** A Pinterest board or a Behance project gets its own downloader, with Screenshot
  as a second tab.
- **How, step 03:** Any other site gets four tabs side by side: Fonts, Images, Colors and Screenshot.
- **Table, new rows:** Any other website / Colors / `Downloads/Abseil/Colors/<site>.svg` or `.css`;
  Any web page or local file / Screenshot / `Downloads/Abseil/Screenshots/<host>-<date>.png`
- **FAQ, access to all sites:** To read `@font-face` rules and colors from cross-origin frames and
  stylesheets, preview fonts, read image grids on Pinterest and Behance, and capture the tab for
  screenshots. Nothing it reads leaves your browser.
- **FAQ, new:** *What does the "network" tag on a font mean?* The page loaded the font file, but no
  CSS rule names it, so the name on the card comes from the filename.
- **FAQ, new:** *Can it screenshot a file on my computer?* Yes, once you turn on **Allow access to
  file URLs** in Abseil's details. Local files get the Screenshot tool only.

## Verification
- `node --check` on `site/assets/demo.js` and `site/scripts/scope-popup-css.mjs`.
- Smoke test in jsdom (scratchpad, not in the repo): every page context, tab, toggle, Copy, Export,
  Download and Screenshot button runs without errors, and each `data-try` link lands on its tool.
- Serve `site/` locally; `curl` the page, the CSS and JS files, and the zip.
- Nothing is committed or pushed. A push would deploy, so that waits for the user.
- Visual check is the user's job.

## Changes
- Plan saved to `docs/plans/` (the repo copy) as the user asked. The earlier draft said
  `site/docs/plans/`; the repo-level `docs/plans/` is the right place because the plan covers
  the whole repo.
- Built as planned, with one addition: the CSS regeneration script lives in the repo at
  `site/scripts/scope-popup-css.mjs`, so the next regeneration does not depend on a scratch file.
- Pinterest and Behance show the Screenshot tab as a second tab. Their screenshots are in the demo,
  not the copy.
- Roadmap: step "Add the Colors tab to the abseil-landing page" ticked. "Check the look" stays open
  for the user.
- Verification run: jsdom smoke test of every context, tab, switch, button and `data-try` link
  (37 checks, no page errors). Local server returned 200 for the page, demo, CSS and zip.
