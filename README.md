<p align="center">
  <img src="icon.svg" alt="Abseil logo" width="96" height="96" />
</p>

<h1 align="center">Abseil</h1>

One Chrome (Manifest V3) extension that rappels into the current page and brings
back what you need. Click the toolbar icon and Abseil shows the right tool for
where you are:

- **Pinterest board** → download every pin at full resolution.
- **Behance project** → download every image in the project at full resolution.
- **Any other website** → four tabs in the header:
  - **Fonts** — list and download the page's fonts (woff2, woff, ttf, otf, eot). The
    summary shows where families are served from (Google, Adobe, Bunny, self-hosted, or
    another host), and Google Fonts families get a **Google** tag linking to their specimen page.
    Families start collapsed (name, preview, download button); click one to see its files.
  - **Images** — list every image (with thumbnails) and open each in a new tab or download it.
  - **Colors** — list every color, first the ones visible on the page, then the ones only in its
    stylesheets, with use counts and CSS variable names. Copy a hex, or export the list as Figma
    swatches (`.svg`) or CSS variables (`.css`).
  - **Screenshot** — save the visible area or the full page as a PNG named after the site and
    the time, e.g. `listenlabs.org-20261130_1452.png`. Also offered as a second tab on
    Pinterest and Behance.

> *Abseil* = to descend on a rope. Abseil rappels down into a page, grabs what's
> worth keeping, and brings it back up.

It merges the former **Font Abseil** and **Pinterest Board Downloader** into a
single tool with one icon and one uniform UI — plus a **Behance** image
downloader — and is built to grow: adding a new capability is a drop-in.

## Landing page

The landing page for the extension is in `site/`: a static site with no build step, deployed
from this repo to Vercel (Root Directory `site`). Open `site/index.html` directly, or run
`dashcode-serve site`. `./package.sh` also copies the packaged zip into `site/downloads/`.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/fonts.png" alt="Fonts tab listing a page's font families and files" width="320" /><br /><sub><b>Fonts</b>: every family and file on the page</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/images.png" alt="Images tab listing page images with thumbnails" width="320" /><br /><sub><b>Images</b>: thumbnails, open or download each</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/pinterest.png" alt="Pinterest board downloader" width="320" /><br /><sub><b>Pinterest</b>: a whole board at full resolution</sub></td>
    <td align="center"><img src="docs/screenshots/behance.png" alt="Behance project downloader" width="320" /><br /><sub><b>Behance</b>: every image in a project</sub></td>
  </tr>
</table>

## Install (unpacked / developer mode)

1. Open **`chrome://extensions`**.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this **`extension/`** folder.
4. Pin **Abseil** to the toolbar.

Works in Chrome, Edge, Brave, and other Chromium browsers.

### Packaged build

```bash
./package.sh
```

Writes two zips to `dist/` (version from `manifest.json`) with only the runtime files: no docs,
design system or dev scripts. `dist/` is git-ignored.

- `abseil-<version>.zip`: unzip it and **Load unpacked** the `abseil-<version>` folder.
- `abseil-<version>-store.zip`: upload it to the Chrome Web Store (`manifest.json` is at the top level).

### Dev browser (one command)

```bash
./dev-browser.sh
```

Opens a throwaway test browser with Abseil already loaded — no manual *Load unpacked* — on
`chrome://extensions` plus a Pinterest tab. After editing files, hit **Reload** on that
extensions tab.

It launches **Chrome for Testing**, not your normal Chrome: Google Chrome ≥ 137 ignores
`--load-extension`. If none is installed, the script fetches one via
`npx @puppeteer/browsers install chrome@stable`. The profile is persistent (logins survive
restarts) and lives at `~/.cache/abseil-dev/profile`; override it with `ABSEIL_DEV_PROFILE`,
`ABSEIL_DEBUG_PORT` (default `9222`, also the CDP port) or `ABSEIL_START_URL`.

`dev-browser.sh` is a dev-only helper — exclude it when zipping for the Web Store.

## How it picks a tool

