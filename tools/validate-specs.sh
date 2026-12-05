#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
schemas=spec/schemas
registry=project/registry.json
catalog=spec/assets/catalog.json
region=spec/world/regions/R01/region.json
yq -o=json '.' spec/ontology/world.yaml > "$tmp/world.json"
check-jsonschema --schemafile "$schemas/registry.schema.json" "$registry"
check-jsonschema --schemafile "$schemas/asset-catalog.schema.json" "$catalog"
check-jsonschema --schemafile "$schemas/region.schema.json" "$region"
check-jsonschema --schemafile "$schemas/world-ontology.schema.json" "$tmp/world.json"
check_cross() {
  jq -en --slurpfile registry "$1" --slurpfile catalog "$2" \
    --slurpfile region "$3" --slurpfile ontology "$tmp/world.json" \
    -f tools/validate-invariants.jq
}
check_cross "$registry" "$catalog" "$region"
# Negative fixtures are derived without editing tracked files.
expect_fail() {
  if check_cross "$1" "$2" "$3" > "$tmp/rejected.log" 2>&1; then
    echo "Expected invalid fixture to fail: $4" >&2; exit 1
  fi
  if ! grep -F "$4" "$tmp/rejected.log" >/dev/null; then
    cat "$tmp/rejected.log" >&2; echo "Wrong rejection reason" >&2; exit 1
  fi
}
jq '.roads[0].to="N99"' "$region" > "$tmp/bad-region.json"
expect_fail "$registry" "$catalog" "$tmp/bad-region.json" "invalid road endpoint"
jq '.parcels[0].bounds[0]=0' "$region" > "$tmp/bad-region.json"
expect_fail "$registry" "$catalog" "$tmp/bad-region.json" "overlapping zone/parcel"
jq '.assetProgram.families[0].branches[0].typeCount+=1' "$registry" > "$tmp/bad-registry.json"
expect_fail "$tmp/bad-registry.json" "$catalog" "$region" "dashboard asset projection differs"
jq '.milestones[0].dependencies += ["C99"]' "$registry" > "$tmp/bad-registry.json"
expect_fail "$tmp/bad-registry.json" "$catalog" "$region" "unknown campaign dependency"
jq '.nodes[0].x=-1' "$region" > "$tmp/bad-schema.json"
if check-jsonschema --schemafile "$schemas/region.schema.json" "$tmp/bad-schema.json" > "$tmp/schema.log" 2>&1; then
  echo "Expected schema rejection" >&2; exit 1
fi
echo "Negative fixtures rejected"

# Every active family must have a matching manifest; no unscoped placeholder counts.
check_family() {
  check-jsonschema --schemafile "$schemas/asset-family.schema.json" "$1" &&
    jq -en --slurpfile manifest "$1" --slurpfile catalog "$2" \
      --slurpfile registry "$registry" -f tools/validate-family.jq
}
while IFS= read -r branch_id; do
  family_id="${branch_id%%.*}"
  branch_key="${branch_id#*.}"
  manifest="spec/assets/families/$family_id/$branch_key/manifest.json"
  check_family "$manifest" "$catalog"
  test "$(jq -r '.branch_id' "$manifest")" = "$branch_id"
  while IFS= read -r evidence; do
    case "$evidence" in *..*) echo "Unsafe evidence path" >&2; exit 1;; esac
    test -f "$evidence" || { echo "Missing evidence: $evidence" >&2; exit 1; }
  done < <(jq -r '[.sections[].evidence[], .review.evidence[]] | unique[]' "$manifest")
done < <(jq -r '.families[].branches[] | select(.status!="unscoped") | .id' "$catalog")
draft=spec/assets/families/A02/car/manifest.json
jq '.stage="spec-ready" | .sections.acceptance.status="draft" | .review.status="pending"' "$draft" > "$tmp/premature.json"
jq '(.families[].branches[]|select(.id=="A02.car")|.status)="spec-ready"' "$catalog" > "$tmp/ready-catalog.json"
if check_family "$tmp/premature.json" "$tmp/ready-catalog.json" > "$tmp/family.log" 2>&1; then
  echo "Premature family readiness accepted" >&2; exit 1
fi
grep -F "premature readiness" "$tmp/family.log"

# Human scale fixture: specification only, not a production asset.
placeholder=spec/humans/placeholder.json
check-jsonschema --schemafile "$schemas/human-placeholder.schema.json" "$placeholder"
jq -e -f tools/validate-placeholder.jq "$placeholder" >/dev/null
jq '.radius=1.0' "$placeholder" > "$tmp/invalid-placeholder.json"
if jq -e -f tools/validate-placeholder.jq "$tmp/invalid-placeholder.json" >/dev/null; then
  echo "Invalid capsule dimensions accepted" >&2; exit 1
fi
jq '.anchors.ground=[0,1,0]' "$placeholder" > "$tmp/invalid-placeholder.json"
if jq -e -f tools/validate-placeholder.jq "$tmp/invalid-placeholder.json" >/dev/null; then
  echo "Invalid ground pivot accepted" >&2; exit 1
fi
echo "Human placeholder specification and negative fixtures checked"

