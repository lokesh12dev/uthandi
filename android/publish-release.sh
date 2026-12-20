#!/bin/bash
# No destructive replacement. A failed upload leaves the previous release active.
set -euo pipefail
cd "$(dirname "$0")/.."
tag="${1:?Usage: android/publish-release.sh TAG COMMIT}"
commit="${2:?Specify the tested commit}"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
grep -Fq "android:versionName=\"${tag#v}\"" android/AndroidManifest.xml
(cd outputs && shasum -a 256 -c Forge-Uthandi.apk.sha256)
gh release create "$tag" --draft --target "$commit" --title "Forge Uthandi · The Last Set ${tag#v}" --notes-file android/RELEASE.md
gh release upload "$tag" outputs/Forge-Uthandi.apk outputs/Forge-Uthandi.apk.sha256
expected="$(cut -d' ' -f1 outputs/Forge-Uthandi.apk.sha256)"
actual="$(gh release view "$tag" --json assets --jq '.assets[]|select(.name=="Forge-Uthandi.apk")|.digest')"
[[ "$actual" == "sha256:$expected" ]] || { echo "Release checksum mismatch"; exit 1; }
gh release edit "$tag" --draft=false --latest
