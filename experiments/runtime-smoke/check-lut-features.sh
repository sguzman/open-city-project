#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
target="${1:?target triple required}"
out="${2:?metadata output path required}"
cargo metadata --locked --format-version 1 --filter-platform "$target" > "$out"
jq -e '
  [.resolve.nodes[] as $n | .packages[] | select(.id==$n.id and (.name|startswith("bevy"))) | {name,features:$n.features}] as $b |
  ($b|length)>0 and
  ([$b[].features[] | select(.=="tonemapping_luts" or .=="smaa_luts")]|length)==0 and
  any($b[]; .name=="bevy_core_pipeline") and any($b[]; .name=="bevy_anti_alias") and
  any($b[]; .name=="bevy_text" and (.features|index("default_font")!=null)) and
  any($b[]; .name=="bevy_image" and (.features|index("ktx2")!=null))
' "$out" >/dev/null
echo "OCP_LUT_FREE_FEATURE_GRAPH target=$target"
