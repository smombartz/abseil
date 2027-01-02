# Chrome Web Store listing: draft

Text to paste into the Developer Dashboard, based on version 1.0.1.

## Before the first upload

- [x] Manifest description is within the 132-character limit (`package.sh` now checks it).
- [x] `./package.sh` also writes `dist/abseil-<version>-store.zip`, with `manifest.json` at the top level. Upload that one.
- [x] Landing page and README no longer say "no network calls of its own", so they match the privacy policy.
- [x] Four 1280×800 screenshots.
- [ ] **Publish the privacy policy** (`site/privacy/index.html`). It goes live when `main` is pushed.
- [ ] **Pick the address.** The URLs below use `abseil.vercel.app`. `abseil.mombartz.com` works too; if you prefer it,
      change the homepage and privacy policy URLs here and in `privacy-policy.md`.
- [ ] **Developer account:** registered, one-time fee paid, contact email verified.

## Store listing tab

**Name:** Abseil

**Summary** (from the manifest, max 132 characters):
Save the fonts, images and colors of any page, take screenshots, and download whole Pinterest boards and Behance projects.

**Category:** Art & Design (Developer Tools would also fit)

**Language:** English

**Description:**

Click the Abseil icon and you get the tools that fit the page you're on.

On any website:

• Fonts: see every font family and file on the page, with a preview and where it's served from. Save one file or a whole family (woff2, woff, ttf, otf, eot).
• Images: see every image, CSS background and icon as a thumbnail with its dimensions. Hide the small ones, then open or download one, or download them all.
• Colors: see every color as a hex code, with use counts and CSS variable names. Copy one, or export the list as Figma swatches (.svg) or CSS variables (.css).
• Screenshot: save the visible area or the full page as a PNG named after the site and the time.

On a Pinterest board: download every pin on the board at the highest resolution available.

On a Behance project: download every image in the project, at the original upload size where Behance offers it.

Pinterest and Behance downloads keep going after you close the popup, and you can stop them at any time. Everything is saved to an Abseil folder inside your Downloads folder.

Private by design: Abseil has no servers, accounts, analytics or tracking. It reads the page in your browser and sends nothing to its developer. To show previews and save files, it requests them from the sites that host them.

Good to know: some sites block downloads or previews of their files. Very long pages are cut off at 25,000 pixels in full-page screenshots. Abseil can't run on Chrome's own pages or the Chrome Web Store.

Fonts and images belong to their creators. Check the license before you use what you save.

Abseil is an independent extension. It isn't made or endorsed by Pinterest, Behance, Adobe, Figma or Google.

**Graphics:**

- Icon 128×128: `icons/icon128.png` is in the package already.
- Screenshots: upload the numbered files `1-fonts-1280x800.png` to `4-screenshot-1280x800.png` from
  `docs/store/screenshots/`, in that order, in the **Screenshots** field. If the store refuses them, use the same four in
  `640x400/`. Those are the only two sizes it takes. The promo tile fields need other sizes (440×280 and 1400×560), and
  the older images in `docs/screenshots/` are for the README only.
  Remake them with `./package.sh && node docs/store/make-screenshots.mjs`. They show the landing page and a Wikimedia
  Commons page of Hokusai prints (public domain). The files without a number are the first versions.
- Still to make, optional: a fifth screenshot of a Pinterest board download, with a board whose content you may show.
- Still to make, optional: small promo tile, 440×280; marquee tile, 1400×560.

**Homepage URL:** https://abseil.vercel.app/

**Support URL:** https://github.com/smombartz/abseil/issues

## Privacy practices tab

**Single purpose:**
Abseil saves the visual assets of the page the user is viewing: its fonts, images and colors, a screenshot of it, or the images of a Pinterest board or Behance project.

**Permission justifications:**

| Permission | Justification |
|---|---|
| activeTab | Reads the address of the current tab when the user opens the popup, to show the tools that fit that page, and gives access to that page. |
| scripting | Runs Abseil's packaged scripts in the current page to list its fonts, images and colors, to fetch a font the user chose to save, and to scroll the page during a full-page screenshot. |
| downloads | Saves the files the user chooses to the Downloads folder, shows progress for board and project downloads, and opens a finished file's location. |
| Host permission (`<all_urls>`) | The user can open Abseil on any website, and a page's fonts, images and stylesheets often come from other domains and embedded frames. Access is needed to read those frames, load font previews, check the file type of images without an extension, and capture every step of a full-page screenshot, which continues after the popup closes. |
| Content scripts (Pinterest and Behance) | Board and project downloads scroll the page to load every image and must continue after the popup closes. The scripts do nothing until the user presses Download. |

**Remote code:** No, I am not using remote code. (All scripts are in the package. Abseil fetches CSS, fonts and images as
data and never runs them as code.)

**Data usage:** tick **Website content**, and nothing else. Abseil reads page content (fonts, images, colors, screen
captures) to do what the user asked. None of it goes to the developer, but the store's
[user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) asks for disclosure even when
data is only processed on the device.

Certify all three statements: not sold to third parties, not used for unrelated purposes, not used for
creditworthiness or lending.

**Privacy policy URL:** https://abseil.vercel.app/privacy/ (`site/privacy/index.html`)

## Test instructions tab

No account is needed for the main tools.

1. Open any public website, for example https://www.wikipedia.org/, and click the Abseil icon. The Fonts, Images, Colors
   and Screenshot tabs appear in the popup.
2. Images: press the download button on any row. The file is saved in Downloads/Abseil/Images/.
3. Screenshot: press "Full page". The page scrolls, then a PNG is saved in Downloads/Abseil/Screenshots/.
4. Pinterest: open any public board and press the download button. Pinterest may ask you to log in to see the whole board.
5. Behance: open any project (behance.net/gallery/…) and press "Download this project".

## Distribution tab

- Free, all regions.
- Consider **Unlisted** for the first upload, install it from the store link to check it, then switch to Public.

## Review risks

- **Broad site access.** The store says reviews may take longer for extensions that ask for `<all_urls>`. Most reviews
  finish within a few days, some take a few weeks. Contact developer support after three weeks.
- **Pinterest and Behance.** Bulk downloading may conflict with those sites' terms. Read them before submitting. If a
  reviewer or either company objects, those two modules can be removed without touching the other tools.
- **Several tools in one extension.** The store wants a single purpose. Keep the wording "visual assets of the page" the
  same everywhere.
- **Name.** Google has an open-source C++ library called Abseil (abseil.io). Consider a longer store name, such as
  "Abseil: page asset saver", so nobody takes this for a Google product.
