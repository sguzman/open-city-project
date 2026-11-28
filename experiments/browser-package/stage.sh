#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
selection="$PWD/experiments/browser-package/stage-selection.json"
test "$(jq -r .status "$selection")" = staging-only
package=$(jq -er .package_run "$selection")
browser=$(jq -er .browser_run "$selection")
artifact=$(jq -er .artifact_id "$selection")
revision=$(jq -er .source_revision "$selection")
digest=$(jq -er .artifact_sha256 "$selection")
size=$(jq -er .archive_bytes "$selection")
repo="${GITHUB_REPOSITORY:?}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
gh api "repos/$repo/actions/runs/$package" > "$tmp/package.json"
gh api "repos/$repo/actions/runs/$browser" > "$tmp/browser.json"
gh api "repos/$repo/actions/runs/$package/artifacts" > "$tmp/artifacts.json"
jq -e --arg rev "$revision" '.conclusion=="success" and .head_branch=="main" and .head_sha==$rev and .path==".github/workflows/runtime-browser.yml"' "$tmp/package.json" >/dev/null
jq -e '.conclusion=="success" and .event=="workflow_run" and .path==".github/workflows/runtime-browser-execution.yml"' "$tmp/browser.json" >/dev/null
jq -e --argjson id "$artifact" --arg digest "sha256:$digest" --argjson size "$size" 'any(.artifacts[]; .id==$id and .digest==$digest and .size_in_bytes==$size and .expired==false and .name=="runtime-browser-smoke")' "$tmp/artifacts.json" >/dev/null
gh api "repos/$repo/actions/artifacts/$artifact/zip" > "$tmp/package.zip"
printf '%s  %s\n' "$digest" "$tmp/package.zip" | sha256sum -c -
test "$(wc -c < "$tmp/package.zip")" -eq "$size"
test ! -e _site
mkdir -p _site
cp -a docs/. _site/
cp project/registry.json _site/registry.json
cp LICENSE _site/LICENSE
test -s _site/index.html
test ! -e _site/demo
mkdir _site/demo
unzip -q "$tmp/package.zip" -d _site/demo
(
  cd _site/demo
  sha256sum -c SHA256SUMS
  jq -e --arg rev "$revision" --arg profile "$(jq -r .profile "$selection")" --argjson bytes "$(jq -r .wasm_bytes "$selection")" '.revision==$rev and .profile==$profile and .wasm_bytes==$bytes' build.json
)
cmp docs/index.html _site/index.html
cmp project/registry.json _site/registry.json
cmp LICENSE _site/LICENSE
echo "OCP_BROWSER_STAGE_VERIFIED artifact=$artifact package_run=$package browser_run=$browser"
