#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# == 2 ]] || { echo "usage: bash tools/stage-storefront.sh NEW_DIRECTORY ROOT_SEED" >&2; exit 2; }
out=$1
seed=$2
[[ "$seed" =~ ^[0-9]+$ && ! -e "$out" ]] || { echo "invalid seed or existing output" >&2; exit 2; }
p=spec/assets/families/A08/commercial/parameters.json
m=spec/assets/families/A08/commercial/manifest.json
jq -e '(.stage=="spec-ready" or .stage=="prototype" or .stage=="validated" or .stage=="accepted") and .review.status=="passed" and (.selected_types|index("A08.commercial.01")!=null)' "$m" >/dev/null
check-jsonschema --schemafile spec/schemas/storefront-study.schema.json "$p"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jq -e -f tools/validate-storefront-study.jq "$p" > "$tmp/report.json"
jq --slurpfile report "$tmp/report.json" -f tools/storefront-study-boxes.jq "$p" > "$tmp/boxes.json"
jq -e -f tools/validate-storefront-boxes.jq "$tmp/boxes.json" >/dev/null
node tests/storefront-surface-study.mjs "$p" "$tmp/boxes.json" >/dev/null
node tests/storefront-placement-study.mjs "$p" >/dev/null
mapfile -t args < <(jq -r '[.width,.height,.depth,.wall_thickness,.parapet_height,.roof_thickness,.parapet_thickness,.floor_thickness,.facade.pier_width,.facade.window_width,.facade.entrance_bay_width,.facade.door_clear_target,.facade.door_height,.facade.bulkhead_height,.facade.glazing_top,.facade.sign_band_bottom,.facade.sign_band_top,.facade.frame_width,.facade.frame_depth,.facade.glazing_thickness,.facade.glazing_recess,.schema_version][]' "$p")
cargo run --locked --manifest-path generators/static-assets/Cargo.toml --bin storefront -- "$out" "$seed" "${args[@]}"
jq -e --slurpfile expected "$tmp/boxes.json" 'def near($a;$b): (($a-$b)|fabs)<1e-9; .components as $c | ($expected[0]) as $e | ($c|length)==($e|length) and all(range(0;($e|length)); . as $i | $c[$i].id==$e[$i].id and all(range(0;3); . as $k | near($c[$i].min[$k];$e[$i].min[$k]) and near($c[$i].max[$k];$e[$i].max[$k])))' "$out/geometry.json" >/dev/null
jq -S --arg source_revision "$(git rev-parse HEAD)" --arg toolchain "$(rustc --version)" --arg nix_lock_sha256 "$(sha256sum flake.lock | cut -d' ' -f1)" --arg parameter_sha256 "$(sha256sum "$p" | cut -d' ' -f1)" --arg asset_sha256 "$(sha256sum "$out/storefront.glb" | cut -d' ' -f1)" --slurpfile params "$p" --slurpfile manifest "$m" '. + {source_revision:$source_revision,toolchain:$toolchain,nix_lock_sha256:$nix_lock_sha256,parameter_sha256:$parameter_sha256,asset_sha256:$asset_sha256,parameters:$params[0],spec_revision:$manifest[0].revision,provenance:{geometry:"original procedural",material:"original diagnostic colors; metre UVs; opaque inserts",license:"repository LICENSE"},status:"staging-unaccepted"}' "$out/geometry.json" > "$out/manifest.json"
(cd "$out" && sha256sum storefront.glb geometry.json manifest.json > SHA256SUMS && sha256sum -c SHA256SUMS)
