# Abseil Landing — reference

Architecture, integrations, and decisions worth remembering.

## Extension download

- The install section links to `downloads/abseil-<version>.zip`, a copy of the zip that `../package.sh` writes to `../dist/`. The zip is committed here so Vercel serves it as a static file.
- `../package.sh` copies the new zip into `site/downloads/` by itself. When the extension version changes, you still need to update the file name, version and size in the install section of `site/index.html`, and remove the old zip from `site/downloads/`.
- The site lives in `site/` inside the single Abseil repo. Its history was merged in from `smombartz/abseil-landing` (see `docs/plans/2027-01-01-one-repo.md` at the repo root).
