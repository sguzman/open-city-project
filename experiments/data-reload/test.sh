#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$1"
mkdir -p "$out"
rustc --edition=2024 --test experiments/data-reload/src/scene.rs -o "$out/parser-tests"
"$out/parser-tests"
rustc --edition=2024 experiments/data-reload/src/main.rs -o "$out/reload"
cp experiments/data-reload/fixtures/initial.txt "$out/live.txt"
sha256sum "$out/reload" > "$out/binary.sha256"
coproc PROBE { "$out/reload" "$out/live.txt"; }
pid=$PROBE_PID
trap 'kill "$pid" 2>/dev/null || true' EXIT
read -r first <&"${PROBE[0]}"
[[ "$first" == 'STATE 0 [64, 128, 192]' ]]
cp experiments/data-reload/fixtures/updated.txt "$out/live.txt"
printf 'reload\n' >&"${PROBE[1]}"
read -r second <&"${PROBE[0]}"
[[ "$second" == 'RELOADED 1500 [192, 64, 32]' ]]
cp experiments/data-reload/fixtures/invalid.txt "$out/live.txt"
printf 'reload\n' >&"${PROBE[1]}"
read -r third <&"${PROBE[0]}"
[[ "$third" == 'REJECTED x_mm out of bounds; retained 1500 [192, 64, 32]' ]]
printf 'quit\n' >&"${PROBE[1]}"
wait "$pid"
sha256sum -c "$out/binary.sha256"
printf '%s\n' "$first" "$second" "$third" | tee "$out/reload.log"
