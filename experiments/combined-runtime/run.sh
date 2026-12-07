#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../..";root="$PWD";mode="${1:-native}";stage="$root/experiments/combined-runtime/target/stage";mkdir -p "$stage/src" "$stage/assets";
sed "s|path = \"../lunita-probe\"|path = \"$root/experiments/lunita-probe\"|" experiments/combined-runtime/Cargo.toml > "$stage/Cargo.toml";cp experiments/combined-runtime/Cargo.lock "$stage/Cargo.lock";
printf "%s  %s\n" 2398f37b14d7a58c2c5fffb880f76c537ff0229ab3af058f933b1bee9146466b "$stage/Cargo.lock" | sha256sum -c -;cp experiments/combined-runtime/lib.rs "$stage/src/lib.rs";cp experiments/combined-runtime/main.rs "$stage/src/main.rs";
# Stage the exact same source modules and verified graph constants as the
# standalone living-state fixture; no duplicate simulation implementation.
for src in navigation vehicle seed player; do cp "experiments/living-state/src/$src.rs" "$stage/src/$src.rs"; done
cp experiments/geometry-fixtures/src/lib.rs "$stage/src/geometry.rs"
cp experiments/combined-runtime/living.rs "$stage/src/living.rs"
cp experiments/combined-runtime/player_view.rs "$stage/src/player_view.rs"
node tests/r01-player-corridor.mjs "$stage/player-corridor.rs"
export OCP_PLAYER_CORRIDOR_RS="$stage/player-corridor.rs"
node tests/r01-mobility-n04.mjs "$stage/n04-graph.json" > "$stage/n04-mobility.log"
node tests/r01-mobility-n04-vehicle.mjs "$stage/n04-graph.json" "$stage/n04-vehicle-graph.json" > "$stage/n04-vehicle-mobility.log"
node experiments/living-state/compile-n04.mjs "$stage/n04-graph.json" "$stage/n04-graph.rs"
node experiments/living-state/compile-n04-vehicle.mjs "$stage/n04-vehicle-graph.json" "$stage/n04-vehicle.rs"
export OCP_N04_GRAPH_RS="$stage/n04-graph.rs" OCP_N04_VEHICLE_RS="$stage/n04-vehicle.rs"
node --check experiments/combined-runtime/prepare-plan.mjs
node experiments/combined-runtime/prepare-plan.mjs "$stage/src/plan.tsv";restore=$(mktemp -d "$stage/assets/.restore-XXXXXX");trap 'rm -rf "$restore"' EXIT;node tools/restore-lab-assets.mjs "$restore/lab";if [[ -e "$stage/assets/lab" ]];then diff -r "$stage/assets/lab" "$restore/lab";else mv "$restore/lab" "$stage/assets/lab";fi;
mkdir "$restore/residential"
for name in bungalow apartment; do
 if [[ "$name" == bungalow ]]; then id=A08.residential.01; else id=A08.residential.03; fi
 archive="assets/generated/$id/$name-v1"
 base64 -d "$archive/$name.glb.b64" > "$restore/residential/$name.glb"
 (cd "$restore/residential"; grep "  $name.glb$" "$root/$archive/SHA256SUMS" | sha256sum -c -)
done
if [[ -e "$stage/assets/residential" ]]; then diff -r "$stage/assets/residential" "$restore/residential"; else mv "$restore/residential" "$stage/assets/residential"; fi
node experiments/cloud-parity/generate-clouds.mjs "$stage/assets/cloud";rustc --edition=2024 --test experiments/audio-fixture/generate.rs -o "$stage/ocp-audio-tests";"$stage/ocp-audio-tests";rustc --edition=2024 -O experiments/audio-fixture/generate.rs -o "$stage/ocp-audio-generate";"$stage/ocp-audio-generate" "$stage/assets/audio";cp "$stage/assets/audio/bed.wav" "$stage/assets/bed.wav";printf '%s  %s\n' 2f510439dd504ba712d2767251c84200660f998b281eb755ef64f45a35d778c0 "$stage/assets/bed.wav" | sha256sum -c -;
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$root/experiments/runtime-smoke/target}";
if [[ -n "${OCP_ALSA_DEV:-}" ]]; then export PKG_CONFIG_PATH="$OCP_ALSA_DEV/lib/pkgconfig${PKG_CONFIG_PATH:+:$PKG_CONFIG_PATH}"; fi
if [[ -n "${OCP_ALSA_OUT:-}" ]]; then export LD_LIBRARY_PATH="$OCP_ALSA_OUT/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"; fi
case "$mode" in
 native)
 cargo test --locked --manifest-path "$stage/Cargo.toml" --lib;cargo build --locked --manifest-path "$stage/Cargo.toml" --bin ocp-combined-runtime;cmp experiments/combined-runtime/Cargo.lock "$stage/Cargo.lock";shift;BEVY_ASSET_ROOT="$stage" "$CARGO_TARGET_DIR/debug/ocp-combined-runtime" "$@";;
 browser)
 out="${2:?output directory required}";mkdir -p "$out/assets";cli="${OCP_BINDGEN_ROOT:-$HOME/.cache/open-city/wasm-bindgen-0.2.130}";if ! test -x "$cli/bin/wasm-bindgen"||! "$cli/bin/wasm-bindgen" --version|grep -Fx "wasm-bindgen 0.2.130";then cargo install wasm-bindgen-cli --version =0.2.130 --locked --root "$cli";fi;
 CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_STRIP=debuginfo cargo build --locked --release --target wasm32-unknown-unknown --manifest-path "$stage/Cargo.toml" --lib;cmp experiments/combined-runtime/Cargo.lock "$stage/Cargo.lock";"$cli/bin/wasm-bindgen" --target web --out-dir "$out" --out-name combined "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/open_city_runtime_smoke.wasm";cp experiments/combined-runtime/index.html "$out/index.html";cp -a "$stage/assets/lab" "$out/assets/";cp -a "$stage/assets/cloud" "$out/assets/";cp -a "$stage/assets/residential" "$out/assets/";cp "$stage/src/plan.tsv" "$out/plan.tsv";cp "$stage/src/plan.tsv.weather" "$out/plan.tsv.weather";cp "$stage/src/plan.tsv.transitions" "$out/plan.tsv.transitions";cp "$stage/src/plan.tsv.clouds" "$out/plan.tsv.clouds";cp "$stage/src/plan.tsv.audio" "$out/plan.tsv.audio";cp "$stage/assets/bed.wav" "$out/assets/bed.wav";(cd "$out";find . -type f ! -name SHA256SUMS -print0|sort -z|xargs -0 sha256sum>SHA256SUMS;sha256sum -c SHA256SUMS);;
 *) echo "unknown mode" >&2;exit 2;;esac
