#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p experiments/runtime-smoke/assets
cargo run --locked --manifest-path experiments/geometry-fixtures/Cargo.toml --bin export -- "$PWD/experiments/runtime-smoke/assets/directional.glb"
sha256sum experiments/runtime-smoke/assets/directional.glb
for stage in initial updated invalid; do
  cp "experiments/data-reload/fixtures/$stage.txt" "experiments/runtime-smoke/assets/reload-$stage.ocp"
done
