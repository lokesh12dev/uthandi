#!/bin/bash
# Pushes main, creates the Latest GitHub Release (forge-v3), uploads the complete
# 207 MB offline Android APK, and opens the live release page in Google Chrome.
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:-forge-v3}"
APK="outputs/Forge-Uthandi-full.apk"
[ -f "$APK" ] || { echo "Missing $APK — run ./android/build.sh first." >&2; exit 1; }

echo "1/4 Pushing main and tag $TAG to GitHub..."
git push origin main
git tag -f "$TAG"
git push -f origin "$TAG"

echo "2/4 Reading GitHub credentials from macOS Keychain..."
TOKEN=$(printf "protocol=https\nhost=github.com\n\n" | git credential fill | awk -F= '$1=="password"{print $2}')
[ -n "$TOKEN" ] || { echo "No GitHub token found in Keychain." >&2; exit 1; }

REPO=$(git remote get-url origin | sed -E 's#.*github\.com[:/]([^/]+/[^/.]+)(\.git)?$#\1#')
API="https://api.github.com/repos/$REPO/releases"
UPLOAD_BASE="https://uploads.github.com/repos/$REPO/releases"

echo "3/4 Publishing GitHub Release $TAG (Latest) and uploading $(ls -lh "$APK" | awk '{print $5}') APK..."
REL_ID=$(curl -sS -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" "$API/tags/$TAG" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))")
if [ -n "$REL_ID" ]; then
  curl -sS -X DELETE -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" "$API/$REL_ID" >/dev/null
fi

BODY=$(cat <<'JSON'
{
  "tag_name": "TAG_PLACEHOLDER",
  "name": "Forge · The Last Set · Uthandi — Complete Android Game (v3 Ultra HDR)",
  "body": "The complete 3D open-world game in one signed offline APK (207 MB, Android 8.0–16, targetSdk 34, v1+v2+v3 signed).\n\n- **4-Tier Ultra HDR Engine** (Low / Medium / High / Ultra MAX with 2K soft shadows, CAS sharpening, HDR bloom, wet-road reflections)\n- **GTA 6-style cinematic intro**\n- **Full Powers & Combat**: Fly, Flash auto-run, Shield multi-kill boomerang, Storm Hammer, Thunder, Time Slow, long-range lethal weapons\n\n### Install on any Android phone\n1. Download **Forge-Uthandi-full.apk** below (~207 MB).\n2. If you have an older Forge APK installed, uninstall it first.\n3. Open the downloaded file, allow installs from this source once if asked, tap **Install**, and play full screen offline.",
  "draft": false,
  "prerelease": false,
  "make_latest": "true"
}
JSON
)
BODY="${BODY//TAG_PLACEHOLDER/$TAG}"

REL_ID=$(curl -sS -X POST -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  -d "$BODY" "$API" | python3 -c "import sys,json; d=json.load(sys.stdin); assert 'id' in d, d; print(d['id'])")

curl --progress-bar -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/vnd.android.package-archive" \
  --data-binary "@$APK" \
  "$UPLOAD_BASE/$REL_ID/assets?name=Forge-Uthandi-full.apk" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('\nUploaded:', d.get('browser_download_url', d))"

echo "4/4 Opening GitHub Release $TAG in Google Chrome..."
open -a "Google Chrome" "https://github.com/$REPO/releases/tag/$TAG"
