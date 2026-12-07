#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$(realpath -m "${1:?output directory}")"
mkdir -p "$out"
node tests/r01-mobility-straight.mjs "$out/rd01-graph.json" > "$out/mobility.log"
node tests/r01-mobility-n04.mjs "$out/n04-graph.json" | tee "$out/n04-mobility.log"
node tests/r01-mobility-n04-vehicle.mjs "$out/n04-graph.json" "$out/n04-vehicle-graph.json" | tee "$out/n04-vehicle-mobility.log"
node experiments/living-state/compile-n04-vehicle.mjs "$out/n04-vehicle-graph.json" "$out/n04-vehicle.rs"
export OCP_N04_VEHICLE_RS="$out/n04-vehicle.rs"
node experiments/living-state/compile-n04.mjs "$out/n04-graph.json" "$out/n04-graph.rs"
export OCP_N04_GRAPH_RS="$out/n04-graph.rs"
node experiments/living-state/compile-graph.mjs "$out/rd01-graph.json" "$out/rd01-graph.rs"
export OCP_RD01_GRAPH_RS="$out/rd01-graph.rs"
node experiments/living-state/compile-scenario.mjs experiments/living-state/scenario-v0.json "$out/rd01-graph.json" "$out/scenario.rs" | tee "$out/scenario.log"
export OCP_SCENARIO_RS="$out/scenario.rs"
node tests/r01-player-corridor.mjs "$out/player-corridor.rs" | tee "$out/player-corridor.log"
export OCP_PLAYER_CORRIDOR_RS="$out/player-corridor.rs"
src=experiments/living-state/src/main.rs
rustc --edition=2024 --test "$src" -o "$out/native-tests"
"$out/native-tests" | tee "$out/tests.txt"
rustc --edition=2024 "$src" -o "$out/living-native"
rustc --edition=2024 --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=2 "$src" -o "$out/living.wasm"
for seed in 1 2 3; do
  "$out/living-native" "$seed" 1200 > "$out/trace-$seed.txt"
  "$out/living-native" "$seed" 1200 > "$out/repeat.txt"
  cmp "$out/trace-$seed.txt" "$out/repeat.txt"
done
rm "$out/repeat.txt"
grep -h "^OCP_POLICY_PAIR " "$out"/trace-*.txt | tee "$out/policy-summary.txt"
test "$(wc -l < "$out/policy-summary.txt")" -eq 15
grep -hE "^OCP_(NAVIGATION_V0|N04_TRAVERSAL|N04_GOAL|N04_SHARED|N04_EXIT|N04_CAR|N04_MIXED|RD01_FOLLOW|LIVE_DONE|PLAYER_DONE|PLAYER_DRIVE_DONE) " "$out"/trace-*.txt | tee "$out/navigation-summary.txt"
(cd "$out"; sha256sum trace-*.txt > trace-sha256.txt)
cp experiments/living-state/index.html "$out/index.html"
