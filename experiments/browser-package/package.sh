#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
crate="$root/experiments/runtime-smoke"
output="$root/experiments/browser-package/dist"
profile="${OCP_BROWSER_PROFILE:-debug}"
case "$profile" in
  debug) build_args=(); cargo_dir=debug; label=debug-webgl2-candidate ;;
  size) build_args=(--release); cargo_dir=release; label=size-webgl2-candidate; export CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_STRIP=debuginfo ;;
  *) echo "Unknown browser profile: $profile" >&2; exit 2 ;;
esac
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
start=$SECONDS
cargo build --locked --target wasm32-unknown-unknown "${build_args[@]}"
echo "OCP_BROWSER_BUILD_SECONDS=$((SECONDS-start))"
start_ms=$(date +%s%3N)
cargo build --locked --target wasm32-unknown-unknown "${build_args[@]}"
echo "OCP_T09_BROWSER_NOOP_MS=$(( $(date +%s%3N)-start_ms ))"
mkdir -p "$output"
"$cli_root/bin/wasm-bindgen" --target web --out-dir "$output" --out-name smoke "target/wasm32-unknown-unknown/$cargo_dir/open-city-runtime-smoke.wasm"
cp "$root/experiments/browser-package/index.html" "$output/index.html"
mkdir -p "$output/assets"
cp "$crate/assets/directional.glb" "$output/assets/directional.glb"
cp "$crate/assets/"reload-*.ocp "$output/assets/"
if [[ -e "$output/assets/lab/inspection-v1.txt" ]]; then
  cmp <(printf 'OCP_INSPECTION_V1\n') "$output/assets/lab/inspection-v1.txt"
  rm "$output/assets/lab/inspection-v1.txt"
fi
if [[ -e "$output/assets/lab/capture-v1.txt" ]]; then
  cmp <(printf 'OCP_CAPTURE_V1\n') "$output/assets/lab/capture-v1.txt"
  rm "$output/assets/lab/capture-v1.txt"
fi
if [[ -e "$output/assets/lab/viewport-v1.txt" ]]; then
  cmp <(printf 'OCP_VIEWPORT_V1\n') "$output/assets/lab/viewport-v1.txt"
  rm "$output/assets/lab/viewport-v1.txt"
fi
if [[ -e "$output/assets/lab/overlay-v1.txt" ]]; then
  cmp <(printf 'OCP_OVERLAY_V1\n') "$output/assets/lab/overlay-v1.txt"
  rm "$output/assets/lab/overlay-v1.txt"
fi
if [[ -e "$output/assets/lab/static-box-v1.txt" ]]; then
  cmp <(printf 'OCP_STATIC_BOX_V1\n') "$output/assets/lab/static-box-v1.txt"
  rm "$output/assets/lab/static-box-v1.txt"
fi
if [[ -e "$output/assets/lab/static-convex-v1.txt" ]]; then
  cmp <(printf 'OCP_STATIC_CONVEX_V1\n') "$output/assets/lab/static-convex-v1.txt"
  rm "$output/assets/lab/static-convex-v1.txt"
fi
if [[ -e "$output/assets/lab/static-volume-v1.txt" ]]; then
  cmp <(printf 'OCP_STATIC_VOLUME_V1\n') "$output/assets/lab/static-volume-v1.txt"
  rm "$output/assets/lab/static-volume-v1.txt"
fi
if [[ -e "$output/assets/lab/human-v1.txt" ]]; then
  cmp <(printf 'OCP_HUMAN_V1\n') "$output/assets/lab/human-v1.txt"
  rm "$output/assets/lab/human-v1.txt"
fi
if [[ -e "$output/assets/lab/measurement-v1.txt" ]]; then
  cmp <(printf 'OCP_MEASUREMENT_V1\n') "$output/assets/lab/measurement-v1.txt"
  rm "$output/assets/lab/measurement-v1.txt"
fi
if [[ -e "$output/assets/lab/lua-v1.txt" ]]; then
  cmp <(printf 'OCP_LUA_V1\n') "$output/assets/lab/lua-v1.txt"
  rm "$output/assets/lab/lua-v1.txt"
fi
cp -a "$crate/assets/lab" "$output/assets/"
diff -r "$crate/assets/lab" "$output/assets/lab"
printf 'OCP_INSPECTION_V1\n' > "$output/assets/lab/inspection-v1.txt"
printf 'OCP_CAPTURE_V1\n' > "$output/assets/lab/capture-v1.txt"
printf 'OCP_VIEWPORT_V1\n' > "$output/assets/lab/viewport-v1.txt"
printf 'OCP_OVERLAY_V1\n' > "$output/assets/lab/overlay-v1.txt"
printf 'OCP_STATIC_BOX_V1\n' > "$output/assets/lab/static-box-v1.txt"
printf 'OCP_STATIC_CONVEX_V1\n' > "$output/assets/lab/static-convex-v1.txt"
printf 'OCP_STATIC_VOLUME_V1\n' > "$output/assets/lab/static-volume-v1.txt"
printf 'OCP_HUMAN_V1\n' > "$output/assets/lab/human-v1.txt"
printf 'OCP_MEASUREMENT_V1\n' > "$output/assets/lab/measurement-v1.txt"
printf 'OCP_LUA_V1\n' > "$output/assets/lab/lua-v1.txt"
cd "$output"
test -s smoke.js && test -s smoke_bg.wasm
revision="${GITHUB_SHA:-$(git -C "$root" rev-parse HEAD)}"
wasm_bytes=$(wc -c < smoke_bg.wasm)
js_bytes=$(wc -c < smoke.js)
printf '{"revision":"%s","wasm_bytes":%s,"js_bytes":%s,"profile":"%s"}\n' "$revision" "$wasm_bytes" "$js_bytes" "$label" > build.json
sha256sum index.html smoke.js smoke_bg.wasm build.json assets/directional.glb assets/reload-*.ocp > SHA256SUMS
find assets/lab -type f -print0 | sort -z | xargs -0 sha256sum >> SHA256SUMS
wc -c index.html smoke.js smoke_bg.wasm
echo "OCP_T09_BROWSER_PACKAGE_BYTES=$(find . -type f -printf '%s\n' | awk '{s+=$1} END{printf "%.0f",s}')"
echo "OCP_T09_BROWSER_ASSET_BYTES=$(find assets -type f -printf '%s\n' | awk '{s+=$1} END{printf "%.0f",s}')" 
