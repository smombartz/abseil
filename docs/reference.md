# Abseil Landing — reference

Architecture, integrations, and decisions worth remembering.

## Extension download

- The install section links to `downloads/abseil-<version>.zip`, a copy of the zip that `../abseil/package.sh` writes to `../abseil/dist/`. The zip is committed here so Vercel serves it as a static file.
- When the extension version changes: run `./package.sh` in `../abseil`, copy the new zip into `downloads/`, update the file name, version and size in the install section of `index.html`, and remove the old zip.
