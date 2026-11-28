#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# == 2 ]] || { echo "usage: bash tools/stage-palm.sh NEW_DIRECTORY ROOT_SEED" >&2; exit 2; }
out=$1
seed=$2
[[ "$seed" =~ ^[0-9]+$ && ! -e "$out" ]] || { echo "invalid seed or existing output" >&2; exit 2; }
p=spec/assets/families/A06/palm/variants/fuller-crown.json
m=spec/assets/families/A06/palm/manifest.json
jq -e '(.stage=="spec-ready" or .stage=="prototype" or .stage=="validated" or .stage=="accepted") and .review.status=="passed" and (.selected_types|index("A06.palm.01")!=null)' "$m" >/dev/null
check-jsonschema --schemafile spec/schemas/palm-study.schema.json "$p"
jq -e '.maintenance=="trimmed" and .skirt_depth==0' "$p" >/dev/null
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jq -e -f tools/validate-palm-study.jq "$p" > "$tmp/report.json"
jq -f tools/palm-blade-incidence.jq "$p" > "$tmp/incidence.json"
jq -e -f tools/validate-palm-incidence.jq "$tmp/incidence.json" >/dev/null
jq --slurpfile report "$tmp/report.json" -f tools/palm-blade-samples.jq "$p" > "$tmp/samples.json"
jq -e --slurpfile incidence "$tmp/incidence.json" -f tools/validate-palm-samples.jq "$tmp/samples.json" >/dev/null
node tests/palm-crown-mount-feasibility.mjs "$p" > "$tmp/mount.json"
mapfile -t args < <(jq -r '[.stem_height,.base_radius,.upper_radius,.flare_height,.crown_depth,.frond_count,.petiole_length,.blade_span,.blade_radial_length,.segment_count,.fan_opening_deg,.pleat_amplitude,.droop,.scar_spacing,.skirt_depth,.petiole_bend_deg,.petiole_root_radius,.petiole_tip_radius,.blade_connected_fraction,.tip_gap_fraction][]' "$p")
cargo run --locked --manifest-path generators/static-assets/Cargo.toml --bin palm -- "$out" "$seed" "${args[@]}"
jq -e --slurpfile mount "$tmp/mount.json" 'def near($a;$b): (($a-$b)|fabs)<1e-9; . as $a | $mount[0] as $m | near(.margins_m.root_cap;$m.min_cap_margin_m) and near(.margins_m.root_spacing;$m.min_root_center_spacing_m) and near(.margins_m.capsules;$m.contacts.min_tube_capsule_gap_m) and near(.margins_m.blade_stem;$m.contacts.min_blade_stem_halfspace_gap_m) and near(.margins_m.post_root_stem;$m.contacts.min_post_root_ring_halfspace_gap_m) and all(range(0;32); . as $i | all(range(0;3); . as $k | near($a.attachments[$i].root[$k];$m.mounts[$i].root[$k]) and near($a.attachments[$i].tip[$k];$m.mounts[$i].tip[$k])))' "$out/geometry.json" >/dev/null
jq -S --arg source_revision "$(git rev-parse HEAD)" --arg toolchain "$(rustc --version)" --arg nix_lock_sha256 "$(sha256sum flake.lock | cut -d' ' -f1)" --arg parameter_sha256 "$(sha256sum "$p" | cut -d' ' -f1)" --arg asset_sha256 "$(sha256sum "$out/palm.glb" | cut -d' ' -f1)" --slurpfile params "$p" --slurpfile manifest "$m" '. + {source_revision:$source_revision,toolchain:$toolchain,nix_lock_sha256:$nix_lock_sha256,parameter_sha256:$parameter_sha256,asset_sha256:$asset_sha256,parameters:$params[0],spec_revision:$manifest[0].revision,provenance:{geometry:"original procedural",material:"original diagnostic colors; cylindrical and radial charts; single two-sided blade surface",license:"repository LICENSE"},status:"staging-unaccepted"}' "$out/geometry.json" > "$out/manifest.json"
(cd "$out" && sha256sum palm.glb geometry.json manifest.json > SHA256SUMS && sha256sum -c SHA256SUMS)