# Sidewalk study: typed input domain and analytical seam fixture; no mesh generated.
sidewalk=spec/assets/families/A09/road/parameters.json
sidewalk_schema="$schemas/sidewalk-study.schema.json"
check-jsonschema --schemafile "$sidewalk_schema" "$sidewalk"
jq -e -f tools/validate-sidewalk-study.jq "$sidewalk" > "$tmp/sidewalk-report.json"
jq -e '.join_count == 3 and .fixture_modules == 4 and .run_length_m == 6' "$tmp/sidewalk-report.json" >/dev/null
cat "$tmp/sidewalk-report.json"
jq '.cross_slope=0.04' "$sidewalk" > "$tmp/invalid-sidewalk.json"
if check-jsonschema --schemafile "$sidewalk_schema" "$tmp/invalid-sidewalk.json" >/dev/null 2>&1; then
  echo "Excess cross slope accepted" >&2; exit 1
fi
jq '.joint_visual_width=0' "$sidewalk" > "$tmp/invalid-sidewalk.json"
check-jsonschema --schemafile "$sidewalk_schema" "$tmp/invalid-sidewalk.json"
if jq -e -f tools/validate-sidewalk-study.jq "$tmp/invalid-sidewalk.json" > "$tmp/sidewalk-error.log" 2>&1; then
  echo "Inconsistent visual joint accepted" >&2; exit 1
fi
grep -F "inconsistent visual joint" "$tmp/sidewalk-error.log"

# Bench study: analytic component positions, not generated geometry.
bench=spec/assets/families/A09/furniture/parameters.json
bench_schema="$schemas/bench-study.schema.json"
check-jsonschema --schemafile "$bench_schema" "$bench"
jq -e -f tools/validate-bench-study.jq "$bench" > "$tmp/bench-report.json"
jq -e '(.slats|length)==6 and (.anchors|length)==3 and .supports==[-0.63,0.63] and (.back_slats|length)==4 and (.frame.feet|length)==4 and (.frame.rear_extensions|length)==2 and (.frame.uprights|length)==2' "$tmp/bench-report.json" >/dev/null
jq -e 'def near($a;$b): (($a-$b)|fabs)<1e-9; .frame as $f | all(range(0;2); . as $i | $f.rear_extensions[$i] as $e | $f.uprights[$i] as $u | near($e.max[1];$u.min[1]) and near($e.max[2];-0.27) and near($e.min[2];$u.min[2]) and ($u.max[2] <= $e.max[2]) and near($e.min[0];$u.min[0]) and near($e.max[0];$u.max[0]) and ($u.max[1]>$u.min[1]))' "$tmp/bench-report.json" >/dev/null
cat "$tmp/bench-report.json"
bench_lower=spec/assets/families/A09/furniture/variants/lower-back.json
check-jsonschema --schemafile "$bench_schema" "$bench_lower"
jq -e -f tools/validate-bench-study.jq "$bench_lower" > "$tmp/bench-lower-report.json"
jq -e 'def near($a;$b): (($a-$b)|fabs)<1e-9; .reference_dimensions as $r | near($r.back_lower_gap_m;0.05) and near($r.back_upper_above_seat_m;0.47) and near($r.back_setback_m;0.025) and ($r.back_lower_gap_m<=0.051) and (.back_slats|length)==4 and near(.back_slats[0].center[1];0.545) and near(.back_slats[-1].center[1];0.875)' "$tmp/bench-lower-report.json" >/dev/null
jq -e '.reference_dimensions.back_lower_gap_m>0.051' "$tmp/bench-report.json" >/dev/null
jq -e -s '.[0].frame==.[1].frame and .[0].slats==.[1].slats and .[0].anchors==.[1].anchors' "$tmp/bench-report.json" "$tmp/bench-lower-report.json" >/dev/null
echo "Bench lower-back candidate and unchanged frame/seat/anchors verified"
for fixture in '.slat_count=7' '.support_offset=0.85' '.anchor_count=4 | .anchor_spacing=0.65' '.foot_offset=0.25 | .leg_depth=0.09' '.back_slat_count=5' '.back_reach=0.3'; do
  jq "$fixture" "$bench" > "$tmp/invalid-bench.json"
  check-jsonschema --schemafile "$bench_schema" "$tmp/invalid-bench.json"
  if jq -e -f tools/validate-bench-study.jq "$tmp/invalid-bench.json" > "$tmp/bench-error.log" 2>&1; then
    echo "Invalid bench assembly accepted: $fixture" >&2; exit 1
  fi
  grep -E 'slat partition mismatch|support outside seat envelope|anchor outside seat envelope|invalid frame envelope|back partition mismatch|back support clearance' "$tmp/bench-error.log"
done

# Selected vertical lower-back bench component attachment.
node tests/bench-component-contact-study.mjs "$bench_lower" > "$tmp/bench-contacts.json"
jq -e '.components==18 and .pairs==153 and .connected==18 and .contacts=={seat_rail:12,back_upright:8,rail_leg:4,rail_upright:2} and .logical_vertices==144 and .logical_triangles==216 and .negative_tests==["rail contact gap"]' "$tmp/bench-contacts.json" >/dev/null
cat "$tmp/bench-contacts.json"

