# Screenshot tool

Take a screenshot of the current page (visible area or full page) and save it as
`<host>-<YYYYMMDD>_<HHMM>.png`, e.g. `listenlabs.org-20261130_1452.png`.

## Decisions

- **New module** `modules/screenshot/` (view, background handler, shared `name.js` for the filename).
- **Shown everywhere:** a new `everywhere: true` registry flag. On normal sites it's a third tab next to
  Fonts and Images; on Pinterest/Behance it's a tab next to the specific tool (which stays the default tab there).
- **Visible area:** `chrome.tabs.captureVisibleTab` (PNG). No new permissions: `<all_urls>` already covers it.
- **Full page:** scroll-and-stitch, run by the service worker so it keeps going if the popup closes.
  - Hide scrollbars and force `scroll-behavior: auto` while capturing.
  - Capture frame by frame (Chrome allows 2 captures/sec, so ~550 ms apart).
  - After the first frame, hide `position: fixed/sticky` elements so headers don't repeat.
  - Frames kept as PNG blobs, decoded one at a time into an `OffscreenCanvas` (keeps memory low).
  - Caps: 25,000 CSS px tall; downscale to fit Chrome's canvas limits (32,767 px side, 268 MP area).
  - Restore scroll position, styles and hidden elements afterwards, even on error.
  - Stops if the user switches tabs mid-capture.
- **Not** using `chrome.debugger` (`Page.captureScreenshot`): needs the scary debugger permission and shows a
  "started debugging this browser" bar.
- **Save:** `Downloads/Abseil/Screenshots/<name>.png`, `uniquify` on conflicts. `www.` is dropped from the host.
- Popup shows progress, the saved filename, and "Show in Finder".

## Steps

- [x] `modules/screenshot/name.js`, `background.js`, `view.js`
- [x] Register in `background.js` + `modules/registry.js`; `everywhere` support in `popup.js`
- [x] README, roadmap, log

## Known limits

- Pages that scroll an inner container (not the document) capture as one viewport.
- Fixed elements (cookie banners, chat bubbles) appear once, in the first frame.
- Content wider than the viewport is not captured horizontally.
