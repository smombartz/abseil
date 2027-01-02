# Reference

## Repo layout: extension and landing page

- One repo. The extension is at the root, so its paths, `package.sh`, tests and "Load unpacked" are unchanged. The landing page is in `site/`.
- The site's history came in with `git merge -s ours --allow-unrelated-histories` plus `git read-tree --prefix=site/` (git subtree is not installed here). The merge commit (`fb21716`) already puts the site's files under `site/`.
- Vercel builds the site with Root Directory `site`. Vercel does not build the extension; the extension zip reaches the site through `site/downloads/`.
- Rules for each part are in `PROJECT.md`. Site logs go to `site/docs/log.md`, site notes to `site/docs/reference.md`.
- Plan: `docs/plans/2027-01-01-one-repo.md`.

## Chrome Web Store

- `docs/store/listing.md` has the text for every dashboard tab, plus the open items before the first upload. The privacy policy is `site/privacy/index.html`, live at https://abseil.mombartz.com/privacy/ once pushed.
- Store limits that affect the code: manifest `description` at most 132 characters, and `manifest.json` at the top level of the zip. `package.sh` checks the first and builds `dist/abseil-<version>-store.zip` for the second.
- `docs/store/make-screenshots.mjs` makes the store screenshots from the packaged extension in headless Chrome for Testing. `chrome.action.openPopup()` opens the real popup, which DevTools can capture but not resize or scale; the script sets the scale for the whole browser instead.
- Requests the extension makes, which the policy must match: stylesheets (`modules/stylesheets.js`, no cookies), font previews (`modules/fonts/view.js`), thumbnails (`modules/images/view.js`, no referrer), font files fetched in the page (`modules/fonts/background.js`, with cookies), `HEAD` for images without an extension (`modules/images/background.js`, with cookies), and the downloads themselves.
- Stored data: only `abseil:pageTab` in the popup's `localStorage`.

## Stylesheet reader (`modules/stylesheets.js`)

- Shared by Fonts and Colors. Injected just before a collector, in the same `executeScript` call; the collector picks it up from `globalThis.__abseilStylesheets`. The call returns the last file's value, so the collector must stay last.
- `readStylesheets(onRule, sheets)` calls `onRule(rule, baseUrl)` for every rule, including nested groups, `@import`s and cross-origin sheets it can fetch.

## Colors (`modules/colors/`)

- `collector.js` returns raw CSS values. `convert.js` does the rest and has no DOM or `chrome.*`, so it can be tested with `node --test tests/`.
- `color-mix()`, relative colors and unknown color spaces are worked out by a canvas in the popup (`resolveColor` in `view.js`).
- Read property names with `style.item(i)`, not `style[i]`: `@position-try` rules don't support the second form.
- If a collector throws, `executeScript` gives a `null` result and no error. Treat that as a failed scan, not as an empty page.

## Font names (`modules/fonts/model.js`)

- Font files without a readable `@font-face` (added with `new FontFace()`, preloaded, or from a locked stylesheet) are named after their filename. `document.fonts` confirms the name and the "used" tag; it has family, weight and style, but no URL.
- Names are compared by letters and digits only, so "Canela-Deck" matches `CanelaDeck-Bold-Cy-Gr-Web.woff2`. New suffixes that foundries add to filenames go in `NOISE_WORDS`.
- `guessed: true` means only the filename backs the name: the card is tagged "network" and "Used only" hides it.
- Google's hashed filenames are never used as names.
- Not done yet: fetching CORS-blocked stylesheets from the extension, and reading the name table inside the font file (WOFF2 needs a Brotli decoder).

## Font downloads need the page's Referer

- `chrome.downloads.download({ url })` makes the request itself, with no Referer. Some font hosts refuse that: commercialtype.com answers 403 (HTML) without a Referer and serves the font with one. Chrome then reports "File wasn't available onsite".
- So `modules/fonts/background.js` first fetches the file inside the tab with `chrome.scripting.executeScript` (`fetchInPage()`), which sends the page's Referer and cookies, and downloads the result as a `data:` URL. The popup sends `tabId` with each download message.
- If that fails (restricted page, CORS-blocked host, file over ~1.9 MB as a data URL), it falls back to the direct download.
- To check a host: request the font URL with no Referer, then with the page as Referer. Different status codes mean it is hotlink-protected.

## Filter checkboxes

- Fonts ("Used only") and Images ("Hide small") have theirs in the summary row (`.summary-row`), which stays visible when the filter hides everything so it can be unticked. Colors still has its switch in the header.

## Collapsible font families

- Font cards start collapsed. `collapsible()` in `modules/fonts/view.js` keeps the state as `open` on the family object (or the orphans array), so it survives a "Used only" re-render but resets when the popup reopens.
- A family with one file has a "Download" button in its header, because its file row is hidden while collapsed.

## Popup width

400px. Four tabs plus the header switch only just fit; a fifth tab or a longer label needs a new layout.