# Bench and sidewalk nominal static proxies, no physics engine.
node tests/sidewalk-bench-interface-study.mjs "$sidewalk" "$bench" "$bench_lower" > "$tmp/static-interfaces.json"
jq -e '.sidewalk.proxy_triangles==12 and .sidewalk.visual_triangles==36 and .sidewalk.seam_samples==9 and .sidewalk.max_height_jump_m<1e-9 and (.sidewalk.bands|length)==3 and all([.bench,.lower_back][]; .proxy_count==10 and .proxy_triangles==120 and (.feet|length)==4 and (.anchors|length)==3 and ((.underseat_clear_width_m-1.2)|fabs)<1e-9 and ((.underseat_clear_height_m-0.37)|fabs)<1e-9) and .bench.anchors==.lower_back.anchors and .bench.feet==.lower_back.feet' "$tmp/static-interfaces.json" >/dev/null
jq 'del(.bench.proxies,.lower_back.proxies)' "$tmp/static-interfaces.json"

# Storefront study: analytic facade partition and aperture envelopes.
storefront=spec/assets/families/A08/commercial/parameters.json
storefront_schema="$schemas/storefront-study.schema.json"
check-jsonschema --schemafile "$storefront_schema" "$storefront"
jq -e -f tools/validate-storefront-study.jq "$storefront" > "$tmp/storefront-report.json"
jq -e '(.bays|length)==5 and .threshold==[0,0,0] and (.bays[4].x_max-3|fabs)<1e-9 and (.display_clear|length)==2 and (.sections.door_rough_x[1]-0.5|fabs)<1e-9 and (.sections.roof_bottom-3.57|fabs)<1e-9' "$tmp/storefront-report.json" >/dev/null
cat "$tmp/storefront-report.json"
jq --slurpfile report "$tmp/storefront-report.json" -f tools/storefront-study-boxes.jq "$storefront" > "$tmp/storefront-boxes.json"
jq -e -f tools/validate-storefront-boxes.jq "$tmp/storefront-boxes.json" > "$tmp/storefront-box-report.json"
cat "$tmp/storefront-box-report.json"
jq -e 'def near($a;$b): (($a-$b)|fabs)<1e-9; . as $r | .component_count==32 and .pairs_checked==496 and .base_triangles==384 and all(range(0;3); . as $i | near($r.bounds.min[$i];[-3,-0.12,-8][$i]) and near($r.bounds.max[$i];[3,4.2,0][$i]))' "$tmp/storefront-box-report.json" >/dev/null
jq '.[1].min[1]=0' "$tmp/storefront-boxes.json" > "$tmp/storefront-overlap.json"
if jq -e -f tools/validate-storefront-boxes.jq "$tmp/storefront-overlap.json" > "$tmp/storefront-box-error.log" 2>&1; then
  echo "Overlapping storefront components accepted" >&2; exit 1
fi
grep -F "positive-volume component overlap" "$tmp/storefront-box-error.log"
for fixture in '.width=7' '.facade.door_clear_target=1.4' '.facade.sign_band_top=4' '.facade.door_clear_target=1.25' '.facade.glazing_recess=0.12' '.parapet_thickness=0.3'; do
  jq "$fixture" "$storefront" > "$tmp/invalid-storefront.json"
  check-jsonschema --schemafile "$storefront_schema" "$tmp/invalid-storefront.json"
  if jq -e -f tools/validate-storefront-study.jq "$tmp/invalid-storefront.json" > "$tmp/storefront-error.log" 2>&1; then
    echo "Invalid facade accepted: $fixture" >&2; exit 1
  fi
  grep -E 'facade partition mismatch|door envelope mismatch|vertical band mismatch|frame aperture mismatch|frame depth mismatch|shell section mismatch' "$tmp/storefront-error.log"
done

# Storefront face adjacency and conforming material partition.
node tests/storefront-surface-study.mjs "$storefront" "$tmp/storefront-boxes.json" > "$tmp/storefront-surface.json"
jq -e '.component_count==32 and .pairs==496 and .face_adjacencies==86 and .connected_components==1 and .facade_section.cells==130 and ((.facade_section.area_m2-25.92)|fabs)<1e-9 and ((.contact_area_m2-25.4398)|fabs)<1e-9 and .material_splits==6 and .logical_vertices==280 and .logical_triangles==432 and .roles=={opaque_wall:230,roof:18,trim:132,glazing:24,door:12,base_panel:4,sign_backing:12} and .negative_tests==["missing glazing strip"]' "$tmp/storefront-surface.json" >/dev/null
jq 'del(.items,.adj)' "$tmp/storefront-surface.json"

# Static storefront frontage placement and parcel edge checks.
node tests/storefront-placement-study.mjs "$storefront" > "$tmp/storefront-placement.json"
jq -e '.poses==3 and .corner_checks==48 and .adjacent_edge_checks==3 and (.frames|length)==5 and (.boxes|length)==2 and .negative_tests==["reflected frontage frame"]' "$tmp/storefront-placement.json" >/dev/null
cat "$tmp/storefront-placement.json"