When you open the popup, the shell (`popup.js`) looks at the active tab's URL and
asks each registered module whether it handles this page. Specific tools are
tried first; **Fonts**, **Images** and **Colors** are `fallback` modules, so they run anywhere a
more specific tool doesn't claim the page. A small badge in the header shows which tool is
active; on an ordinary page it becomes a row of pills that switch between the fallback
tools like tabs (arrow keys work, each tab is mounted lazily and kept alive, and the last
one used is remembered). **Screenshot** is also marked `everywhere`, so on Pinterest and
Behance it joins the specific tool as a second tab (those pages always open on their own tool). Browser-internal pages (`chrome://`, the Web Store, `view-source:`) show
a friendly "can't run here" note instead.

| Page | Tool shown | Downloads to |
|---|---|---|
| `*.pinterest.*` board | Pinterest | `Downloads/Abseil/Pinterest/<board>/` |
| `*.behance.net` project | Behance | `Downloads/Abseil/Behance/<project>/` |
| any other website | Fonts | `Downloads/Abseil/Fonts/` (a family's "Download all": `Fonts/<family>/`) |
| any other website | Images | `Downloads/Abseil/Images/<site>/` |
| any other website | Colors | `Downloads/Abseil/Colors/<site>.svg` or `.css` |
| any web page | Screenshot | `Downloads/Abseil/Screenshots/<host>-<YYYYMMDD>_<HHMM>.png` |
| local file (`file://`) | Screenshot only | `Downloads/Abseil/Screenshots/<file name>-<YYYYMMDD>_<HHMM>.png` (needs **Allow access to file URLs** on in Abseil's details) |

## Architecture

```
extension/
  manifest.json            MV3 manifest (action popup, content script, SW)
  popup.html / popup.css   shared shell + uniform "Abseil" dark theme
  popup.js                 shell: detect context, mount the right module view
  background.js            unified service worker; routes messages by module
  modules/
    registry.js            ordered list of modules (priority + fallback)
    stylesheets.js         stylesheet reader, injected before the Fonts and Colors collectors
    fonts/
      view.js              popup UI (the universal fallback)
      model.js             groups files into families and names them (no DOM, tested in Node)
      collector.js         injected into each page frame; finds the fonts
      background.js        download handler
    pinterest/
      view.js              popup UI (start / stop / progress)
      content.js           declared content script; scrolls + harvests pins
      background.js        download handler (+ 736x fallback)
    behance/
      view.js              popup UI (start / stop / progress) — shares .gal* styles
      content.js           declared content script; scrolls + harvests images
      background.js        download handler (/source/ + displayed-rendition fallback)
    images/
      view.js              popup UI (a tab next to Fonts) — shares the Fonts card styles
      collector.js         injected into each page frame; finds <img>, srcset, CSS bgs, icons
      background.js        download handler (extension from URL, data: MIME, or HEAD)
    colors/
      view.js              popup UI (list, copy, export) — shares the Fonts card styles
      collector.js         injected into each page frame; computed colors + colors declared in CSS
      convert.js           parse to hex, merge, sort, build the SVG/CSS files (no DOM, tested in Node)
      background.js        saves the exported file
    screenshot/
      view.js              popup UI (Visible area / Full page) — shares .gal* styles
      background.js        captureVisibleTab; full page = scroll, capture, stitch on OffscreenCanvas
      name.js              <host>-<YYYYMMDD>_<HHMM>.png, shared by the view and the SW
  icons/                   toolbar icons: PNGs rendered from icons/icon-rounded.svg (icon.svg with rounded corners)
  icon.svg                 app icon / favicon: white mark on #F06543 (also shown in this README and the popup header)
  logo.svg                 standalone logo mark (black, transparent background)
  tests/                   color logic tests: node --test tests/
  docs/screenshots/        popup screenshots used in this README
```

**Message protocol.** Every runtime message carries a `module` field
(`"fonts"` / `"images"` / `"colors"` / `"pinterest"` / `"behance"` / `"screenshot"`). `background.js` is a thin router that
dispatches to that module's `handle()`, so modules never collide on a `type`.
Two injection styles are used deliberately:

- **Fonts**, **Images** and **Colors** inject their `collector.js` on demand
  (`chrome.scripting.executeScript`) so they work on any site without a persistent footprint.
- **Pinterest** and **Behance** use *declared* content scripts, because
  harvesting a large board/project is a long-running, cancellable job that must
  keep running after the popup closes. They share the gallery-downloader UI
  (`.gal*` styles) and the same start/stop/progress shape.

### Adding a new capability (e.g. a Dribbble shot downloader)

1. Create `modules/dribbble/view.js` exporting the module shape:
   `export default { id, label, match({url, host, path}), mount({view, barActions, badge, tab, url, host, path}) }`.
   (For a gallery-style tool, copy `modules/behance/view.js` and swap the host
   regex, labels, and `module` id — it already uses the shared `.gal*` styles.)
2. If it needs page access, add either an injected collector
   (`chrome.scripting`, like Fonts) or a declared content script in
   `manifest.json` (like Pinterest/Behance), plus a `modules/dribbble/background.js`
   exporting `handle(msg, sender, sendResponse)`. Namespace every message with
   `module: "dribbble"`. If it tracks downloads, register its own
   `chrome.downloads.onChanged` listener but guard it on the download ids *it*
   created (as `behance/background.js` does) so module listeners don't collide.
3. Register it in `modules/registry.js` (add to `MODULES`) and in
   `background.js`'s `HANDLERS` table. Order doesn't matter for correctness:
   specific modules are tried before the `{ fallback: true }` modules
   (Fonts, Images, Colors — shown together as header tabs), so a catch-all can't shadow a
   specific tool.

No other file needs to change — the shell, theme, and router are module-agnostic.

## Permissions, and why

| Permission | Why |
|---|---|
| `activeTab` + `scripting` | Inject the font, image and color collectors into the page you're looking at, on demand. |
| `downloads` | Save the files you choose. |
| `host_permissions: <all_urls>` | Read `@font-face` rules from cross-origin frames/stylesheets, preview fonts, (for Pinterest/Behance) read image grids, and capture the tab for screenshots. Nothing is sent to the developer. |

Abseil has no servers and no analytics. It reads the page in your browser, and requests
stylesheets, fonts and images from the sites that host them, to list, preview and save them. It only
acts when you open the popup (or, on Pinterest/Behance, when you press **Download**).

## Notes & limitations

- **Fonts:** sizes show only for same-origin fonts and cross-origin fonts whose
  server sends `Timing-Allow-Origin` (many CDNs, incl. Google's, don't — the file
  still downloads). Live previews need the font server to permit the extension's
  cross-origin request. Cross-origin stylesheets whose `cssRules` are locked (Google
  Fonts, Typekit, Bunny…) are re-fetched and parsed, following `@import`s up to 3 levels
  deep, so their `@font-face` rules and family names still show up. Fonts loaded by JavaScript
  are named after their filename, checked against the fonts the browser has loaded. If only the
  filename is known, the card is tagged **network**; files with no usable name are listed under
  "Other font files".
- **Colors:** colors inside photos and other image files aren't listed. Transparent versions are
  noted on their solid color's row. Stylesheets that block outside reading can hide unused colors;
  visible ones still show. Colors outside sRGB get the nearest ordinary hex. Pages over 25,000
  elements are read up to that limit.
- **Pinterest:** Pinterest changes its DOM regularly. If the popup reports "No
  pin grid found" on a valid board, check the selectors in `getBoardGrid()` in
  `modules/pinterest/content.js`. Keep the tab open (it needn't be focused) while
  large boards scroll. Add your country's Pinterest domain to **both** the
  manifest `content_scripts.matches` and `PINTEREST_HOST` in `view.js` if it's
  missing.
- **Behance:** works on **project (gallery) pages** — open
  `behance.net/gallery/<id>/<slug>` and press **Download this project**. Related
  projects, "more by" thumbnails, and avatars are skipped. Each image is fetched
  at `/source/` (the original upload) with the displayed rendition as a fallback.
  If Behance changes its CDN/DOM, the URL rewrite and selectors live in
  `modules/behance/content.js`.

- **Screenshot:** the full page is captured by scrolling one screen at a time (Chrome allows
  two captures a second, so a long page takes a few seconds) and stitching the frames. Fixed and
  sticky elements (headers, cookie bars) are hidden after the first frame so they don't repeat;
  scrollbars are hidden while capturing. Pages that scroll an inner panel instead of the page
  itself come out as one screen. Very long pages stop at 25,000 CSS px, and huge images are
  scaled down to fit Chrome's canvas limit. Switching tabs mid-capture stops it.

For personal archiving — fonts and images belong to their creators.
```
