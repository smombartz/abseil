# Font downloads that the server refuses ("File wasn't available onsite")

**Status:** in progress, not committed.

**Symptom:** on https://commercialtype.com/catalog/canela/canela_deck/bold, the Fonts tab's download for a JS-loaded font fails. Chrome reports "File wasn't available onsite" and no file is saved.

## Root cause (verified)

- `modules/fonts/background.js` hands the font URL to `chrome.downloads.download({ url })`. Chrome's download manager fetches it itself, with no Referer from the page.
- The site's font server is hotlink-protected. Checked with the Node `fetch` against `https://commercialtype.com/webfonts/canela_deck/CanelaDeck-Bold-Web.woff2` (the URL the site's own `font_loader` builds):
  - no Referer: HTTP 403, `text/html` (239 bytes)
  - Referer = the catalog page or the site root: HTTP 200, `font/woff2` (35,501 bytes)
- The page itself gets the file because its own `FontFace` loads send the page's Referer. The extension's download does not.
- The Chrome message matches a server refusal. I have not checked which Chrome error code maps to that label.

## Approach

Fetch the bytes from inside the tab, where the page's Referer and cookies apply, and pass the result to `chrome.downloads` as a `data:` URL. The existing download path (folder, `conflictAction`, "Show in Finder") stays as it is.

- `view.js` sends `tabId: tab.id` with `download` and `downloadAll`.
- `background.js`: `downloadOne(item, folder, tabId)` first runs `chrome.scripting.executeScript({ target: { tabId }, func })`. The function does `fetch(url, { credentials: "include" })`, reads the body as a base64 `data:` URL, and returns it.
- If the in-tab fetch fails (no tab, restricted page, CORS-blocked host, network error) or the data URL is too long, fall back to today's direct `chrome.downloads` call. Nothing that works today should break.
- The `data:` length limit is a guard: Chromium rejects URLs over about 2 MB, and base64 adds a third. Files above roughly 1.5 MB fall back to the direct download.

Not chosen: `chrome.downloads` `headers` (Chrome's support for Referer is unconfirmed), and declarativeNetRequest rules (more permissions, and it is unclear whether they apply to downloads).

## Steps

- [x] `view.js`: send `tabId` in the three download messages
- [x] `background.js`: in-tab fetch to data URL, with fallback
- [x] Check syntax (`node --check`) and run `node --test tests/` (29/29 pass)
- [x] Check the in-tab fetch logic against the live URL in Node (403 without Referer, 200 with it, bytes and `wOF2` magic match)
- [x] `docs/log.md`, `docs/reference.md`
- [ ] Sascha checks the download in Chrome (not tested in a browser here: `chrome.scripting` and `chrome.downloads` with a data URL)

## Changes

- Plan written after the root cause was confirmed with the 403/200 check above.
- The Chrome `headers` option was not used: searching did not confirm that Chrome accepts a Referer there.
