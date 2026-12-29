#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d "${TMPDIR:-/tmp}/breakrush-check.XXXXXXXX")
mount="$tmp/disk"
mkdir -p "$mount"
hdiutil attach -readonly -mountpoint "$mount" -nobrowse -noautoopen dist/BreakRush-macOS-Universal.dmg
trap 'hdiutil detach "$mount" && rm -rf "$tmp"' EXIT
app="$tmp/Break Rush.app"
ditto "$mount/Break Rush.app" "$app"
codesign --verify --strict --verbose=2 "$app"
xcrun lipo "$app/Contents/MacOS/BreakRush" -verify_arch arm64 x86_64
cmp dist/breakrush/index.html "$app/Contents/Resources/index.html"
"$app/Contents/MacOS/BreakRush" --self-test
