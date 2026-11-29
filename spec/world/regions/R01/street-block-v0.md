# First assembled street-block proposal — V0

Status: **owner-approved bounded test layout (2026-11-29)**, derived from the existing R01 planning draft. This is the next integration step after the M01 owner accepted the native asset gallery as a technical prototype. It is not approval of the full district, a production map, new asset manufacturing, or player-control policy.

![Dimensioned block plan](schematics/street-block-v0.svg)

[Machine-readable placement plan](street-block-v0.json) · [Analytical check](../../../../tests/r01-street-block-study.mjs)

## Scope and rationale

Use the middle 48 m of the existing RD01 edge (N01–N04), adjacent to P01 and the promenade. The bounded plan is x=78–112 m, y=90–138 m (34 × 48 m). Reserve the two 12 m end intervals for future intersection design; no crossing, turning or signal geometry is approved. Commercial shells face west toward the street; their 8 m depth lies inside P01. Existing region nodes, parcels, expansion ports and full extent are unchanged. No real addresses or copied map geometry.

The first assembled scene reuses immutable G2 assets at original scale, with stable instance IDs and cardinal heading. All five types can be reused without generating new family variants. Owner feedback: distinctive non-car prototypes are good starting points, the sedan is deliberately rough and will be refined through the later reference-based generic vehicle campaign. The first environment should retain expressive realism and distinctive character; final materials, palette, vehicle styling and production quality remain open.

| Component | Count |
| --- | ---: |
| 6 m sidewalk strip | 16 |
| Storefront | 4 |
| Palm | 4 |
| Bench | 2 |
| Parked sedan | 4 |
| Total | 30 |

The nominal 97,664 instanced logical triangles exclude new ground/road geometry; this is not a measured draw count or performance budget. Four identical storefront shells are a placement test, not four finished businesses. Flat bands stand in for asphalt, parking, frontage, verge and promenade buffers. No traffic, player interaction, interior, living population, weather or soundscape integration in this first static increment.

## Placement contract and verification

Local asset +Z heading is expressed in map coordinates (south=0°, east=90°, north=180°, west=270°). Apply the existing documented G3 import convention once, then derive placement rotations from the map heading. No second implicit half-turn, scaling or artistic geometry edits. Verify actual transformed visual/proxy footprints against the draft and compare native/browser. Crossfall is toward the road on both sidewalk strips. Grade, curb transitions, foundations, canopy overhead clearance, accessibility and full 3D seams require runtime work; a flat-plan pass is not evidence of road design compliance or collision-free traversal.

The analytical validator was executed in the agent JavaScript environment against the persisted plan and existing region draft, using the exact validator body with filesystem loading replaced by supplied data. Result: 30 instances, 435 footprint-pair checks, 14 sidewalk joins, 96 m total sidewalk coverage, 97,664 nominal asset triangles, five rejected negative cases (gap, car in travel strip, reversed storefront, duplicate ID and strip discontinuity). Node standalone/CI execution, actual GLB placement, rendering and human review are unverified. No production asset or region status changed.

Run locally or in CI:
```sh
node tests/r01-street-block-study.mjs
```

## Review and next increment

Proposed street cross-section: 7 m travel band, 2.4 m parking each side, 1.5 m furnishing strips, 1.8 m sidewalks and buffers. Exact dimensions, park/bench facing, parking policy and commercial frontage arrangement are provisional technical choices. The owner may approve this bounded test layout without approving the full R01 extent, canals or production street design.

Owner approved the bounded V0 layout on 2026-11-29. The full district remains unapproved.

Next: standalone validation in CI; implement one static assembly fixture reusing the archived assets and data, simple ground/road surfaces, explicit transforms, a neutral inspection camera and one scene view. Verify actual geometry bounds and clearance; measure native/browser separately. Do not adopt final game camera or controls, add a new renderer, or begin traffic/AI or permanent vehicle replacement. Batch the next owner QA around the assembled scene rather than requesting the old gallery again. Full M02 layout/scale gate remains open.
