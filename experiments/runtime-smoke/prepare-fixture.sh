#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p experiments/runtime-smoke/assets
cargo run --locked --manifest-path experiments/geometry-fixtures/Cargo.toml --bin export -- "$PWD/experiments/runtime-smoke/assets/directional.glb"
sha256sum experiments/runtime-smoke/assets/directional.glb
for stage in initial updated invalid; do
  cp "experiments/data-reload/fixtures/$stage.txt" "experiments/runtime-smoke/assets/reload-$stage.ocp"
done
# Restore into an invocation-owned sibling and publish only if absent.
# Existing generated lab data is never silently overwritten.
stage=$(mktemp -d experiments/runtime-smoke/assets/.lab-stage-XXXXXX)
trap 'rm -rf "$stage"' EXIT
node tools/restore-lab-assets.mjs "$stage/lab"
if [[ -e experiments/runtime-smoke/assets/lab ]]; then
  diff -r "$stage/lab" experiments/runtime-smoke/assets/lab
else
  mv "$stage/lab" experiments/runtime-smoke/assets/lab
fi
