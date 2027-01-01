#!/usr/bin/env bash
# Package Abseil into dist/abseil-<version>.zip.
#
# The zip holds only the files the extension needs at runtime (no docs, design-system,
# screenshots or dev scripts). Unzip it and use "Load unpacked" in chrome://extensions,
# or upload it as-is to the Chrome Web Store.
set -euo pipefail

cd "$(dirname "$0")"

version=$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' manifest.json | head -1)
[ -n "$version" ] || { echo "Could not read version from manifest.json" >&2; exit 1; }

name="abseil-$version"
stage="dist/$name"
zip="dist/$name.zip"

rm -rf "$stage" "$zip"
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

# Zip with the extension files at the root of a folder named abseil-<version>.
(cd dist && zip -qrX "$name.zip" "$name" -x '*.DS_Store')

echo "Packaged $zip ($(du -h "$zip" | cut -f1 | tr -d ' '))"
echo "Unpacked copy: $stage"

# The landing page (site/) serves this zip from site/downloads/. Copy it there too.
# Older zips are not deleted: remove them by hand after updating site/index.html.
if [ -d site/downloads ]; then
  cp "$zip" "site/downloads/$name.zip"
  echo "Copied to site/downloads/$name.zip. Update the install section of site/index.html"
  echo "(file name, version, size) and delete the old zip in site/downloads/."
fi
