#!/bin/bash
# Usage: ensure-jre.sh <java feature release> <install dir>
# Installs the latest Temurin JRE for that release, replacing an installed one once Adoptium publishes
# a newer build, then removes the emSign roots from its cacerts. An installed JRE is kept, outdated or
# not, while Adoptium cannot be reached; with none installed, the script fails and is retried.
set -euo pipefail

release=$1
dest=$2
# The Adoptium release_name (e.g. jdk-21.0.13.1+2) the installed runtime came from.
marker=$dest/.adoptium-release

distrust_emsign() {
  local store=$dest/lib/security/cacerts
  keytool -list -keystore "$store" -storepass changeit |
    { grep -i '^[^ ]*emsign.*trustedCertEntry' || true; } |
    sed -E 's/, [A-Z][a-z]{2} [0-9]{1,2}, [0-9]{4}, trustedCertEntry,.*$//' |
    while IFS= read -r alias; do
      keytool -delete -keystore "$store" -storepass changeit -alias "$alias"
    done
  ! keytool -list -keystore "$store" -storepass changeit | grep -qi emsign
}

installed() { [ -x "$dest/bin/java" ]; }

case "$(uname -m)" in
  x86_64) arch=x64 ;;
  aarch64) arch=aarch64 ;;
  *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac

if ! latest=$(curl -fsSL --max-time 60 "https://api.adoptium.net/v3/assets/latest/$release/hotspot?architecture=$arch&image_type=jre&os=linux&vendor=eclipse" |
  jq -ce '.[0] | select(.release_name and .binary.package.link and .binary.package.checksum) | {release_name, package: .binary.package}'); then
  if installed; then
    echo "ensure-jre: cannot reach Adoptium to check for a newer Java $release; keeping $(cat "$marker" 2>/dev/null || echo 'the installed runtime')" >&2
    distrust_emsign
    exit 0
  fi
  echo "ensure-jre: cannot reach Adoptium to download Java $release" >&2
  exit 1
fi

release_name=$(jq -r .release_name <<<"$latest")
if installed && [ "$(cat "$marker" 2>/dev/null)" = "$release_name" ]; then
  distrust_emsign
  exit 0
fi

mkdir -p "$(dirname "$dest")"
staging=$(mktemp -d "$(dirname "$dest")/.jre.XXXXXX")
trap 'rm -rf "$staging"' EXIT

echo "ensure-jre: installing $release_name" >&2
curl -fsSL "$(jq -r .package.link <<<"$latest")" -o "$staging/jre.tar.gz"
echo "$(jq -r .package.checksum <<<"$latest")  $staging/jre.tar.gz" | sha256sum -c --quiet -
mkdir "$staging/jre"
tar -xzf "$staging/jre.tar.gz" -C "$staging/jre" --strip-components=1
printf '%s\n' "$release_name" >"$staging/jre/.adoptium-release"

# Move the old runtime aside rather than deleting it first, so no window leaves neither in place.
if [ -e "$dest" ]; then mv "$dest" "$staging/previous"; fi
mv "$staging/jre" "$dest"
distrust_emsign