# Sedan study: nominal static wheel and body envelopes, not vehicle dynamics.
sedan=spec/assets/families/A02/car/parameters.json
sedan_schema="$schemas/sedan-study.schema.json"
check-jsonschema --schemafile "$sedan_schema" "$sedan"
jq -e -f tools/validate-sedan-study.jq "$sedan" > "$tmp/sedan-report.json"
jq -e '(.wheels|length)==4 and (.axle_centers|length)==2 and (.body_sections|length)==7 and (.static_wheel_keepouts|length)==4 and ((.body_sections[3].crown_y-1.43)|fabs)<1e-9 and ((.bounds.z[1]-.bounds.z[0]-4.8)|fabs)<1e-9' "$tmp/sedan-report.json" >/dev/null
cat "$tmp/sedan-report.json"
# Static sedan manufacturing study, separate from primary envelope validation.
jq --slurpfile report "$tmp/sedan-report.json" -e -f tools/validate-sedan-wheel-study.jq "$sedan" > "$tmp/sedan-wheel-report.json"
cat "$tmp/sedan-wheel-report.json"
jq -e -f tools/validate-sedan-polygons.jq "$tmp/sedan-wheel-report.json" > "$tmp/sedan-polygon-report.json"
cat "$tmp/sedan-polygon-report.json"
jq -e '.tire_area_m2>0 and (.station_areas_m2|length)==7 and all(.station_areas_m2[];.area>0) and .midpoints_checked==6' "$tmp/sedan-polygon-report.json" >/dev/null
for fixture in '.meridian|=reverse' '.loft.sections[3].ring[1]=[0,0.5]' '.loft.sections[0].ring|=reverse'; do
  jq "$fixture" "$tmp/sedan-wheel-report.json" > "$tmp/invalid-sedan-polygon.json"
  if jq -e -f tools/validate-sedan-polygons.jq "$tmp/invalid-sedan-polygon.json" > "$tmp/sedan-polygon-error.log" 2>&1; then
    echo "Invalid sedan polygon accepted: $fixture" >&2; exit 1
  fi
  grep -E 'nonconvex or reversed tire meridian|nonconvex or reversed body ring' "$tmp/sedan-polygon-error.log"
done
jq -e '. as $r | .wheel_assemblies.logical_vertices==1544 and .wheel_assemblies.triangles==3072 and (.meridian|length)==6 and (.loft.sections|length)==7 and .loft.triangles==80 and (.cutouts|length)==4 and ((.cutouts[0].max[0]+0.6625)|fabs)<1e-9 and ((.cutouts[2].max[0]+0.6725)|fabs)<1e-9 and ((.cutouts[0].max[1]-0.655)|fabs)<1e-9 and ((.cutouts[0].min[2]-1.055)|fabs)<1e-9' "$tmp/sedan-wheel-report.json" >/dev/null
jq -e --slurpfile keep "$tmp/sedan-report.json" '. as $r | all(range(0;4); . as $i | all(range(0;3); . as $k | $r.cutouts[$i].min[$k]<$keep[0].static_wheel_keepouts[$i].min[$k] and $r.cutouts[$i].max[$k]>$keep[0].static_wheel_keepouts[$i].max[$k]))' "$tmp/sedan-wheel-report.json" >/dev/null
for fixture in '.wheel_shoulder_radius=0.32' '.wheel_tread_half_width=0.11' '.rim_half_width=0.12'; do
  jq "$fixture" "$sedan" > "$tmp/invalid-sedan-wheel.json"
  check-jsonschema --schemafile "$sedan_schema" "$tmp/invalid-sedan-wheel.json"
  if jq --slurpfile report "$tmp/sedan-report.json" -e -f tools/validate-sedan-wheel-study.jq "$tmp/invalid-sedan-wheel.json" > "$tmp/sedan-wheel-error.log" 2>&1; then
    echo "Invalid wheel profile accepted: $fixture" >&2; exit 1
  fi
  grep -F "invalid static wheel meridian" "$tmp/sedan-wheel-error.log"
done
for fixture in '.length=4.9' '.front_track=1.69' '.wheelbase=2.6 | .front_overhang=1.17 | .rear_overhang=1.08 | .length=4.85' '.body_stations[2].u=0.2' '.body_stations[1].u=0.24' '.body_stations[3].shoulder_fraction=0.85 | .body_stations[3].crown_height_fraction=0.8'; do
  jq "$fixture" "$sedan" > "$tmp/invalid-sedan.json"
  check-jsonschema --schemafile "$sedan_schema" "$tmp/invalid-sedan.json"
  if jq -e -f tools/validate-sedan-study.jq "$tmp/invalid-sedan.json" > "$tmp/sedan-error.log" 2>&1; then
    echo "Invalid sedan envelope accepted: $fixture" >&2; exit 1
  fi
  grep -E 'longitudinal partition mismatch|nominal tire envelope exceeds body width|wheelbase proportion outside study|body station order mismatch|body axle station mismatch|body section envelope mismatch' "$tmp/sedan-error.log"
done

