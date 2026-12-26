#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
GODOT="${GODOT:-godot}"
VERSION="${VERSION:-0.1.0}"
node tools/prepare.mjs
"$GODOT" --headless --path . --editor --import --quit
smoke_log="$(mktemp)"
if ! timeout 120 "$GODOT" --headless --path . -- --smoke-test > "$smoke_log" 2>&1 || ! grep -q WILD_SMOKE_OK "$smoke_log" || grep -q "SCRIPT ERROR" "$smoke_log"; then cat "$smoke_log"; rm -f "$smoke_log"; exit 1; fi
cat "$smoke_log"; rm -f "$smoke_log"
mkdir -p dist
"$GODOT" --headless --path . --export-release "Linux x86_64" dist/river-glide.x86_64
smoke_log="$(mktemp)"
if ! timeout 120 ./dist/river-glide.x86_64 --headless -- --smoke-test > "$smoke_log" 2>&1 || ! grep -q WILD_SMOKE_OK "$smoke_log" || grep -q "SCRIPT ERROR" "$smoke_log"; then cat "$smoke_log"; rm -f "$smoke_log"; exit 1; fi
cat "$smoke_log"; rm -f "$smoke_log"
root="$(mktemp -d)"
trap 'rm -rf "$root"' EXIT
install -Dm755 dist/river-glide.x86_64 "$root/opt/river-glide/river-glide.x86_64"
install -Dm755 packaging/river-glide "$root/usr/bin/river-glide"
install -Dm644 packaging/io.github.Omidos.RiverGlide.desktop "$root/usr/share/applications/io.github.Omidos.RiverGlide.desktop"
install -Dm644 packaging/io.github.Omidos.RiverGlide.metainfo.xml "$root/usr/share/metainfo/io.github.Omidos.RiverGlide.metainfo.xml"
install -Dm644 icon.svg "$root/usr/share/icons/hicolor/scalable/apps/io.github.Omidos.RiverGlide.svg"
install -Dm644 assets/CREDITS.txt "$root/usr/share/doc/river-glide/CREDITS.txt"
install -Dm644 packaging/notices/GODOT-LICENSE.txt "$root/usr/share/doc/river-glide/GODOT-LICENSE.txt"
install -Dm644 packaging/notices/GODOT-COPYRIGHT.txt "$root/usr/share/doc/river-glide/GODOT-COPYRIGHT.txt"
mkdir -p "$root/DEBIAN"
cat > "$root/DEBIAN/control" <<CONTROL
Package: river-glide
Version: $VERSION
Architecture: amd64
Maintainer: Omidos
Section: games
Priority: optional
Depends: libc6, libstdc++6, libgcc-s1, libx11-6, libxcursor1, libxinerama1, libxrandr2, libxi6, libgl1, libasound2t64, libpulse0
Recommends: mesa-vulkan-drivers
Description: River Glide 3D native Linux arcade flight game (preview)
 Explore six landscapes and fly a twelve-mission arcade campaign.
 Compatible with Debian 13 based Linux distributions; development preview.
CONTROL
dpkg-deb -Zgzip --root-owner-group -b "$root" "dist/river-glide_${VERSION}_amd64.deb"
sha256sum dist/river-glide.x86_64 "dist/river-glide_${VERSION}_amd64.deb" > dist/SHA256SUMS
