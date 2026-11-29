#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
out="${RUNNER_TEMP:?}/combined-audio-lock-evidence"
stage="$root/experiments/combined-audio-lock/target/stage"
mkdir -p "$out" "$stage/src"
sha256sum experiments/runtime-smoke/Cargo.lock experiments/bevy-audio-fixture/Cargo.lock > "$out/original-locks.sha256"
# Exact candidate persisted after CI review; never write either existing lock.
sed -e 's/"gltf_animation",/"gltf_animation", "bevy_audio", "wav",/' -e "s|path = \"../lunita-probe\"|path = \"$root/experiments/lunita-probe\"|" experiments/runtime-smoke/Cargo.toml > "$stage/Cargo.toml"
grep -F '"bevy_audio", "wav"' "$stage/Cargo.toml"
cat >> "$stage/Cargo.toml" <<'EOF'

[target.'cfg(target_arch = "wasm32")'.dependencies]
bevy = { version = "=0.19.1", default-features = false, features = ["web"] }
wasm-bindgen = "=0.2.130"
EOF
printf 'fn main() {}\n' > "$stage/src/main.rs"
cp experiments/combined-audio-lock/Cargo.lock "$stage/Cargo.lock"
printf "%s  %s\n" 2398f37b14d7a58c2c5fffb880f76c537ff0229ab3af058f933b1bee9146466b "$stage/Cargo.lock" | sha256sum -c -
cargo metadata --locked --format-version 1 --manifest-path "$stage/Cargo.toml" > "$out/all-targets.json"
cp "$stage/Cargo.lock" "$out/Cargo.lock"
for target in x86_64-unknown-linux-gnu wasm32-unknown-unknown; do
 cargo metadata --locked --format-version 1 --manifest-path "$stage/Cargo.toml" --filter-platform "$target" > "$out/$target.json"
done
cmp "$stage/Cargo.lock" "$out/Cargo.lock"
sha256sum -c "$out/original-locks.sha256"
node experiments/combined-audio-lock/audit.mjs "$out" | tee "$out/audit.json"
(cd "$out"; sha256sum Cargo.lock all-targets.json x86_64-unknown-linux-gnu.json wasm32-unknown-unknown.json audit.json > SHA256SUMS; sha256sum -c SHA256SUMS)
git rev-parse HEAD > "$out/source-revision.txt"
echo OCP_COMBINED_AUDIO_LOCK_CANDIDATE_VERIFIED