# Isolated sedan clipping feasibility: nominal partition, not production geometry.
node tests/sedan-partition-feasibility.mjs "$sedan" > "$tmp/sedan-partition.json"
cat "$tmp/sedan-partition.json"
jq -e '.provenance.observations==4040 and .provenance.canonical_vertices==592 and .provenance.boundary_vertices==357 and .provenance.max_scatter_m<1e-9 and .provenance.max_reconstruction_error_m<1e-9 and .provenance.negative_tests==["unrelated vertex"]' "$tmp/sedan-partition.json" >/dev/null
jq -e '.input_tetrahedra==72 and .input_boundary_triangles==80 and .pairwise_sat_checks==2556 and .fragments==594 and .retained==528 and .removed==66 and .singleton_faces_checked==330 and .fan_triangles=={body:1112,wheelhouse:412} and .boundary_topology=={vertices:357,edges:762,faces:407,euler:2,bad_vertex_links:0,connected:true} and (.negative_tests|length)==4' "$tmp/sedan-partition.json" >/dev/null

jq -e '(.sections|length)==4 and .sections[0].section_solid_area_m2==null and all(.sections[1:][]; .section_solid_area_m2>0 and .section_void_area_m2>0) and ((.sections[1].section_void_area_m2-0.6821645385594167)|fabs)<1e-9 and ((.sections[2].section_void_area_m2-0.11622403802228415)|fabs)<1e-9 and ((.sections[3].section_void_area_m2-0.13748378445024656)|fabs)<1e-9' "$tmp/sedan-partition.json" >/dev/null
node tests/sedan-partition-feasibility.mjs "$sedan" --svg > "$tmp/sedan-clipped.svg"
cmp "$tmp/sedan-clipped.svg" "spec/assets/families/A02/car/schematics/clipped-sections.svg"

# Fan palm study: analytical trunk and crown parameters, no generated meshes.
palm=spec/assets/families/A06/palm/parameters.json
palm_schema="$schemas/palm-study.schema.json"
check-jsonschema --schemafile "$palm_schema" "$palm"
jq -e -f tools/validate-palm-study.jq "$palm" > "$tmp/palm-report.json"
jq -f tools/palm-blade-incidence.jq "$palm" > "$tmp/palm-incidence.json"
jq -e -f tools/validate-palm-incidence.jq "$tmp/palm-incidence.json" > "$tmp/palm-incidence-report.json"
cat "$tmp/palm-incidence-report.json"
jq --slurpfile report "$tmp/palm-report.json" -f tools/palm-blade-samples.jq "$palm" > "$tmp/palm-samples.json"
jq -e --slurpfile incidence "$tmp/palm-incidence.json" -f tools/validate-palm-samples.jq "$tmp/palm-samples.json" > "$tmp/palm-sample-report.json"
cat "$tmp/palm-sample-report.json"
jq -e '.samples==323 and .faces_checked==448 and .minimum_distal_gap_m>0 and .minimum_projected_double_area_m2>0' "$tmp/palm-sample-report.json" >/dev/null
jq '.samples[2]=.samples[1]' "$tmp/palm-samples.json" > "$tmp/invalid-palm-samples.json"
if jq -e --slurpfile incidence "$tmp/palm-incidence.json" -f tools/validate-palm-samples.jq "$tmp/invalid-palm-samples.json" > "$tmp/palm-sample-error.log" 2>&1; then
  echo "Collapsed blade sample accepted" >&2; exit 1
fi
grep -F "nonpositive projected blade face" "$tmp/palm-sample-error.log"
jq -e '.blade=={vertices:323,edges:770,triangles:448,boundary_edges:196,euler:1} and .total=={vertices:9626,triangles:14400}' "$tmp/palm-incidence-report.json" >/dev/null
for fixture in '.faces += [.faces[0]]' '.faces[1]|=reverse'; do
  jq "$fixture" "$tmp/palm-incidence.json" > "$tmp/invalid-palm-incidence.json"
  if jq -e -f tools/validate-palm-incidence.jq "$tmp/invalid-palm-incidence.json" > "$tmp/palm-incidence-error.log" 2>&1; then
    echo "Invalid palm face incidence accepted: $fixture" >&2; exit 1
  fi
  grep -E 'duplicate abstract face|invalid abstract edge incidence' "$tmp/palm-incidence-error.log"
