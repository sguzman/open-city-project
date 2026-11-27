#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p experiments/runtime-smoke/assets
cargo run --locked --manifest-path experiments/geometry-fixtures/Cargo.toml --bin export -- "$PWD/experiments/runtime-smoke/assets/directional.glb"
sha256sum experiments/runtime-smoke/assets/directional.glb
