#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$(realpath -m "${1:?output directory}")"
mkdir -p "$out"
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
(cd "$out"; sha256sum trace-*.txt > trace-sha256.txt)
cp experiments/living-state/index.html "$out/index.html"
