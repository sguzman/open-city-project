#!/usr/bin/env bash
set -euo pipefail
source_root="$1"; revision="$2"; shift 2
state="${XDG_STATE_HOME:-$HOME/.local/state}/open-city-project/hardware-qa"
cache="${XDG_CACHE_HOME:-$HOME/.cache}/open-city-project/hardware-qa"
mkdir -p "$state" "$cache"
export CARGO_TARGET_DIR="$cache/cargo-target"
if [[ "${1:-}" == --package ]]; then
  exec node "$source_root/experiments/combined-runtime/hardware-qa-package.mjs" "${@:2}"
fi
[[ $# == 0 ]] || { echo "Usage: r01-hardware-qa [--package RESULT_DIR]" >&2; exit 2; }
exec 9>"$state/run.lock"; flock -n 9 || { echo "Another hardware QA is running" >&2; exit 1; }
out=$(mktemp -d "$state/run-XXXXXXXX")
chmod 700 "$out"
echo "Private results: $out"
work="$cache/source-$revision"
mkdir -p "$work"
cp -r "$source_root"/. "$work/"
chmod -R u+w "$work"
cd "$work"
printf '%s\n' "$revision" > "$out/revision.txt"
{ uname -srmo; lscpu | grep -E '^(Architecture|CPU\(s\)|Model name|Thread\(s\)|Core\(s\)):' || true; free -b; } > "$out/hardware.txt"
export OCP_QA_CAPTURE="$out/native.png"
export RUST_LOG="info"
# Never force software rendering or change the user's driver or power settings.
echo "Native: keep the diagnostic window visible."
timeout 1200 bash experiments/combined-runtime/run.sh native --hardware-qa 2>&1 | tee "$out/native.log"
node experiments/combined-runtime/hardware-qa-native.mjs "$out"
echo "Building browser package..."
mkdir -p "$out/site/combined"
timeout 1800 bash experiments/combined-runtime/run.sh browser "$out/site/combined" > "$out/browser-build.log" 2>&1
du -sb "$out/site/combined" | cut -f1 > "$out/browser-package-bytes.txt"
# Reserve independent loopback ports and use a fresh private browser profile.
port=$(node -e 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$out/site" > "$out/http.log" 2>&1 & server=$!
chrome_pid=""
trap 'if [[ -n "$chrome_pid" ]]; then kill "$chrome_pid" 2>/dev/null || true; fi; kill "$server" 2>/dev/null || true' EXIT
chrome="${OCP_QA_CHROME:-chromium}"
"$chrome" --version > "$out/browser-version.txt"
"$chrome" --no-first-run --no-default-browser-check --remote-debugging-port=0 --remote-debugging-address=127.0.0.1 --user-data-dir="$out/profile" --window-size=1280,800 --enable-logging=stderr "http://127.0.0.1:$port/combined/" > "$out/browser.log" 2>&1 & chrome_pid=$!
for i in $(seq 1 120); do [[ -s "$out/profile/DevToolsActivePort" ]] && break; sleep 1; done
[[ -s "$out/profile/DevToolsActivePort" ]]
debug_port=$(head -n1 "$out/profile/DevToolsActivePort")
echo "Browser: keep the diagnostic window visible."
node experiments/combined-runtime/hardware-qa-browser.mjs "$debug_port" "$out"
node experiments/combined-runtime/hardware-qa-package.mjs "$out"
echo "QA measurement complete; visual feedback may be returned separately."
