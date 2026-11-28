#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# != 2 ]]; then echo "usage: bash tools/stage-sidewalk.sh NEW_OUTPUT_DIRECTORY ROOT_SEED" >&2; exit 2; fi
out=$1
seed=$2
[[ "$seed" =~ ^[0-9]+$ ]] || { echo "unsigned decimal seed required" >&2; exit 2; }
[[ ! -e "$out" ]] || { echo "output directory already exists" >&2; exit 2; }
p=spec/assets/families/A09/road/parameters.json
manifest=spec/assets/families/A09/road/manifest.json
jq -e '(.stage=="spec-ready" or .stage=="prototype" or .stage=="validated" or .stage=="accepted") and .review.status=="passed" and (.selected_types|index("A09.road.04")!=null)' "$manifest" >/dev/null
check-jsonschema --schemafile spec/schemas/sidewalk-study.schema.json "$p"
jq -e -f tools/validate-sidewalk-study.jq "$p" >/dev/null
mapfile -t args < <(jq -r '[.width,.length,.thickness,.cross_slope,.modules_per_fixture,.joint_visual_width,.joint_visual_depth][]' "$p")
cargo run --locked --manifest-path generators/static-assets/Cargo.toml --bin ocp-static-assets -- "$out" "${args[@]}" "$seed"
rev=$(git rev-parse HEAD)
toolchain=$(rustc --version)
lock=$(sha256sum flake.lock | cut -d' ' -f1)
input=$(sha256sum "$p" | cut -d' ' -f1)
asset=$(sha256sum "$out/sidewalk.glb" | cut -d' ' -f1)
jq -S --arg source_revision "$rev" --arg toolchain "$toolchain" --arg nix_lock_sha256 "$lock" --arg parameter_sha256 "$input" --arg asset_sha256 "$asset" --slurpfile params "$p" --slurpfile manifest "$manifest" '. + {source_revision:$source_revision,toolchain:$toolchain,nix_lock_sha256:$nix_lock_sha256,parameter_sha256:$parameter_sha256,asset_sha256:$asset_sha256,parameters:$params[0],spec_revision:$manifest[0].revision,provenance:{geometry:"original procedural",material:"original procedural diagnostic color and embedded joint PNG",license:"repository LICENSE"},status:"staging-unaccepted"}' "$out/geometry.json" > "$out/manifest.json"
(cd "$out" && sha256sum sidewalk.glb geometry.json manifest.json > SHA256SUMS)
