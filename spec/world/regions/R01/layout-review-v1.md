# R01 — District footprint review V1

**Status: owner-approved bounded district footprint (2026-11-29).** Extends the owner-approved, executed [street block V0](street-block-v0.md) without changing any of its placements. The original [region draft](region.json) and [schematic](schematics/plan.svg) remain authoritative planning inputs. No production map approval is inferred from the positive first-scene feedback.

## Recommended initial district

Keep the existing original fictional 300 × 340 m test footprint, not a literal Venice reconstruction. The 10.2 ha rectangle includes a 49 m beach strip and 29 m promenade on its western side; the ocean horizon extends visually beyond the footprint. Six inland parcels accommodate cafe/corner shop, courtyard apartments, restaurant/bicycle rental, pocket park/public toilets, market/small shops, and bungalows/apartments. Reserve the north, east and south expansion connections. This is a compact coastal neighborhood prototype, not the entire future city.

| Element | Proposed |
| --- | --- |
| Road graph | 12 nodes, 17 internal edges, 1,378 m centerline |
| Expansion connections | 3, totaling 148 m centerline within district |
| Street reservation | 24 m overall corridor, including buffers |
| Intersections | 24 × 24 m reservation around each node |
| Places | 12 conceptual categories, no real brands or interior commitment |

The reviewed V0 block remains x=78–112, y=90–138 m. Its western 2 m buffer outside the 24 m road reservation connects to the promenade edge; do not shift the block to force a uniform cross-section. Proposed coastal/local/collector travel widths 7/6.5/7 m respectively, sidewalk widths 1.8/1.8/2.4 m each side; see [machine-readable review](layout-review-v1.json) for all allocations. These are reversible game-layout parameters, not construction standards. Reserve road/intersection area now; lane topology, accessibility, grades, crossings and turning radii need later explicit validation. No canal in the first test footprint is recommended to avoid another terrain/navigation subsystem before the coastal baseline; not a permanent exclusion.

## Validation

[Analytical study](../../../../tests/r01-layout-review-study.mjs) ran in the agent JavaScript environment using the exact validator body with filesystem loading replaced by the three fetched JSON inputs. Passed 190 corridor-pair checks, 28 zone/parcel-pair checks, 160 road/area checks, graph connectivity, port boundary alignment, profile width sums and unchanged V0 block interface. Six mutated negative cases rejected. Standalone Node/CI execution, schema review, 3D geometry, actual crossings and traversal remain pending. Run `node tests/r01-layout-review-study.mjs` from the repo root.

## Integration sequence after approval

A. Extend the first street toward the beach and promenade. Reuse existing archives, original simple ground and shoreline placeholders; specify missing production families before creating them.

B. Assemble the remaining street reservations and six parcel envelopes, with explicit intersections and expansion connections. Use labeled temporary residential/civic massing until their family gates pass. Preserve existing scene and compare native/browser.

C. Improve neighborhood identity, expressive materials, shoreline and atmosphere; integrate rights-cleared sound and approved weather. Batch owner QA around an assembled coastal district, not isolated model retests.

No new final art palette, interior access, player camera/controls, traffic, population, city-wide scale or public release is authorized. Hardware budgets remain D13. Approve the 300 × 340 m footprint, six-parcel program, reserved corridors and deferred canal to proceed with the bounded district; later gameplay and production choices retain their gates.

## Owner decision

Owner approved the proposed footprint, six-parcel program, corridor reservations, expansion ports and deferred canal, and delegated reversible layout decisions within that scope. Implement increment A next. The machine-readable review input remains frozen as a proposal snapshot for reproducible checks; this approval record supersedes its proposal-only status for the stated scope.
