#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
selection="$1"
out="$2"
mkdir -p "$out"
repo="${GITHUB_REPOSITORY:?}"
status=$(jq -er .status "$selection")
[[ "$status" == review-only ]]
source_rev=$(jq -er .source_revision "$selection")
package_run=$(jq -er .package_run "$selection")
package_job=$(jq -er .package_job "$selection")
browser_job=$(jq -er .browser_job "$selection")
package_artifact=$(jq -er .artifact_id "$selection")
package_digest=$(jq -er .artifact_sha256 "$selection")
package_bytes=$(jq -er .archive_bytes "$selection")
native_run=$(jq -er .native_run "$selection")
native_job=$(jq -er .native_job "$selection")
native_artifact=$(jq -er .native_artifact_id "$selection")
native_digest=$(jq -er .native_artifact_sha256 "$selection")
native_bytes=$(jq -er .native_artifact_bytes "$selection")
lut_artifact=$(jq -er .lut_evidence_artifact_id "$selection")
lut_digest=$(jq -er .lut_evidence_artifact_sha256 "$selection")
lut_bytes=$(jq -er .lut_evidence_artifact_bytes "$selection")
browser_artifact=$(jq -er .browser_execution_artifact_id "$selection")
browser_digest=$(jq -er .browser_execution_artifact_sha256 "$selection")
browser_bytes=$(jq -er .browser_execution_artifact_bytes "$selection")
verify_artifact() {
  local id="$1" run="$2" name="$3" digest="$4" bytes="$5" label="$6"
  gh api "repos/$repo/actions/artifacts/$id" > "$out/$label-artifact.json"
  jq -e --argjson run "$run" --arg name "$name" --arg digest "sha256:$digest" --argjson bytes "$bytes" '.workflow_run.id==$run and .name==$name and .digest==$digest and .size_in_bytes==$bytes and .expired==false' "$out/$label-artifact.json" >/dev/null
  gh api "repos/$repo/actions/artifacts/$id/zip" > "$out/$label.zip"
  printf '%s  %s\n' "$digest" "$out/$label.zip" | sha256sum -c -
  test "$(wc -c < "$out/$label.zip")" -eq "$bytes"
  mkdir "$out/$label"
  unzip -q "$out/$label.zip" -d "$out/$label"
}
gh api "repos/$repo/actions/runs/$package_run" > "$out/package-run.json"
gh api "repos/$repo/actions/jobs/$package_job" > "$out/package-job.json"
gh api "repos/$repo/actions/jobs/$browser_job" > "$out/browser-job.json"
jq -e --arg rev "$source_rev" '.conclusion=="success" and .head_sha==$rev and .event=="pull_request" and .path==".github/workflows/runtime-browser.yml"' "$out/package-run.json" >/dev/null
for job in package browser; do
  jq -e --argjson run "$package_run" '.conclusion=="success" and .run_id==$run' "$out/$job-job.json" >/dev/null
done
gh api "repos/$repo/actions/runs/$native_run" > "$out/native-run.json"
gh api "repos/$repo/actions/jobs/$native_job" > "$out/native-job.json"
jq -e --arg rev "$source_rev" '.conclusion=="success" and .head_sha==$rev and .event=="pull_request" and .path==".github/workflows/runtime-build.yml"' "$out/native-run.json" >/dev/null
jq -e --argjson run "$native_run" '.conclusion=="success" and .run_id==$run' "$out/native-job.json" >/dev/null
verify_artifact "$package_artifact" "$package_run" runtime-browser-smoke "$package_digest" "$package_bytes" package
verify_artifact "$lut_artifact" "$package_run" lut-free-evidence "$lut_digest" "$lut_bytes" lut-evidence
verify_artifact "$browser_artifact" "$package_run" browser-pr-execution-logs "$browser_digest" "$browser_bytes" browser-execution
verify_artifact "$native_artifact" "$native_run" native-smoke-log "$native_digest" "$native_bytes" native-evidence
# Package integrity and exact build identity.
(
 cd "$out/package"
 sha256sum -c SHA256SUMS > ../package-verification.log
 find . -type f -print0 | sort -z | xargs -0 sha256sum > ../package-file-hashes.tsv
)
jq -e --arg profile "$(jq -r .profile "$selection")" --argjson bytes "$(jq -r .wasm_bytes "$selection")" --arg rev "$(jq -er .build_revision "$selection")" '.profile==$profile and .wasm_bytes==$bytes and .revision==$rev' "$out/package/build.json" >/dev/null
# Locked feature metadata and exact binary comparison evidence.
jq -e '
  [.resolve.nodes[] as $n | .packages[] | select(.id==$n.id and (.name|startswith("bevy"))) | {name,features:$n.features}] as $b |
  ($b|length)>0 and
  ([$b[].features[] | select(.=="tonemapping_luts" or .=="smaa_luts")]|length)==0 and
  any($b[]; .name=="bevy_core_pipeline") and any($b[]; .name=="bevy_anti_alias") and
  any($b[]; .name=="bevy_text" and (.features|index("default_font")!=null)) and
  any($b[]; .name=="bevy_image" and (.features|index("ktx2")!=null))
