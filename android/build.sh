#!/bin/bash
# Build only the self-contained APK. Never publish a URL wrapper.
set -euo pipefail
cd "$(dirname "$0")"
[[ $# == 0 ]] || { echo "Use ./android/build.sh without arguments";exit 1; }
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

KEYSTORE="${FORGE_KEYSTORE:-../outputs/android-signing/release.p12}"
KEYALIAS="${FORGE_KEYALIAS:-forge}"
if [ ! -f "$KEYSTORE" ]; then echo "Missing signing keystore" >&2;exit 1;fi
if [[ -z "${FORGE_STOREPASS:-}" ]];then
  FORGE_STOREPASS="$(cat ../outputs/android-signing/release.pass)"
fi
export FORGE_STOREPASS
(cd .. && node build-release.mjs --android)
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

mkdir -p build/assets
cp -R ../outputs/android-content build/assets/game
(cd build && zip -q -0 -r app-unsigned.apk assets -x '*/.DS_Store')
"$ZIPALIGN" -f -P 16 4 build/app-unsigned.apk build/app-aligned.apk
mkdir -p ../outputs
APK="../outputs/Forge-Uthandi.apk"
"$APKSIGNER" sign --ks "$KEYSTORE" --ks-pass env:FORGE_STOREPASS --ks-key-alias "$KEYALIAS" \
  --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out "$APK" build/app-aligned.apk
"$ZIPALIGN" -c -P 16 4 "$APK"
"$APKSIGNER" verify --verbose --print-certs "$APK"
(cd ../outputs && shasum -a 256 Forge-Uthandi.apk > Forge-Uthandi.apk.sha256)
ls -lh "$APK"
