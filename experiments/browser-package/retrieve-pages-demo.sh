#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root=$(cd "$(dirname "$0")"; pwd)
pin="$root/pages-release.json"
out=$(realpath -m "${1:?new demo directory}")
test ! -e "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
repo="${GITHUB_REPOSITORY:?}"
tag=$(jq -er .release_tag "$pin")
asset=$(jq -er .release_asset "$pin")
manifest=$(jq -er .manifest_sha256 "$pin")
count=$(jq -er .manifest_entries "$pin")
archive="$tmp/$asset"
verify() {
  local dir="$1"
  test -z "$(find "$dir" -type l -print -quit)"
  printf '%s  %s\n' "$manifest" "$dir/SHA256SUMS" | sha256sum -c -
  test "$(wc -l < "$dir/SHA256SUMS")" = "$count"
  (cd "$dir"; sha256sum -c SHA256SUMS >/dev/null; find . -type f ! -path './SHA256SUMS' -print0 | sort -z | xargs -0 sha256sum | cmp - SHA256SUMS)
  (cd "$dir/r01"; sha256sum -c SHA256SUMS >/dev/null)
}
if gh release view "$tag" --repo "$repo" --json assets > "$tmp/release.json" 2>/dev/null && jq -e --arg name "$asset" 'any(.assets[]; .name == $name)' "$tmp/release.json" >/dev/null; then
  gh release download "$tag" --repo "$repo" --pattern "$asset" --dir "$tmp"
else
  id=$(jq -er .stage_artifact_id "$pin")
  sha=$(jq -er .stage_sha256 "$pin")
  gh api "repos/$repo/actions/artifacts/$id/zip" > "$tmp/stage.zip"
  printf '%s  %s\n' "$sha" "$tmp/stage.zip" | sha256sum -c -
  unzip -q "$tmp/stage.zip" -d "$tmp/stage"
  if [[ "$tag" == "m01-r01-diagnostic-v2" ]]; then
    mv "$tmp/stage" "$tmp/public"
  else
    bash "$root/prepare-pages-demo.sh" "$tmp/stage" "$tmp/public"
  fi
  verify "$tmp/public"
  (cd "$tmp/public"; zip -q -r "$archive" .)
  # Durable release asset: no replacement or clobber of an existing asset.
  if gh release view "$tag" --repo "$repo" >/dev/null 2>&1; then
    gh release upload "$tag" "$archive" --repo "$repo"
  else
    gh release create "$tag" "$archive" --repo "$repo" --target "${GITHUB_SHA:?}" --prerelease --title "R01 technical diagnostic ${tag##*-}" --notes "Free experimental browser diagnostic, not a playable game or production release. Exact runtime and third-party notices are included. The release manifest is pinned in experiments/browser-package/pages-release.json."
  fi
  rm "$archive"
  gh release download "$tag" --repo "$repo" --pattern "$asset" --dir "$tmp"
fi
mkdir -p "$(dirname "$out")"
unzip -q "$archive" -d "$out"
verify "$out"
echo "OCP_PAGES_RELEASE_VERIFIED tag=$tag files=$count"
