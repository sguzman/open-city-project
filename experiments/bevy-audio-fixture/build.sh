#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
evidence="${RUNNER_TEMP:?}/bevy-audio-evidence"
site="$RUNNER_TEMP/bevy-audio-site/open-city-project/audio"
mkdir -p "$evidence" "$site"
sha256sum experiments/runtime-smoke/Cargo.lock > "$evidence/runtime-lock.sha256"
rustc --version | tee "$evidence/rustc.txt"
rustc --edition=2024 -O experiments/audio-fixture/generate.rs -o "$RUNNER_TEMP/ocp-generate"
"$RUNNER_TEMP/ocp-generate" "$site" | tee "$evidence/generate.log"
(
 cd "$site"
 cat > "$evidence/pcm.sha256" <<'EOF'
2f510439dd504ba712d2767251c84200660f998b281eb755ef64f45a35d778c0  bed.wav
74529479985e2da9c19e2169543ee631b09c5a2e75ba887e38b80ae59e1840ba  step.wav
344b3c7694f6a4f9698e020231dbc9fd6e2882ed1625f6b6e421602fc0643d95  chirp.wav
EOF
 sha256sum -c "$evidence/pcm.sha256"
)
cd experiments/bevy-audio-fixture
if [[ ! -e Cargo.lock ]]; then
 cp ../runtime-smoke/Cargo.lock Cargo.lock
 # One explicitly labeled initial resolution; retain existing versions where possible.
 cargo metadata --format-version 1 > "$evidence/initial-resolution.json"
 echo OCP_BEVY_AUDIO_LOCK_CANDIDATE
fi
cp Cargo.lock "$evidence/Cargo.lock"
sha256sum Cargo.lock > "$evidence/audio-lock.sha256"
for target in x86_64-unknown-linux-gnu wasm32-unknown-unknown; do
 cargo metadata --locked --format-version 1 --filter-platform "$target" > "$evidence/$target.json"
done
export PKG_CONFIG_PATH="${OCP_ALSA_DEV:?}/lib/pkgconfig${PKG_CONFIG_PATH:+:$PKG_CONFIG_PATH}"
export LD_LIBRARY_PATH="${OCP_ALSA_OUT:?}/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
cargo build --locked
cat > "$RUNNER_TEMP/ocp-alsa.conf" <<'EOF'
pcm.!default {
  type null
  hint {
    show on
    description "OCP diagnostic null output"
  }
}
EOF
ALSA_CONFIG_PATH="$RUNNER_TEMP/ocp-alsa.conf" timeout 25s target/debug/ocp-bevy-audio-fixture "$site" | tee "$evidence/native.log"
grep -F OCP_BEVY_AUDIO_NATIVE_VERIFIED "$evidence/native.log"
cargo build --locked --release --lib --target wasm32-unknown-unknown
cli="${OCP_BINDGEN_ROOT:-$HOME/.cache/open-city/wasm-bindgen-0.2.130}"
if ! test -x "$cli/bin/wasm-bindgen" || ! "$cli/bin/wasm-bindgen" --version | grep -Fx "wasm-bindgen 0.2.130"; then
 cargo install wasm-bindgen-cli --version =0.2.130 --locked --root "$cli"
fi
"$cli/bin/wasm-bindgen" --version | tee "$evidence/bindgen.txt"
"$cli/bin/wasm-bindgen" --target web --out-dir "$site" --out-name audio target/wasm32-unknown-unknown/release/ocp_bevy_audio_fixture.wasm
cp index.html "$site/"
(cd "$site"; find . -type f -print0 | sort -z | xargs -0 sha256sum > "$evidence/package.sha256"; sha256sum -c "$evidence/package.sha256"; wc -c audio_bg.wasm audio.js)
sha256sum -c "$evidence/audio-lock.sha256"
cd "$root"
sha256sum -c "$evidence/runtime-lock.sha256"
git rev-parse HEAD > "$evidence/source-revision.txt"
echo OCP_BEVY_AUDIO_PACKAGE_VERIFIED
