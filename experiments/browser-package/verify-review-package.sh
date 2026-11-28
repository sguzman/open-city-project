#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
selection=experiments/browser-package/notices/integrated-selection.json
out="$1"
mkdir -p "$out"
test "$(jq -er .status "$selection")" = review-only
run=$(jq -er .package_run "$selection")
package_job=$(jq -er .package_job "$selection")
browser_job=$(jq -er .browser_job "$selection")
artifact=$(jq -er .artifact_id "$selection")
revision=$(jq -er .source_revision "$selection")
digest=$(jq -er .artifact_sha256 "$selection")
bytes=$(jq -er .archive_bytes "$selection")
repo="${GITHUB_REPOSITORY:?}"
gh api "repos/$repo/actions/runs/$run" > "$out/run.json"
gh api "repos/$repo/actions/jobs/$package_job" > "$out/package-job.json"
gh api "repos/$repo/actions/jobs/$browser_job" > "$out/browser-job.json"
gh api "repos/$repo/actions/artifacts/$artifact" > "$out/artifact.json"
jq -e --arg rev "$revision" '.conclusion=="success" and .head_sha==$rev and .event=="pull_request" and .path==".github/workflows/runtime-browser.yml"' "$out/run.json" >/dev/null
for job in package browser; do
  jq -e --argjson run "$run" '.conclusion=="success" and .run_id==$run' "$out/$job-job.json" >/dev/null
done
jq -e --argjson run "$run" --arg digest "sha256:$digest" --argjson bytes "$bytes" '.workflow_run.id==$run and .digest==$digest and .size_in_bytes==$bytes and .expired==false and .name=="runtime-browser-smoke"' "$out/artifact.json" >/dev/null
gh api "repos/$repo/actions/artifacts/$artifact/zip" > "$out/package.zip"
printf '%s  %s\n' "$digest" "$out/package.zip" | sha256sum -c -
test "$(wc -c < "$out/package.zip")" -eq "$bytes"
# Review only, no public staging or release.
mkdir "$out/package"
unzip -q "$out/package.zip" -d "$out/package"
(
 cd "$out/package"
 sha256sum -c SHA256SUMS > ../package-verification.log
 find . -type f -print0 | sort -z | xargs -0 sha256sum > ../package-file-hashes.tsv
)
jq -e --arg profile "$(jq -r .profile "$selection")" --argjson bytes "$(jq -r .wasm_bytes "$selection")" --arg rev "$(jq -er .build_revision "$selection")" '.profile==$profile and .wasm_bytes==$bytes and .revision==$rev' "$out/package/build.json" >/dev/null
cp "$out/package/build.json" "$out/build.json"
# Keep identity and full file hashes; original package already lives in its own artifact.
echo "OCP_REVIEW_PACKAGE_VERIFIED artifact=$artifact source=$revision"
