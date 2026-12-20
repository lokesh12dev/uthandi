#!/bin/bash
# Builds the Forge Android app.
#   ./build.sh          complete offline game APK (all release assets inside)
#   ./build.sh --shell  tiny shell APK that opens the live site
# Needs a JDK and an Android SDK with build-tools and a platform.
set -euo pipefail
cd "$(dirname "$0")"

MODE=full
[ "${1:-}" = "--shell" ] && MODE=shell

SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
if [ -z "$SDK" ] || [ ! -d "$SDK" ]; then
  for candidate in /Applications/Unity/Hub/Editor/*/PlaybackEngines/AndroidPlayer/SDK "$HOME/Library/Android/sdk"; do
    [ -d "$candidate/build-tools" ] && SDK="$candidate" && break
  done
fi
[ -n "$SDK" ] && [ -d "$SDK/build-tools" ] || { echo "No Android SDK found. Set ANDROID_HOME." >&2; exit 1; }

BT="$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)"
PLATFORM="$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)/android.jar"
AAPT2="$BT/aapt2"
D8="$BT/d8"
ZIPALIGN="$BT/zipalign"
APKSIGNER="$BT/apksigner"
[ -x "$AAPT2" ] && [ -x "$D8" ] && [ -x "$APKSIGNER" ] || { echo "build-tools missing aapt2/d8/apksigner" >&2; exit 1; }

KEYSTORE="${FORGE_KEYSTORE:-../outputs/android-signing/forge.jks}"
STOREPASS="${FORGE_STOREPASS:-forgeuthandi}"
KEYALIAS="${FORGE_KEYALIAS:-forge}"

rm -rf build
mkdir -p build/gen build/obj build/dex res/drawable-nodpi
[ -f res/drawable-nodpi/ic_launcher.png ] || cp ../meridian-drive/icons/icon-512.png res/drawable-nodpi/ic_launcher.png

"$AAPT2" compile --dir res -o build/res.zip
"$AAPT2" link -o build/app-unsigned.apk -I "$PLATFORM" \
  --manifest AndroidManifest.xml -R build/res.zip --java build/gen --auto-add-overlay

javac --release 11 -classpath "$PLATFORM:build/gen" \
  -d build/obj build/gen/app/forge/uthandi/R.java $(find src -name '*.java')

"$D8" --release --min-api 26 --lib "$PLATFORM" --output build/dex $(find build/obj -name '*.class')
(cd build/dex && zip -q ../app-unsigned.apk classes.dex)

if [ "$MODE" = full ]; then
  [ -d ../public ] || (cd .. && node build-release.mjs)
  mkdir -p build/assets
  cp -R ../public build/assets/game
  rm -f build/assets/game/forge.apk build/assets/game/download.html build/assets/game/sw.js
  (cd build && zip -q -0 -r app-unsigned.apk assets)
  echo "Bundled $(du -sh build/assets/game | cut -f1) of game files"
fi

"$ZIPALIGN" -f -p 4 build/app-unsigned.apk build/app-aligned.apk

if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$STOREPASS" -keypass "$STOREPASS" \
    -alias "$KEYALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Forge Uthandi, O=M Lokesh, C=IN" >/dev/null
  echo "Created signing key at $KEYSTORE. Keep it to update the app later."
fi

"$APKSIGNER" sign --ks "$KEYSTORE" --ks-pass "pass:$STOREPASS" --key-pass "pass:$STOREPASS" \
  --ks-key-alias "$KEYALIAS" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out build/Forge-Uthandi.apk build/app-aligned.apk
"$APKSIGNER" verify build/Forge-Uthandi.apk

if [ "$MODE" = full ]; then
  mkdir -p ../outputs
  cp build/Forge-Uthandi.apk ../outputs/Forge-Uthandi-full.apk
  ls -lh ../outputs/Forge-Uthandi-full.apk
else
  cp build/Forge-Uthandi.apk ../meridian-drive/forge.apk
  ls -lh ../meridian-drive/forge.apk
fi
