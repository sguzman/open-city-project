#!/usr/bin/env bash
set -euo pipefail
root="$1/webroot"
density="${OCP_BROWSER_DPR:-1}"
case "$density" in 1) port=8765; debug_port=9222; evidence="$1/browser-evidence";; 2) port=8766; debug_port=9223; evidence="$1/browser-evidence/dpr2";; *) exit 2;; esac
mkdir -p "$evidence"
{ uname -a; lscpu; free -b; } > "$evidence/environment.log"
(cd "$root/open-city-project/demo" && sha256sum -c SHA256SUMS) | tee "$evidence/integrity.log"
browser=$(command -v google-chrome || command -v chromium || command -v chromium-browser)
"$browser" --version | tee "$evidence/browser-version.log"
# Use the hosted runner's preinstalled static HTTP utility and browser.
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$root" >"$evidence/http.log" 2>&1 &
server_pid=$!
browser_pid=""
cleanup() {
  if [[ -n "$browser_pid" ]]; then kill "$browser_pid" 2>/dev/null || true; wait "$browser_pid" 2>/dev/null || true; fi
  kill "$server_pid" 2>/dev/null || true
  wait "$server_pid" 2>/dev/null || true
}
trap cleanup EXIT
url="http://127.0.0.1:$port/open-city-project/demo/"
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
viewport_mode=legacy
if [[ -f "$root/open-city-project/demo/assets/lab/viewport-v1.txt" ]]; then viewport_mode=viewport; fi
if [[ "$density" == 2 && "$viewport_mode" == legacy ]]; then echo "Historical package has no viewport capability; density check not applicable"; exit 0; fi
require_overlay=false
if [[ -f "$root/open-city-project/demo/assets/lab/overlay-v1.txt" ]]; then
  require_overlay=true
  test -s "$root/open-city-project/demo/assets/lab/interfaces.ocpiface"
fi
require_lua=false
if [[ -f "$root/open-city-project/demo/assets/lab/lua-v1.txt" ]]; then require_lua=true; fi
require_measurement=false
if [[ -f "$root/open-city-project/demo/assets/lab/measurement-v1.txt" ]]; then require_measurement=true; fi
require_human=false
if [[ -f "$root/open-city-project/demo/assets/lab/human-v1.txt" ]]; then require_human=true; fi
require_static_volume=false
if [[ -f "$root/open-city-project/demo/assets/lab/static-volume-v1.txt" ]]; then require_static_volume=true; fi
require_static_convex=false
if [[ -f "$root/open-city-project/demo/assets/lab/static-convex-v1.txt" ]]; then require_static_convex=true; fi
require_static_box=false
if [[ -f "$root/open-city-project/demo/assets/lab/static-box-v1.txt" ]]; then require_static_box=true; fi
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
  --force-device-scale-factor="$density" --remote-debugging-port="$debug_port" --remote-debugging-address=127.0.0.1 \
  --enable-logging=stderr --user-data-dir="$1/chrome-ocp-smoke-$density" \
  --window-size=1024,768 "$url" >"$evidence/browser.log" 2>&1 &
