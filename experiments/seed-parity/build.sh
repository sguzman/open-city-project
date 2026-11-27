#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$1"
mkdir -p "$out"
rustc --edition=2024 experiments/seed-parity/src/main.rs -o "$out/seed-native"
rustc --edition=2024 --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=2 experiments/seed-parity/src/main.rs -o "$out/seed.wasm"
"$out/seed-native" > "$out/native.txt"
printf '%s\n' cfeebc80688e99ca 51ec10f3c1125323 d2f57808076b6259 > "$out/expected.txt"
diff -u "$out/expected.txt" "$out/native.txt"
cp experiments/seed-parity/index.html "$out/index.html"
