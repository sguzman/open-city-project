#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
crate="$root/experiments/runtime-smoke"
output="$root/experiments/browser-package/dist"
cli_root="${OCP_BINDGEN_ROOT:-$HOME/.cache/open-city/wasm-bindgen-0.2.130}"
expected=$(awk '/^name = "wasm-bindgen"$/ { getline; gsub(/"/, "", $3); print $3; exit }' "$crate/Cargo.lock")
test "$expected" = "0.2.130"
target_dir=$(rustc --print target-libdir --target wasm32-unknown-unknown)
shopt -s nullglob
wasm_std=( "$target_dir"/libstd-*.rlib )
if (( ${#wasm_std[@]} == 0 )); then
  echo "WASM standard library missing: $target_dir" >&2
  exit 1
fi
shopt -u nullglob
if ! test -x "$cli_root/bin/wasm-bindgen" || ! "$cli_root/bin/wasm-bindgen" --version | grep -Fx "wasm-bindgen $expected"; then
  cargo install wasm-bindgen-cli --version "=$expected" --locked --root "$cli_root"
fi
"$cli_root/bin/wasm-bindgen" --version | grep -Fx "wasm-bindgen $expected"
bash "$crate/prepare-fixture.sh"
cd "$crate"
cargo build --locked --target wasm32-unknown-unknown
mkdir -p "$output"
"$cli_root/bin/wasm-bindgen" --target web --out-dir "$output" --out-name smoke target/wasm32-unknown-unknown/debug/open-city-runtime-smoke.wasm
cp "$root/experiments/browser-package/index.html" "$output/index.html"
mkdir -p "$output/assets"
cp "$crate/assets/directional.glb" "$output/assets/directional.glb"
cp "$crate/assets/"reload-*.ocp "$output/assets/"
cd "$output"
test -s smoke.js && test -s smoke_bg.wasm
sha256sum index.html smoke.js smoke_bg.wasm assets/directional.glb assets/reload-*.ocp > SHA256SUMS
wc -c index.html smoke.js smoke_bg.wasm
