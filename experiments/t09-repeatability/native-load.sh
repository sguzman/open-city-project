#!/usr/bin/env bash
set -euo pipefail
evidence=$(realpath "$1")
cd "$(dirname "$0")/../.."
bash experiments/runtime-smoke/prepare-fixture.sh
cd experiments/runtime-smoke
export BEVY_ASSET_ROOT="$PWD" LIBGL_ALWAYS_SOFTWARE=1 WGPU_BACKEND=vulkan
mapfile -t icds < <(find "$OCP_MESA_PATH/share/vulkan/icd.d" -name 'lvp_icd*.json' -type f)
test "${#icds[@]}" -eq 1
export VK_DRIVER_FILES="${icds[0]}" VK_ICD_FILENAMES="${icds[0]}"
export XDG_RUNTIME_DIR=$(mktemp -d)
chmod 700 "$XDG_RUNTIME_DIR"
trap 'rmdir "$XDG_RUNTIME_DIR" 2>/dev/null || true' EXIT
unset OCP_CAPTURE_DIR
printf 'trial\tprocess_ms\tvalidated_import_ms\n' > "$evidence/load.tsv"
for trial in 1 2 3; do
  # --smoke-exit intentionally mutates this generated fixture. Reset it.
  cp ../../experiments/data-reload/fixtures/initial.txt assets/reload-initial.ocp
  start=$(date +%s%3N)
  timeout 180s xvfb-run -a target/debug/open-city-runtime-smoke --smoke-exit 2>&1 | tee "$evidence/load-$trial.log"
  end=$(date +%s%3N)
  grep -F OCP_SMOKE_CONTROLLED_EXIT "$evidence/load-$trial.log"
  grep -F "OCP_T09_FRAME_INTERVAL_COMPLETE cases=3 samples_per_case=60" "$evidence/load-$trial.log"
  value=$(sed -n 's/.*OCP_LAB_IMPORT_VERIFIED .*elapsed_ms=\([0-9.]*\).*/\1/p' "$evidence/load-$trial.log")
  [[ "$value" =~ ^[0-9]+\.[0-9]+$ ]]
  printf '%s\t%s\t%s\n' "$trial" "$((end-start))" "$value" >> "$evidence/load.tsv"
done
cp ../../experiments/data-reload/fixtures/initial.txt assets/reload-initial.ocp
echo OCP_T09_NATIVE_LOAD_REPEAT_COMPLETE