done
jq -e '(.frond_anchors|length)==24 and (.stem_profile|length)==4 and .crown==[0,20,0] and all(.frond_anchors[];.azimuth_deg>=0 and .azimuth_deg<360)' "$tmp/palm-report.json" >/dev/null
jq -e 'def near($a;$b): (($a-$b)|fabs)<1e-9; .blade_profile as $b | ($b.samples|length)==33 and near($b.samples[0].x;-0.55) and near($b.samples[-1].x;0.55) and near($b.samples[16].z;0.8) and all($b.samples[];.radius<=0.800000001) and ($b.ellipse_k>=1) and (.crown_radial_bound_m>1.61)' "$tmp/palm-report.json" >/dev/null
jq -e 'def near($a;$b): (($a-$b)|fabs)<1e-9; .petiole_profile.samples as $a | .blade_deformation.samples as $d | ($a|length)==9 and near($a[0].y;0) and near($a[0].z;0) and near($a[0].radius;0.025) and near($a[-1].radius;0.012) and all($a[]; (.y*.y+.z*.z)<=0.650000001*0.650000001 and near((.tangent[1]*.tangent[1]+.tangent[2]*.tangent[2]);1)) and ($d|length)==5 and near($d[0].ridge_even_y;0) and near($d[2].gap_fraction;0) and near($d[-1].ridge_odd_y;-0.325) and near($d[-1].gap_fraction;0.12)' "$tmp/palm-report.json" >/dev/null
jq '{crown,stem_profile,crown_radial_bound_m,blade_profile:(.blade_profile|del(.samples)),petiole_tip:.petiole_profile.samples[-1],frond_count:(.frond_anchors|length)}' "$tmp/palm-report.json"
for fixture in '.base_radius=0.16 | .upper_radius=0.25' '.blade_radial_length=0.5 | .blade_span=1.4' '.fan_opening_deg=100 | .blade_span=1.4' '.skirt_depth=1' '.petiole_tip_radius=0.035'; do
  jq "$fixture" "$palm" > "$tmp/invalid-palm.json"
  check-jsonschema --schemafile "$palm_schema" "$tmp/invalid-palm.json"
  if jq -e -f tools/validate-palm-study.jq "$tmp/invalid-palm.json" > "$tmp/palm-error.log" 2>&1; then
    echo "Invalid palm envelope accepted: $fixture" >&2; exit 1
  fi
  grep -E 'invalid taper envelope|invalid blade envelope|maintenance and skirt mismatch|invalid petiole taper' "$tmp/palm-error.log"
done
jq '.maintenance="retained-skirt" | .skirt_depth=1.2' "$palm" > "$tmp/skirt-palm.json"
check-jsonschema --schemafile "$palm_schema" "$tmp/skirt-palm.json"
jq -e -f tools/validate-palm-study.jq "$tmp/skirt-palm.json" >/dev/null
jq '.petiole_bend_deg=0' "$palm" > "$tmp/straight-palm.json"
check-jsonschema --schemafile "$palm_schema" "$tmp/straight-palm.json"
jq -e -f tools/validate-palm-study.jq "$tmp/straight-palm.json" | jq -e '.petiole_profile.samples[-1].y==0 and .petiole_profile.samples[-1].z==0.65' >/dev/null

# Fuller crown comparison; unchanged baseline and blade topology.
full_palm=spec/assets/families/A06/palm/variants/fuller-crown.json
check-jsonschema --schemafile "$palm_schema" "$full_palm"
jq -e --slurpfile base "$palm" '.frond_count==32 and .petiole_length==1.25 and (del(.frond_count,.petiole_length)==($base[0]|del(.frond_count,.petiole_length)))' "$full_palm" >/dev/null
jq -e -f tools/validate-palm-study.jq "$full_palm" > "$tmp/full-palm-report.json"
jq -f tools/palm-blade-incidence.jq "$full_palm" > "$tmp/full-palm-incidence.json"
jq -e -f tools/validate-palm-incidence.jq "$tmp/full-palm-incidence.json" > "$tmp/full-palm-incidence-report.json"
jq --slurpfile report "$tmp/full-palm-report.json" -f tools/palm-blade-samples.jq "$full_palm" > "$tmp/full-palm-samples.json"
jq -e --slurpfile incidence "$tmp/full-palm-incidence.json" -f tools/validate-palm-samples.jq "$tmp/full-palm-samples.json" > "$tmp/full-palm-sample-report.json"
jq -e --slurpfile base "$tmp/palm-report.json" 'def near($a;$b): (($a-$b)|fabs)<1e-9; . as $r | (.frond_anchors|length)==32 and near(.frond_anchors[-1].height_m;19.4) and near(.crown_radial_bound_m-$base[0].crown_radial_bound_m;0.6) and near(.petiole_profile.samples[-1].z/$base[0].petiole_profile.samples[-1].z;1.25/0.65) and .blade_profile==$base[0].blade_profile and .stem_profile==$base[0].stem_profile' "$tmp/full-palm-report.json" >/dev/null
jq -e --slurpfile base "$tmp/palm-incidence-report.json" '.blade==$base[0].blade and .total=={vertices:12802,triangles:19136}' "$tmp/full-palm-incidence-report.json" >/dev/null
cmp "$tmp/full-palm-samples.json" "$tmp/palm-samples.json"
cmp "$tmp/full-palm-sample-report.json" "$tmp/palm-sample-report.json"
jq '{crown_radial_bound_m,frond_count:(.frond_anchors|length),petiole_tip:.petiole_profile.samples[-1]}' "$tmp/full-palm-report.json"
cat "$tmp/full-palm-incidence-report.json"

# Static palm crown mount feasibility; both unapproved comparison candidates.
node tests/palm-crown-mount-feasibility.mjs "$palm" > "$tmp/palm-mount.json"
node tests/palm-crown-mount-feasibility.mjs "$full_palm" > "$tmp/full-palm-mount.json"
for report in "$tmp/palm-mount.json" "$tmp/full-palm-mount.json"; do
  jq -e '.fronds==.root_frames and .fronds==.tip_frames and .fronds==(.mounts|length) and .blade_samples_per_frond==323 and .world_samples==(.fronds*332) and .min_cap_margin_m>0 and .min_root_center_spacing_m>0.05 and .max_sample_radial_m<.conservative_radial_bound_m and (.negative_checks|length)==2' "$report" >/dev/null
  jq 'del(.mounts)' "$report"
