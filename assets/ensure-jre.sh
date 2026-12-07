#!/bin/bash
# Usage: ensure-jre.sh <java feature release> <install dir>
# A failed refresh can use an installed JRE, never a partial replacement.
set -euo pipefail

release=$1
dest=$2
marker=.adoptium-release
# The previous JRE survives staging cleanup until activation succeeds.
previous=$dest.previous
staging=$dest.staging
candidate=$staging/jre

fetch() { curl -fsSL --connect-timeout 60 --speed-time 60 --speed-limit 1 "$@"; }
has_java() { [ -f "$1/bin/java" ] && [ -x "$1/bin/java" ]; }
distrust_emsign() { bash "$(dirname -- "$0")/distrust-emsign.sh" "$1"; }

restore_previous() {
  if [ ! -e "$dest" ] && [ -e "$previous" ]; then
    mv -T -- "$previous" "$dest"
  fi
}

stage_jre() {
  local metadata=$1 name=$2 archive=$staging/jre.tar.gz link checksum
  rm -rf -- "$staging" || return
  mkdir -p -- "$candidate" || return
  link=$(jq -r .package.link <<<"$metadata") || return
  checksum=$(jq -r .package.checksum <<<"$metadata") || return
  echo "ensure-jre: preparing $name" >&2
  fetch -o "$archive" -- "$link" || return
  printf '%s  %s\n' "$checksum" "$archive" | sha256sum -c --quiet - || return
  tar -xzf "$archive" -C "$candidate" --strip-components=1 || return
  has_java "$candidate" || return
  distrust_emsign "$candidate" || return
  printf '%s\n' "$name" >"$candidate/$marker"
}

activate_jre() {
  if [ -e "$dest" ]; then
    rm -rf -- "$previous" || return
    mv -T -- "$dest" "$previous" || return
  fi
  mv -T -- "$candidate" "$dest"
}

ensure_jre() {
  local latest name cached failure=
  cached=$(cat "$dest/$marker" 2>/dev/null || true)
  if latest=$(fetch --max-time 60 "https://api.adoptium.net/v3/assets/latest/$release/hotspot?architecture=$arch&image_type=jre&os=linux&vendor=eclipse" |
    jq -ce '.[0] | select(.release_name and .binary.package.link and .binary.package.checksum) | {release_name, package: .binary.package}'); then
    name=$(jq -r .release_name <<<"$latest")
    if ! has_java "$dest" || [ "$cached" != "$name" ]; then
      if stage_jre "$latest" "$name" && activate_jre; then
        return
      fi
      restore_previous
      failure="could not install $name"
    fi
  else
    failure="could not check Adoptium for Java $release"
  fi

  if [ -n "$failure" ]; then
    if ! has_java "$dest"; then
      echo "ensure-jre: $failure; no cached runtime" >&2
      return 1
    fi
    echo "ensure-jre: $failure; keeping ${cached:-the installed runtime}" >&2
  fi
  distrust_emsign "$dest"
}

case "$(uname -m)" in
  x86_64) arch=x64 ;;
  aarch64) arch=aarch64 ;;
  *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac

trap 'rm -rf -- "$staging"' EXIT
restore_previous
ensure_jre
rm -rf -- "$previous"
