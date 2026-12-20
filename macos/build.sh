#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -d /Library/Developer/CommandLineTools/SDKs ]]; then
 export DEVELOPER_DIR=/Library/Developer/CommandLineTools
fi
out="$PWD/outputs/macos"
app="$out/Forge Uthandi.app"
contents="$app/Contents"
icons="$out/Forge.iconset"
mkdir -p "$icons"
for arch in arm64 x86_64;do
 swiftc -O -target "$arch-apple-macos14.0" macos/main.swift -o "$out/$arch"
done
rm -rf "$app"
mkdir -p "$contents/MacOS" "$contents/Resources"
lipo -create "$out/arm64" "$out/x86_64" -output "$contents/MacOS/ForgeUthandi"
cp macos/Info.plist "$contents/"
for size in 16 32 128 256 512;do
 for scale in 1 2;do
   suffix=""; if [[ $scale == 2 ]];then suffix="@2x";fi
   sips -Z "$((size*scale))" meridian-drive/icons/icon-512.png --out "$icons/icon_${size}x${size}$suffix.png" >/dev/null
 done
done
iconutil -c icns "$icons" -o "$contents/Resources/Forge.icns"
node build-release.mjs --mac
mv "$out/game" "$contents/Resources/Game"
codesign --force --sign "${MAC_SIGN_IDENTITY:--}" --options runtime "$app"
codesign --verify --strict --deep --verbose=2 "$app"
lipo -archs "$contents/MacOS/ForgeUthandi"
