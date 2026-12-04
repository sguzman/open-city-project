#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
mode="${1:-native}"
# Isolated generated workspace; no modification of the gallery manifest or lock.
stage="$root/experiments/cloud-parity/target/stage"
mkdir -p "$stage/src" "$stage/assets"
sed -e '/^\[package\]/a autobins = false' -e "s|path = \"../lunita-probe\"|path = \"$root/experiments/lunita-probe\"|" experiments/runtime-smoke/Cargo.toml > "$stage/Cargo.toml"
printf '\n[[bin]]\nname = "open-city-cloud-parity"\npath = "src/main.rs"\n' >> "$stage/Cargo.toml"
cp experiments/runtime-smoke/Cargo.lock "$stage/Cargo.lock"
cp experiments/cloud-parity/main.rs "$stage/src/main.rs"
node experiments/cloud-parity/prepare-plan.mjs "$stage/src/plan.tsv"
restore=$(mktemp -d "$stage/assets/.restore-XXXXXX")
trap 'rm -rf "$restore"' EXIT
node tools/restore-lab-assets.mjs "$restore/lab"
if [[ -e "$stage/assets/lab" ]]; then diff -r "$stage/assets/lab" "$restore/lab"; else mv "$restore/lab" "$stage/assets/lab"; fi
case "${OCP_CLOUD_TEXTURE_VARIANT:-v1}" in
 v1) node experiments/cloud-parity/generate-clouds.mjs "$stage/assets/cloud" ;;
 cellular)
  node experiments/cloud-shape-lab/generate.mjs "$stage/assets/cloud"
  for i in 0 1; do cp "$stage/assets/cloud/worley-$i.png" "$stage/assets/cloud/layer-$i.png"; done
  ;;
 *) echo "unknown cloud texture variant" >&2; exit 2 ;;
esac
echo "OCP_CLOUD_VARIANT ${OCP_CLOUD_TEXTURE_VARIANT:-v1}"
sha256sum "$stage/assets/cloud/layer-"*.png
export CARGO_TARGET_DIR="$root/experiments/runtime-smoke/target"
case "$mode" in
 native)
  cargo test --locked --manifest-path "$stage/Cargo.toml" --bin open-city-cloud-parity
  cargo build --locked --manifest-path "$stage/Cargo.toml" --bin open-city-cloud-parity
  cmp experiments/runtime-smoke/Cargo.lock "$stage/Cargo.lock"
  shift
  BEVY_ASSET_ROOT="$stage" "$CARGO_TARGET_DIR/debug/open-city-cloud-parity" "$@"
  ;;
 browser)
  out="${2:?output directory required}"
  mkdir -p "$out/assets"
  cli="${OCP_BINDGEN_ROOT:-$HOME/.cache/open-city/wasm-bindgen-0.2.130}"
  if ! test -x "$cli/bin/wasm-bindgen" || ! "$cli/bin/wasm-bindgen" --version | grep -Fx "wasm-bindgen 0.2.130"; then
   cargo install wasm-bindgen-cli --version =0.2.130 --locked --root "$cli"
  fi
  CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_STRIP=debuginfo cargo build --locked --release --target wasm32-unknown-unknown --manifest-path "$stage/Cargo.toml" --bin open-city-cloud-parity
  cmp experiments/runtime-smoke/Cargo.lock "$stage/Cargo.lock"
  "$cli/bin/wasm-bindgen" --target web --out-dir "$out" --out-name smoke "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/open-city-cloud-parity.wasm"
  cp experiments/cloud-parity/index.html "$out/index.html"
  cp -a "$stage/assets/lab" "$out/assets/"
  cp "$stage/src/plan.tsv" "$out/plan.tsv"
  cp "$stage/src/plan.tsv.weather" "$out/plan.tsv.weather"
  cp "$stage/src/plan.tsv.transitions" "$out/plan.tsv.transitions"
  cp "$stage/src/plan.tsv.clouds" "$out/plan.tsv.clouds"
  cp -a "$stage/assets/cloud" "$out/assets/"
  (cd "$out"; find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS; sha256sum -c SHA256SUMS)
  ;;
 *) echo "unknown mode: $mode" >&2; exit 2;;
esac
