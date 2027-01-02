# Abseil Landing — reference

Architecture, integrations, and decisions worth remembering.

## Hosting and domain

- Vercel project `abseil` serves the site at `abseil.vercel.app` and has `abseil.mombartz.com` as its custom domain.
- DNS for `mombartz.com` is in Cloudflare. The subdomain needs its own record: CNAME `abseil` to `f2382622664626af.vercel-dns-016.com`, DNS only (not proxied). Without it, the proxied `*.mombartz.com` wildcard sends the name to another host and visitors get a 526 error.

## Extension download

- The install section links to `downloads/abseil-<version>.zip`, a copy of the zip that `../package.sh` writes to `../dist/`. The zip is committed here so Vercel serves it as a static file.
- `../package.sh` copies the new zip into `site/downloads/` by itself. When the extension version changes, you still need to update the file name, version and size in the install section of `site/index.html`, and remove the old zip from `site/downloads/`.
- The site lives in `site/` inside the single Abseil repo. Its history was merged in from `smombartz/abseil-landing` (see `docs/plans/2027-01-01-one-repo.md` at the repo root).

## Popup mock (`assets/popup-mock.css`, `assets/demo.js`)

- `popup-mock.css` is a generated, scoped copy of the extension's `popup.css`. Regenerate it whenever `popup.css` changes:
  `node site/scripts/scope-popup-css.mjs popup.css site/assets/popup-mock.css` (run from the repo root). The script prefixes every selector with `.abs-popup`, makes body the popup at 400px wide, and fixes its height at 520px.
- `demo.js` copies the markup of `popup.js` and `modules/*/view.js`. When a view's markup or class names change, update the matching part of the demo too. It fakes scans, copies, captures and downloads, so nothing real runs.
- Check the demo after a change: every tab, each switch and button, and the "Try it in the demo" links. The smoke test used for this was a jsdom script kept outside the repo.
