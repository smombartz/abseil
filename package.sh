#!/usr/bin/env bash
# Package Abseil into two zips with the same files:
#   dist/abseil-<version>.zip        files inside an abseil-<version>/ folder, to unzip and "Load unpacked"
#   dist/abseil-<version>-store.zip  files at the top level, to upload to the Chrome Web Store
#
# Only the files the extension needs at runtime go in (no docs, design-system, screenshots or
# dev scripts).
set -euo pipefail

cd "$(dirname "$0")"

version=$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' manifest.json | head -1)
[ -n "$version" ] || { echo "Could not read version from manifest.json" >&2; exit 1; }

name="abseil-$version"
stage="dist/$name"
zip="dist/$name.zip"
store_zip="dist/$name-store.zip"

rm -rf "$stage" "$zip" "$store_zip"
mkdir -p "$stage"

# Runtime files only.
cp manifest.json background.js popup.html popup.css popup.js icon.svg "$stage/"
mkdir -p "$stage/icons"
cp icons/icon16.png icons/icon32.png icons/icon48.png icons/icon128.png "$stage/icons/"
# Every .js file under modules/, keeping the folder structure.
find modules -name '*.js' | while read -r f; do
  mkdir -p "$stage/$(dirname "$f")"
  cp "$f" "$stage/$f"
done

# Sanity check: every file the manifest names must be in the package.
missing=0
for f in $(grep -oE '"[^"]+\.(js|html|png|css|svg)"' manifest.json | tr -d '"' | sort -u); do
  [ -f "$stage/$f" ] || { echo "Missing from package: $f" >&2; missing=1; }
done
[ "$missing" -eq 0 ] || exit 1

# The store rejects descriptions over 132 characters.
desc=$(sed -n 's/^ *"description": *"\(.*\)",*$/\1/p' manifest.json | head -1)
[ "${#desc}" -le 132 ] || { echo "Manifest description is ${#desc} characters; the store allows 132." >&2; exit 1; }

# Zip with the extension files at the root of a folder named abseil-<version>.
(cd dist && zip -qrX "$name.zip" "$name" -x '*.DS_Store')

# The store wants manifest.json at the top level of the zip.
(cd "$stage" && zip -qrX "../$name-store.zip" . -x '*.DS_Store')

echo "Packaged $zip ($(du -h "$zip" | cut -f1 | tr -d ' '))"
echo "For the Chrome Web Store: $store_zip"
echo "Unpacked copy: $stage"

# The landing page (site/) serves this zip from site/downloads/. Copy it there too.
# Older zips are not deleted: remove them by hand after updating site/index.html.
if [ -d site/downloads ]; then
  cp "$zip" "site/downloads/$name.zip"
  echo "Copied to site/downloads/$name.zip. Update the install section of site/index.html"
  echo "(file name, version, size) and delete the old zip in site/downloads/."
fi
