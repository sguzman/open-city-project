#!/usr/bin/env bash
set -euo pipefail
root="$1/webroot"
evidence="$1/browser-evidence"
mkdir -p "$evidence"
(cd "$root/open-city-project/demo" && sha256sum -c SHA256SUMS) | tee "$evidence/integrity.log"
browser=$(command -v google-chrome || command -v chromium || command -v chromium-browser)
"$browser" --version | tee "$evidence/browser-version.log"
# Use the hosted runner's preinstalled static HTTP utility and browser.
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$root" >"$evidence/http.log" 2>&1 &
server_pid=$!
browser_pid=""
cleanup() {
  if [[ -n "$browser_pid" ]]; then kill "$browser_pid" 2>/dev/null || true; wait "$browser_pid" 2>/dev/null || true; fi
  kill "$server_pid" 2>/dev/null || true
  wait "$server_pid" 2>/dev/null || true
}
trap cleanup EXIT
url=http://127.0.0.1:8765/open-city-project/demo/
require_metadata=false
if [[ -f "$root/open-city-project/demo/build.json" ]]; then require_metadata=true; fi
require_reload=false
if [[ -f "$root/open-city-project/demo/assets/reload-initial.ocp" ]]; then require_reload=true; fi
require_import=false
if [[ -f "$root/open-city-project/demo/assets/directional.glb" ]]; then
  require_import=true
fi
require_lab=false
if [[ -d "$root/open-city-project/demo/assets/lab" ]]; then
  test -s "$root/open-city-project/demo/assets/lab/expected.ocplab"
  require_lab=true
fi
require_captures=false
if [[ -f "$root/open-city-project/demo/assets/lab/capture-v1.txt" ]]; then require_captures=true; fi
require_inspection=false
if [[ -f "$root/open-city-project/demo/assets/lab/inspection-v1.txt" ]]; then require_inspection=true; fi
for i in {1..30}; do
  if curl -fsS "$url" >/dev/null; then break; fi
  sleep 1
done
curl -fsSI "$url" >"$evidence/http-headers.log"
curl -fsSI "${url}smoke_bg.wasm" >>"$evidence/http-headers.log"
"$browser" --headless --no-sandbox --disable-dev-shm-usage --no-first-run \
  --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader \
  --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1 \
  --enable-logging=stderr --user-data-dir="$1/chrome-ocp-smoke" \
  --window-size=1024,768 "$url" >"$evidence/browser.log" 2>&1 &
browser_pid=$!
for i in {1..150}; do
  if grep -Fq OCP_SMOKE_SCENE_CREATED "$evidence/browser.log" &&
     grep -Fq OCP_SMOKE_FIXED_TICKS=120 "$evidence/browser.log" &&
     { [[ "$require_import" == false ]] || grep -Fq OCP_GLB_DIRECTION_VERIFIED "$evidence/browser.log"; } &&
     { [[ "$require_reload" == false ]] || grep -Fq OCP_RELOAD_INVALID_RETAINED "$evidence/browser.log"; } &&
     { [[ "$require_lab" == false ]] || grep -Fq "OCP_LAB_IMPORT_VERIFIED assets=5 primitives=135 primitive_vertices=72588 triangles=24416" "$evidence/browser.log"; } &&
     { [[ "$require_inspection" == false ]] || grep -Fq "OCP_INSPECTION_PRESETS_VERIFIED assets=5 views=30" "$evidence/browser.log"; } &&
     { [[ "$require_metadata" == false ]] || grep -Fq OCP_PACKAGE_INITIALIZED_MS= "$evidence/browser.log"; }; then
    grep -F OCP_SMOKE_SCENE_CREATED "$evidence/browser.log"
    grep -F OCP_SMOKE_FIXED_TICKS=120 "$evidence/browser.log"
    if [[ "$require_import" == true ]]; then
      grep -F OCP_GLB_DIRECTION_VERIFIED "$evidence/browser.log"
    fi
    if [[ "$require_reload" == true ]]; then
      grep -F "OCP_RELOAD_APPLIED phase=1 x_mm=1500" "$evidence/browser.log"
      grep -F OCP_RELOAD_INVALID_RETAINED "$evidence/browser.log"
    fi
    if [[ "$require_lab" == true ]]; then
      grep -F OCP_LAB_ASSET_VERIFIED "$evidence/browser.log"
      grep -F OCP_LAB_IMPORT_VERIFIED "$evidence/browser.log"
      if grep -Fq OCP_LAB_IMPORT_FAILED "$evidence/browser.log"; then exit 1; fi
    fi
    if [[ "$require_inspection" == true ]]; then
      grep -F OCP_INSPECTION_VIEW_VERIFIED "$evidence/browser.log"
      grep -F OCP_INSPECTION_PRESETS_VERIFIED "$evidence/browser.log"
    fi
    if [[ "$require_metadata" == true ]]; then
      grep -F OCP_PACKAGE_INITIALIZED_MS= "$evidence/browser.log"
      if grep -Fq OCP_PACKAGE_INIT_FAILED "$evidence/browser.log"; then exit 1; fi
    fi
    if [[ "$require_captures" == true ]]; then
      node "$(dirname "$0")/capture-browser.mjs" 9222 "$evidence/captures" "$evidence/browser.log"
      node "$(dirname "$0")/../../tools/verify-inspection-captures.mjs" "$evidence/captures" 5
    fi
    echo "OCP_BROWSER_SMOKE_PASSED"
    exit 0
  fi
  if ! kill -0 "$browser_pid" 2>/dev/null; then break; fi
  sleep 1
done
tail -n 100 "$evidence/browser.log"
echo "Browser smoke markers missing" >&2
exit 1