done
jq -e '.fronds==24 and ((.max_sample_radial_m-1.6371925005712908)|fabs)<1e-9' "$tmp/palm-mount.json" >/dev/null
jq -e '.fronds==32 and ((.max_sample_radial_m-2.22930864286789)|fabs)<1e-9' "$tmp/full-palm-mount.json" >/dev/null

# Static crown separation: conservative capsule and radial support checks.
for report in "$tmp/palm-mount.json" "$tmp/full-palm-mount.json"; do
  jq -e '.contacts.capsule_pairs==(.fronds*(.fronds-1)/2*64) and .contacts.unresolved_capsule_pairs==0 and (.contacts.unresolved_frond_pairs|length)==0 and .contacts.min_tube_capsule_gap_m>0 and .contacts.min_blade_stem_halfspace_gap_m>0 and .contacts.min_post_root_ring_halfspace_gap_m>0 and .contacts.static_crown_radius_m==.conservative_radial_bound_m' "$report" >/dev/null
done

# Cross-frond surface contact comparison, not a production mesh gate.
node tests/palm-crown-mount-feasibility.mjs "$palm" --contacts > "$tmp/palm-contacts.json"
node tests/palm-crown-mount-feasibility.mjs "$full_palm" --contacts > "$tmp/full-palm-contacts.json"
jq -e '.self_tests==5 and .blade_blade.component_pairs==276 and .blade_blade.triangle_contacts==205 and (.blade_blade.frond_pairs|length)==19 and .blade_tube.component_pairs==552 and .blade_tube.narrow_tests==0' "$tmp/palm-contacts.json" >/dev/null
jq -e '.self_tests==5 and .blade_blade.component_pairs==496 and .blade_blade.triangle_contacts==0 and (.blade_blade.frond_pairs|length)==0 and .blade_tube.component_pairs==992 and .blade_tube.narrow_tests==0' "$tmp/full-palm-contacts.json" >/dev/null
jq -e '.self.blade_projected_pairs==100128 and .self.closed_tubes==24 and .self.station_checks==13824 and .self.nonincident_tube_pairs==226944 and .self.own_tip_plane_checks==24 and .self.foreign_containment_pairs==552 and .self.min_tube_volume_m3>0 and .self.min_station_separation_m>0 and .self.min_blade_forward_m>0' "$tmp/palm-contacts.json" >/dev/null
jq -e '.self.blade_projected_pairs==100128 and .self.closed_tubes==32 and .self.station_checks==18432 and .self.nonincident_tube_pairs==302592 and .self.own_tip_plane_checks==32 and .self.foreign_containment_pairs==992 and .self.min_tube_volume_m3>0 and .self.min_station_separation_m>0 and .self.min_blade_forward_m>0' "$tmp/full-palm-contacts.json" >/dev/null
cat "$tmp/palm-contacts.json" "$tmp/full-palm-contacts.json"

# Same-scale static crown occupancy projections and tube emergence.
for report in "$tmp/palm-mount.json" "$tmp/full-palm-mount.json"; do
  jq -e '.blade_triangles==(.fronds*448) and .tube_triangles==(.fronds*144) and .min_tip_cap_side_margin_m>0 and .max_tube_sample_radius_m<.conservative_radial_bound_m' "$report" >/dev/null
done
node tests/palm-crown-mount-feasibility.mjs "$palm" "$full_palm" > "$tmp/palm-projection.json"
jq -e 'map(.union_cells)==[16182,8001,26317,12297] and all(.[]; .union_cells>=.blade_cells and .union_cells>=.tube_cells and .union_cells<=.blade_cells+.tube_cells)' "$tmp/palm-projection.json" >/dev/null
node tests/palm-crown-mount-feasibility.mjs "$palm" "$full_palm" --svg > "$tmp/palm-crown-comparison.svg"
cmp "$tmp/palm-crown-comparison.svg" "spec/assets/families/A06/palm/schematics/crown-comparison.svg"

# Planned audio records remain artifact-free until rights review.
audio=spec/audio/catalog.json
check-jsonschema --schemafile "$schemas/audio-plan.schema.json" "$audio"
jq -e --slurpfile region "$region" '
  (.sounds|map(.id)|length)==(.sounds|map(.id)|unique|length) and
  all(.sounds[]; .context as $ctx | ($ctx=="R01" or any($region[0].parcels[]; .id==$ctx) or any($region[0].zones[]; .id==$ctx)))' "$audio" >/dev/null
jq '.sounds[0].artifact="unreviewed.wav"' "$audio" > "$tmp/invalid-audio.json"
if check-jsonschema --schemafile "$schemas/audio-plan.schema.json" "$tmp/invalid-audio.json" >/dev/null 2>&1; then
  echo "Unreviewed audio artifact accepted" >&2; exit 1
fi
echo "Audio plan validated; no artifacts authorized"