' "$out/lut-evidence/lut-features.json" >/dev/null
head -n 6 "$out/lut-evidence/lut-binary-comparison.jsonl" > "$out/lut-comparison.jsonl"
jq -s -e '
  length==6 and
  any(.[]; .name=="FiraMono-subset.ttf" and .expected_present==true and .candidate_offset>=0) and
  ( [ .[] | select(.name=="SMAAAreaLUT.ktx2" or .name=="SMAASearchLUT.ktx2" or .name=="Blender_-11_12.ktx2" or .name=="AgX-default_contrast.ktx2" or .name=="tony_mc_mapface.ktx2") | select(.expected_present==false and .candidate_offset==-1) ] | length==5 )
' "$out/lut-comparison.jsonl" >/dev/null
grep -F 'OCP_LUT_FREE_BINARY_VERIFIED old=78248841 new=77534829 absent_luts=5 present_font=1' "$out/lut-evidence/lut-binary-comparison.jsonl" >/dev/null
# Native and browser execution logs must carry all acceptance markers.
grep -F 'OCP_LUT_FREE_CAMERA tonemapping=ReinhardLuminance' "$out/native-evidence/native-smoke.log" >/dev/null
grep -F 'OCP_LUA_ECS_VERIFIED steps=9 commits=2 rollbacks=6 unchanged=1 final=44' "$out/native-evidence/native-smoke.log" >/dev/null
jq -e '
  [.resolve.nodes[] as $n | .packages[] | select(.id==$n.id and (.name|startswith("bevy"))) | {name,features:$n.features}] as $b |
  ($b|length)>0 and
  ([$b[].features[] | select(.=="tonemapping_luts" or .=="smaa_luts")]|length)==0 and
  any($b[]; .name=="bevy_text" and (.features|index("default_font")!=null)) and
  any($b[]; .name=="bevy_image" and (.features|index("ktx2")!=null))
' "$out/native-evidence/lut-native-features.json" >/dev/null
for log in "$out/browser-execution/browser.log" "$out/browser-execution/dpr2/browser.log"; do
  grep -F 'OCP_INSPECTION_PRESETS_VERIFIED assets=5 views=30' "$log" >/dev/null
  grep -F 'OCP_LUA_ECS_VERIFIED steps=9 commits=2 rollbacks=6 unchanged=1 final=44' "$log" >/dev/null
  grep -F 'OCP_LUT_FREE_CAMERA tonemapping=ReinhardLuminance' "$log" >/dev/null
done
for inventory in "$out/browser-execution/captures/capture-inventory.json" "$out/browser-execution/dpr2/captures/capture-inventory.json"; do
  jq -e '.count==17 and (.files|length)==17' "$inventory" >/dev/null
done
test "$(find "$out/browser-execution/captures" -maxdepth 1 -type f -name '*.png' | wc -l)" -eq 17
test "$(find "$out/browser-execution/dpr2/captures" -maxdepth 1 -type f -name '*.png' | wc -l)" -eq 17
mkdir -p "$out/evidence"
cp "$out/package/build.json" "$out/build.json"
cp "$out/package/build.json" "$out/package-file-hashes.tsv" "$out/native-evidence/native-smoke.log" "$out/lut-evidence/lut-features.json" "$out/lut-evidence/lut-binary-comparison.jsonl" "$out/native-evidence/native-build-measurements.log" "$out/native-evidence/native-environment.log" "$out/native-evidence/lut-native-features.json" "$out/evidence/"
cp "$out/browser-execution/browser.log" "$out/evidence/browser-dpr1.log"
cp "$out/browser-execution/dpr2/browser.log" "$out/evidence/browser-dpr2.log"
cp "$out/browser-execution/captures/capture-inventory.json" "$out/evidence/captures-dpr1.json"
cp "$out/browser-execution/dpr2/captures/capture-inventory.json" "$out/evidence/captures-dpr2.json"
cp "$out/native-evidence/native-captures/capture-inventory.json" "$out/evidence/captures-native.json"
for inventory in "$out/native-evidence/native-captures/capture-inventory.json" "$out/browser-execution/captures/capture-inventory.json" "$out/browser-execution/dpr2/captures/capture-inventory.json"; do
  (cd "$(dirname "$inventory")"; jq -r '.files[] | "\(.sha256)  \(.file)"' capture-inventory.json | sha256sum -c - >/dev/null)
done
jq -e '.count==42 and (.files|length)==42' "$out/native-evidence/native-captures/capture-inventory.json" >/dev/null
echo "OCP_LUT_FREE_REVIEW_PACKAGE_VERIFIED source=$source_rev package=$package_artifact native=$native_artifact lut_evidence=$lut_artifact browser_logs=$browser_artifact"
