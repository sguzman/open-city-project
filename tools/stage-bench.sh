#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# == 2 ]] || { echo "usage: bash tools/stage-bench.sh NEW_DIRECTORY ROOT_SEED" >&2; exit 2; }
out=$1
seed=$2
[[ "$seed" =~ ^[0-9]+$ && ! -e "$out" ]] || { echo "invalid seed or existing output" >&2; exit 2; }
p=spec/assets/families/A09/furniture/variants/lower-back.json
m=spec/assets/families/A09/furniture/manifest.json
jq -e '(.stage=="spec-ready" or .stage=="prototype" or .stage=="validated" or .stage=="accepted") and .review.status=="passed" and (.selected_types|index("A09.furniture.02")!=null)' "$m" >/dev/null
check-jsonschema --schemafile spec/schemas/bench-study.schema.json "$p"
jq -e -f tools/validate-bench-study.jq "$p" >/dev/null
node tests/bench-component-contact-study.mjs "$p" >/dev/null
mapfile -t args < <(jq -r '[.width,.seat_height,.seat_depth,.slat_count,.slat_width,.slat_gap,.slat_thickness,.support_offset,.support_width,.back_height,.back_reach,.anchor_count,.anchor_spacing,.rail_height,.leg_depth,.foot_offset,.back_slat_count,.back_slat_height,.back_slat_gap,.back_slat_thickness,.back_upright_depth,.back_lower_edge][]' "$p")
cargo run --locked --manifest-path generators/static-assets/Cargo.toml --bin bench -- "$out" "$seed" "${args[@]}"
jq -S --arg source_revision "$(git rev-parse HEAD)" --arg toolchain "$(rustc --version)" --arg nix_lock_sha256 "$(sha256sum flake.lock | cut -d' ' -f1)" --arg parameter_sha256 "$(sha256sum "$p" | cut -d' ' -f1)" --arg asset_sha256 "$(sha256sum "$out/bench.glb" | cut -d' ' -f1)" --slurpfile params "$p" --slurpfile manifest "$m" '. + {source_revision:$source_revision,toolchain:$toolchain,nix_lock_sha256:$nix_lock_sha256,parameter_sha256:$parameter_sha256,asset_sha256:$asset_sha256,parameters:$params[0],spec_revision:$manifest[0].revision,provenance:{geometry:"original procedural",material:"original diagnostic colors; metre UVs",license:"repository LICENSE"},status:"staging-unaccepted"}' "$out/geometry.json" > "$out/manifest.json"
(cd "$out" && sha256sum bench.glb geometry.json manifest.json > SHA256SUMS && sha256sum -c SHA256SUMS)