# Reproducible dimensional study drawings; compare byte-for-byte.
jq -r -f tools/render-study-schematic.jq "spec/assets/families/A09/road/parameters.json" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A09/road/schematics/dimensioned.svg"
jq -r -f tools/render-study-schematic.jq "spec/assets/families/A09/furniture/parameters.json" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A09/furniture/schematics/dimensioned.svg"
jq -r -f tools/render-study-schematic.jq "spec/assets/families/A09/furniture/variants/lower-back.json" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A09/furniture/schematics/lower-back.svg"

jq -r -f tools/render-study-schematic.jq "$storefront" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A08/commercial/schematics/dimensioned.svg"

jq -r --slurpfile wheel "$tmp/sedan-wheel-report.json" -f tools/render-sedan-schematic.jq "$tmp/sedan-report.json" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A02/car/schematics/dimensioned.svg"

jq -r --slurpfile samples "$tmp/palm-samples.json" -f tools/render-palm-schematic.jq "$tmp/palm-report.json" > "$tmp/diagram.svg"
cmp "$tmp/diagram.svg" "spec/assets/families/A06/palm/schematics/dimensioned.svg"

# G3 archive staging only: actual runtime imports remain separate.
node tools/restore-lab-assets.mjs --self-test
node tools/restore-lab-assets.mjs "$tmp/lab-stage-a"
node tools/restore-lab-assets.mjs "$tmp/lab-stage-b"
diff -r "$tmp/lab-stage-a" "$tmp/lab-stage-b"
if node tools/restore-lab-assets.mjs "$tmp/lab-stage-a" > "$tmp/lab-stage-existing.log" 2>&1; then
  echo 'Existing lab output unexpectedly accepted' >&2; exit 1
fi
grep -F 'refuse existing output' "$tmp/lab-stage-existing.log"
jq -e '.total.assets==5 and .total.vertices==72540 and .total.primitive_vertices==72588 and .total.triangles==24416 and .total.glb_bytes==2587636 and .total.primitives==135' "$tmp/lab-stage-a/inventory.json" >/dev/null
cat "$tmp/lab-stage-a/inventory.json" | jq '.total'
echo 'OCP_LAB_ARCHIVE_STAGE_VERIFIED'

# R01 bounded diagnostic weather snapshots and transition invariants.
node tests/r01-weather-study-v0.mjs

# R01 diagnostic zone audio gain invariants; no production artifacts.
node tests/r01-audio-zone-study-v0.mjs

# R01 pilot identity profile and immutable authored baseline.
node tests/r01-profile-study.mjs

# Residential nominal envelope and deterministic study diagram (not meshes).
node tests/residential-envelope-study.mjs
node tests/residential-envelope-study.mjs --svg > "$tmp/residential.svg"
cmp "$tmp/residential.svg" spec/assets/families/A08/residential/schematics/nominal.svg

# Residential component partitions and deterministic analytical report.
node tests/residential-component-study.mjs
node tests/residential-component-study.mjs --report > "$tmp/residential-components.json"
cmp "$tmp/residential-components.json" spec/assets/families/A08/residential/component-report.json

# Residential nominal exposed-boundary topology, before material subdivision.
node tests/residential-boundary-study.mjs

# Residential conforming analytical material boundary.
node tests/residential-material-study.mjs

# Residential nominal analytical attachment transforms.
node tests/residential-attachment-study.mjs

# Residential nominal analytical UV/render budget.
node tests/residential-budget-study.mjs

# Residential component elevations, deterministic nominal projections.
node tests/residential-component-drawing.mjs
node tests/residential-component-drawing.mjs --svg > "$tmp/residential-component-elevations.svg"
cmp "$tmp/residential-component-elevations.svg" spec/assets/families/A08/residential/schematics/components.svg

# Residential G2 render mesh extraction (no GLB acceptance yet).
node tests/residential-render-mesh.mjs

# Residential G2 isolated GLB export and initial decoding; no G2 acceptance.
node tools/export-residential.mjs "$tmp/residential-glb-a"
node tools/export-residential.mjs "$tmp/residential-glb-b"
diff -r "$tmp/residential-glb-a" "$tmp/residential-glb-b"
if node tools/export-residential.mjs "$tmp/residential-glb-a" > "$tmp/residential-glb-existing.log" 2>&1; then
  echo 'Existing residential output unexpectedly accepted' >&2; exit 1
fi
grep -F 'refuse existing output' "$tmp/residential-glb-existing.log"

# Audit welded topology of actual serialized residential artifacts.
node tests/residential-decoded-audit.mjs "$tmp/residential-glb-a"

# Residential permanent archive restore and exact comparison.
for name in bungalow apartment; do
  if [ "$name" = bungalow ]; then id=A08.residential.01; else id=A08.residential.03; fi
  archive="assets/generated/$id/$name-v1"
  dest="$tmp/residential-archive-$name"
  mkdir "$dest"
  base64 -d "$archive/$name.glb.b64" > "$dest/$name.glb"
  cp "$archive/manifest.json" "$archive/validation.json" "$archive/SHA256SUMS" "$dest/"
  (cd "$dest" && sha256sum -c SHA256SUMS)
  cmp "$dest/$name.glb" "$tmp/residential-glb-a/$name.glb"
  cmp "$dest/manifest.json" "$tmp/residential-glb-a/$name.glb.json"
done
