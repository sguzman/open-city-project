#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# == 2 ]] || { echo "usage: bash tools/stage-sedan.sh NEW_DIRECTORY ROOT_SEED" >&2; exit 2; }
out=$1
seed=$2
[[ "$seed" =~ ^[0-9]+$ && ! -e "$out" ]] || { echo "invalid seed or existing output" >&2; exit 2; }
p=spec/assets/families/A02/car/parameters.json
m=spec/assets/families/A02/car/manifest.json
jq -e '(.stage=="spec-ready" or .stage=="prototype" or .stage=="validated" or .stage=="accepted") and .review.status=="passed" and (.selected_types|index("A02.car.01")!=null)' "$m" >/dev/null
check-jsonschema --schemafile spec/schemas/sedan-study.schema.json "$p"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jq -e -f tools/validate-sedan-study.jq "$p" > "$tmp/report.json"
jq --slurpfile report "$tmp/report.json" -e -f tools/validate-sedan-wheel-study.jq "$p" > "$tmp/wheels.json"
jq -e -f tools/validate-sedan-polygons.jq "$tmp/wheels.json" >/dev/null
node tests/sedan-partition-feasibility.mjs "$p" > "$tmp/partition.json"
mapfile -t args < <(jq -r '[.length,.width,.height,.wheelbase,.front_overhang,.rear_overhang,.front_track,.rear_track,.wheel_radius,.tire_width,.ground_clearance,.wheel_bore_radius,.wheel_shoulder_radius,.wheel_tread_half_width,.rim_half_width,.wheel_segments,.static_cutout_clearance,.sill_width_fraction,(.body_stations[]|.u,.width_fraction,.shoulder_fraction,.crown_width_fraction,.crown_height_fraction)][]' "$p")
cargo run --locked --manifest-path generators/static-assets/Cargo.toml --bin sedan -- "$out" "$seed" "${args[@]}"
jq -e --slurpfile part "$tmp/partition.json" --slurpfile wheel "$tmp/wheels.json" 'def near($a;$b): (($a-$b)|fabs)<1e-9; . as $a | $part[0] as $p | $wheel[0] as $w | .body.fragments==$p.fragments and .body.canonical_vertices==$p.provenance.canonical_vertices and .body.observations==$p.provenance.observations and near(.body.volumes_m3.retained;$p.volume_m3.retained) and near(.body.volumes_m3.removed;$p.volume_m3.removed) and all(range(0;4); . as $i | all(range(0;3); . as $k | near($a.clearance_boxes[$i].min[$k];$w.cutouts[$i].min[$k]) and near($a.clearance_boxes[$i].max[$k];$w.cutouts[$i].max[$k])))' "$out/geometry.json" >/dev/null
jq -S --arg source_revision "$(git rev-parse HEAD)" --arg toolchain "$(rustc --version)" --arg nix_lock_sha256 "$(sha256sum flake.lock | cut -d' ' -f1)" --arg parameter_sha256 "$(sha256sum "$p" | cut -d' ' -f1)" --arg asset_sha256 "$(sha256sum "$out/sedan.glb" | cut -d' ' -f1)" --slurpfile params "$p" --slurpfile manifest "$m" '. + {source_revision:$source_revision,toolchain:$toolchain,nix_lock_sha256:$nix_lock_sha256,parameter_sha256:$parameter_sha256,asset_sha256:$asset_sha256,parameters:$params[0],spec_revision:$manifest[0].revision,provenance:{geometry:"original procedural",material:"original diagnostic colors; angular/meridian UVs and dominant-axis body charts",license:"repository LICENSE"},status:"staging-unaccepted"}' "$out/geometry.json" > "$out/manifest.json"
(cd "$out" && sha256sum sedan.glb geometry.json manifest.json > SHA256SUMS && sha256sum -c SHA256SUMS)
