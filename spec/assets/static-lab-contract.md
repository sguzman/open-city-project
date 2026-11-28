# M01 static manufacturing and inspection contract

Status: proposed shared contract for the five bounded representatives; no G1 promotion, production generator or asset. Read with [geometry contract](geometry-contract.md), family-specific technical reviews and the [consolidated readiness review](../../milestones/M01-asset-laboratory/consolidated-readiness.md). All dimensions and topology targets refer to the selected study inputs; alternative appearance and nominal variant choices remain unapproved.

## Inputs, deterministic build and failure behavior

Input is a ready family manifest revision, selected type and variant ID, canonical schema-validated parameter object, unsigned 64-bit root seed, explicit generator revision and toolchain lock. For M01, use only the named nominal and comparison fixtures, not arbitrary independent draws across schema ranges. A schema-valid combination is not necessarily a correlated valid combination. Run family analytical validation first. No seed changes structural dimensions for these fixed fixtures.

Use the existing OCP-SEED-V1 integer derivation from the geometry-fixtures experiment: UTF-8 version/domain/ID framing as defined by that implementation, not an additional hash algorithm. Assign independent domains geometry, materials and wear; stable type/variant/component role IDs disambiguate streams. No random draw order shared between components or domains. A material-only seed change must not change logical topology, geometry, pivots or collision. Canonically sort role IDs and serialize metadata in deterministic order. Same locked inputs and toolchain must reproduce the artifact hash; cross-platform floating-point byte equality is not promised.

Assembly order: validate ready manifest and input → derive analytical dimensions and named frames → construct logical components → check topology/contact and ownership → assign material/UV splits → derive collision and inspection LOD → export GLB and manifest → validate in staging → publish only accepted version. Reject invalid parameters, missing/duplicate roles, nonfinite values, violated geometry/attachment rules, unavailable material, budget violation or failed export with a diagnostic containing type/variant/component and failed invariant. No silent clamping, partial promotion or overwriting the last accepted artifact. Failed staging outputs may be retained as diagnostic artifacts, explicitly labeled invalid.

## Representative assembly and runtime scope

| Type | Ordered construction and ownership | Static collision / interaction |
| --- | --- | --- |
| Sidewalk | Cross rings, one welded strip, end caps only; three interior joint bands assigned once in material coordinates | Continuous top plane plus slab support, no seam step or gap; no interaction |
| Bench | Seat/back slats, continuous rails, legs, uprights; retain separately closed components and hidden mating faces; no bevel in first candidate | Static seat and frame boxes, preserve underside gap; three named seat anchors are inspection markers, not a sitting system |
| Storefront | Floor/roof, rear/side walls, parapets, facade partition, frames and closed inserts; no duplicate sign geometry | Closed footprint proxy above grade, separate foundation; threshold marker only, no door access |
| Sedan | Uncut symmetric loft, bounded wheelhouse clipping and caps, four tire/rim assemblies and fixed axle frames | Stationary exterior envelope proxy; inspect wheel axes and contact; no steering, suspension or door animation |
| Palm | Trunk rings/caps, crown frames, swept petioles, shared proximal and split distal blades | Stem-only proxy; no canopy collision, active wind or dry skirt; compare crown variants |

Each artifact carries metre units, semantic pivot and attachment frames, logical and render counts, material role map, declared visual and collision bounds, LOD and provenance. Use the tested directional conversion once at Bevy import for relevant objects; no independent second rotation. Export only original procedural materials and geometry. An intentionally open leaf surface must not be duplicated merely to simulate two-sided lighting.

## Inspection budgets (proposed, not hardware targets)

| Fixture | Logical base vertices / triangles | First-pass inspection ceiling |
| --- | ---: | ---: |
| Four-module sidewalk strip | 20 / 36 | 36 logical triangles; at most 2 material roles |
| Rectangular bench, either backrest | 144 / 216 | 216 logical triangles; 2 material roles |
| Storefront | 256 / 384 before surface splits | 384 base triangles; report material-split count separately |
| Sedan | 42 / 80 uncut body + 1,544 / 3,072 wheel assemblies | Exact wheel counts; clipped body count pending clipping design; do not assert final total yet |
| Palm, reduced crown | 9,626 / 14,400 | 14,400 logical triangles; at most 3 material roles |
| Palm, fuller crown | 12,802 / 19,136 | 19,136 logical triangles; at most 3 material roles |

All counts refer to specific proposed construction and are not measured mesh performance. Storefront material-split and sedan clipped limits must be established after their bounded algorithms are specified, before G1. One inspection LOD per fixture (LOD0); no claim of city-scale batching or final LOD distance. Use metre-based UV phase on slab and architectural surfaces, cylindrical seam on trunk and wheels, radial blade UVs, and explicit chart ownership for remaining surfaces. Use original neutral material candidates, no external textures, branded media or final palette selection. Report GLB bytes, logical/render vertices, triangles, material slots, primitives, load time, measured frame time and environment separately. No arbitrary FPS threshold inferred from software Chrome. Any city-wide budget is a separate D13 decision.

## G2 and G3 evidence matrix

| Check | G2 artifact gate | G3 inspection gate |
| --- | --- | --- |
| Scale, bounds, pivots, attachments | Compare decoded artifact to analytical expected positions; local max absolute error 0.0001 m | Measure imported transforms on native and browser; check exactly one facing conversion |
| Topology | Finite positions, valid indices, positive face areas, closed components where intended, no exposed duplicate faces; leaf incidence and intentional boundaries | Inspect from side/front/top/oblique and near-ground where applicable |
| Normals and UV | Unit normal length error <=1e-5; analytic expected direction dot >=0.99999 where applicable; seam phase error <=1e-5 for sidewalk | Inspect shading, seams and material assignments on both targets |
| Contacts and collision | Enforce family-specific contact/clearance constraints; no positive-volume overlap except explicitly designed interfaces with documented rationale | Traverse sidewalk seam, test static bench/storefront/sedan/stem proxies, verify no unintended canopy collision |
| Materials and provenance | All material references valid; no unreviewed external assets; record source/seed/lock/hash | Compare approved palette and silhouettes; record screenshots and deviations |
| Repeatability | Repeat same locked input; compare artifact hash; material-only seed change preserves structure | Reload exact artifact and verify identity and placement |
| Budgets | Verify pinned logical ceilings and record actual render counts/bytes | Measure target conditions and timing; no performance approval without agreed budget |

For small analytical studies use 1e-9 m comparison tolerance where stated; do not conflate with f32 runtime precision. A G2/G3 report must record exact revision, variant, environment, pass/fail/untested status and reproducible command or CI link. Review actual visual evidence in one owner QA batch after G1 and executable artifacts. No fabricated G2/G3 results.

## Remaining decisions

The sedan clipping/cap design and palm placement/projection design remain explicit pre-model gaps. Storefront surface partition and bench/sidewalk proxy details require concrete interface checks. Era/fidelity, material palette, bench and palm nominal variants remain owner choices. These are reversible proposals for the five types only, not final game policy. No modeling until formal family review.