browser_pid=$!
# The measurement capability adds 216 rendered updates. On software
# rendering at DPR2 this can exceed the historical readiness polling budget.
# Bound wall time explicitly; retain the full sample count and all gates.
readiness_seconds=150
if [[ "$require_measurement" == true ]]; then readiness_seconds=420; fi
deadline=$((SECONDS+readiness_seconds))
while (( SECONDS < deadline )); do
  if grep -Fq OCP_SMOKE_SCENE_CREATED "$evidence/browser.log" &&
     grep -Fq OCP_SMOKE_FIXED_TICKS=120 "$evidence/browser.log" &&
     { [[ "$require_import" == false ]] || grep -Fq OCP_GLB_DIRECTION_VERIFIED "$evidence/browser.log"; } &&
     { [[ "$require_reload" == false ]] || grep -Fq OCP_RELOAD_INVALID_RETAINED "$evidence/browser.log"; } &&
     { [[ "$require_lab" == false ]] || grep -Fq "OCP_LAB_IMPORT_VERIFIED assets=5 primitives=135 primitive_vertices=72588 triangles=24416" "$evidence/browser.log"; } &&
     { [[ "$require_inspection" == false ]] || grep -Fq "OCP_INSPECTION_PRESETS_VERIFIED assets=5 views=30" "$evidence/browser.log"; } &&
     { [[ "$require_human" == false ]] || grep -Fq "OCP_HUMAN_INSPECTION_PRESETS_VERIFIED views=6" "$evidence/browser.log"; } &&
     { [[ "$require_lua" == false ]] || grep -Fq "OCP_LUA_ECS_VERIFIED steps=9 commits=2 rollbacks=6 unchanged=1 final=44" "$evidence/browser.log"; } &&
     { [[ "$require_measurement" == false ]] || grep -Fq "OCP_T09_FRAME_INTERVAL_COMPLETE cases=3 samples_per_case=60" "$evidence/browser.log"; } &&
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
    if [[ "$require_overlay" == true ]]; then
      grep -F "OCP_INTERFACES_VERIFIED assets=5 collision_shapes=15 clearance_shapes=4 frames=78 points=41 edges=390" "$evidence/browser.log"
      grep -F "OCP_OVERLAY_GEOMETRY_READY assets=5 segments=751" "$evidence/browser.log"
    fi
    if [[ "$require_lua" == true ]]; then
      grep -F "OCP_LUA_PARITY_VERIFIED flags=511" "$evidence/browser.log"
      grep -F "OCP_LUA_ECS_VERIFIED steps=9 commits=2 rollbacks=6 unchanged=1 final=44" "$evidence/browser.log"
      for phase in {0..8}; do grep -F "OCP_LUA_TRANSACTION phase=$phase " "$evidence/browser.log"; done
    fi
    if [[ "$require_measurement" == true ]]; then
      grep -F "OCP_T09_FRAME_INTERVAL_COMPLETE cases=3 samples_per_case=60" "$evidence/browser.log"
      for phase in 0 1 2; do grep -F "OCP_T09_DATA_RELOAD phase=$phase" "$evidence/browser.log"; done
    fi
    if [[ "$require_human" == true ]]; then
      grep -F "OCP_HUMAN_PLACEHOLDER_VERIFIED id=P-HUMAN-01 height_m=1.75 radius_m=0.25 eye_m=1.62 anchors=4 collision=disabled" "$evidence/browser.log"
      grep -F "OCP_HUMAN_INSPECTION_PRESETS_VERIFIED views=6" "$evidence/browser.log"
    fi
    if [[ "$require_static_volume" == true ]]; then
      grep -F "OCP_VOLUME_SUPPORT_VERIFIED samples=178 segments=174 stem=true" "$evidence/browser.log"
      grep -F "OCP_VOLUME_BOX_QUERIES_VERIFIED boxes=13 assets=3" "$evidence/browser.log"
    fi
    if [[ "$require_static_convex" == true ]]; then
      grep -F "OCP_STATIC_CONVEX_QUERIES_VERIFIED sidewalk=1 stem=1 stem_sections=3 seam_samples=27 canopy_excluded=true" "$evidence/browser.log"
    fi
    if [[ "$require_static_box" == true ]]; then
      grep -F "OCP_STATIC_BOX_QUERIES_VERIFIED boxes=13 assets=3 clearance_excluded=4" "$evidence/browser.log"
    fi
    if [[ "$require_captures" == true ]]; then
      node "$(dirname "$0")/capture-browser.mjs" "$debug_port" "$evidence/captures" "$evidence/browser.log" "$density" "$viewport_mode" "$require_overlay" "$require_human"
      count=5
      if [[ "$require_overlay" == true ]]; then count=15; fi
      if [[ "$require_human" == true ]]; then count=$((count+2)); fi
      node "$(dirname "$0")/../../tools/verify-inspection-captures.mjs" "$evidence/captures" "$count"
    fi
    echo "OCP_BROWSER_SMOKE_PASSED"
    exit 0
  fi
  if ! kill -0 "$browser_pid" 2>/dev/null; then break; fi
  sleep 1
done
tail -n 100 "$evidence/browser.log"
echo "Browser smoke markers missing (readiness budget: ${readiness_seconds}s)" >&2
exit 1
