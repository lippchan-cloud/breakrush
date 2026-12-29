#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node build.js
tmp=$(mktemp -d "${TMPDIR:-/tmp}/breakrush.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
app="$tmp/volume/Break Rush.app"
contents="$app/Contents"
iconset="$tmp/BreakRush.iconset"
mkdir -p "$contents/MacOS" "$contents/Resources" "$iconset"
cp desktop/macos/Info.plist "$contents/Info.plist"
plutil -lint "$contents/Info.plist"
cp dist/breakrush/index.html "$contents/Resources/"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" desktop/icons/icon.png --out "$iconset/icon_${size}x${size}.png" >/dev/null
  sips -z "$((size*2))" "$((size*2))" desktop/icons/icon.png --out "$iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$iconset" -o "$contents/Resources/BreakRush.icns"
for arch in arm64 x86_64; do
  xcrun swiftc -O -target "$arch-apple-macosx12.0" desktop/macos/main.swift -o "$tmp/$arch"
done
xcrun lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$contents/MacOS/BreakRush"
xcrun lipo -archs "$contents/MacOS/BreakRush"
codesign --sign - --force --timestamp=none "$app"
codesign --verify --strict --verbose=2 "$app"
ln -s /Applications "$tmp/volume/Applications"
hdiutil create -ov -fs HFS+ -format UDZO -volname 'Break Rush' -srcfolder "$tmp/volume" dist/BreakRush-macOS-Universal.dmg
hdiutil verify dist/BreakRush-macOS-Universal.dmg
