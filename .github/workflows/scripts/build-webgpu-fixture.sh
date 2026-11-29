#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
root="$PWD"
out="${1:?evidence directory}"
mkdir -p "$out"
crate=experiments/runtime-smoke
# Only this disposable checkout's scripts change. The committed WebGL2 package stays intact.
test -z "$(git status --porcelain --untracked-files=no)"
git rev-parse HEAD > "$out/source-revision.txt"
sha256sum "$crate/Cargo.lock" > "$out/lock-sha256.txt"
(
  cd "$crate"
  cargo metadata --locked --format-version 1 --filter-platform wasm32-unknown-unknown --features bevy/webgpu
) > "$out/webgpu-features.json"
jq -e '
  [.resolve.nodes[] as $n | .packages[] | select(.id==$n.id and (.name|startswith("bevy"))) | {name,features:$n.features}] as $b |
  any($b[]; .name=="bevy" and (.features|index("webgpu")!=null)) and
  any($b[]; .name=="bevy_render" and (.features|index("webgpu")!=null)) and
  ([$b[].features[] | select(.=="tonemapping_luts" or .=="smaa_luts")]|length)==0
' "$out/webgpu-features.json" >/dev/null
echo OCP_WEBGPU_LOCKED_FEATURE_GRAPH_VERIFIED
script=experiments/browser-package/package.sh
test "$(grep -Fc 'cargo build --locked --target wasm32-unknown-unknown' "$script")" -eq 2
sed -i 's/cargo build --locked --target wasm32-unknown-unknown/cargo build --locked --features bevy\/webgpu --target wasm32-unknown-unknown/g; s/size-webgl2-candidate/size-webgpu-candidate/g' "$script"
git diff -- "$script" > "$out/package-script.diff"
OCP_BROWSER_PROFILE=size bash "$script" | tee "$out/build.log"
git restore -- "$script"
sha256sum -c "$out/lock-sha256.txt"
test -z "$(git diff --name-only)"
(
  cd experiments/browser-package/dist
  sha256sum -c SHA256SUMS
  jq -e '.profile=="size-webgpu-candidate"' build.json
)
echo OCP_WEBGPU_PACKAGE_VERIFIED
