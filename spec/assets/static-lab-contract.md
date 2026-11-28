# M01 static manufacturing and inspection contract

Status: provisional owner-approved M01 inspection scope; G1 passed for the five selected nominal specifications (see g1-acceptance.md). All five bounded nominal G2 prototypes are manufactured and archived; see [G2 acceptance](g2-acceptance.md) and [v1 interface reconciliation](g2-interfaces.md). G3 runtime import and owner inspection remain pending. Read with [geometry contract](geometry-contract.md), family-specific technical reviews and the [consolidated readiness review](../../milestones/M01-asset-laboratory/consolidated-readiness.md). All dimensions and topology targets refer to the selected study inputs; the lower-back bench and fuller crown are selected for the first laboratory pass; baseline alternatives are retained and final art direction remains open.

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
| Storefront | 280 / 432 after six perimeter splits | 432 logical triangles; seven material roles |
| Sedan | 764 / 1,524 clipped body + 1,544 / 3,072 wheel assemblies | 4,596 logical triangles for nominal face-center-fan candidate; 2,308 logical vertices before render splits |
| Palm, reduced crown | 9,626 / 14,400 | 14,400 logical triangles; at most 3 material roles |
| Palm, fuller crown | 12,802 / 19,136 | 19,136 logical triangles; at most 3 material roles |

All counts refer to specific proposed construction and are not measured mesh performance. Storefront and sedan nominal budgets now derive from the bounded [surface study](families/A08/commercial/surface-study.md) and [wheelhouse clipping study](families/A02/car/wheelhouse-clipping.md). Sedan 764 body vertices are derived from 357 boundary vertices plus 407 face centers; this is not a decoded mesh count. The isolated feasibility studies subsequently passed pinned Nix specification CI; actual decoded artifact counts and limits are recorded in g2-acceptance.md. One inspection LOD per fixture (LOD0); no claim of city-scale batching or final LOD distance. Use metre-based UV phase on slab and architectural surfaces, cylindrical seam on trunk and wheels, radial blade UVs, and explicit chart ownership for remaining surfaces. Use original neutral material candidates, no external textures, branded media or final palette selection. Report GLB bytes, logical/render vertices, triangles, material slots, primitives, load time, measured frame time and environment separately. No arbitrary FPS threshold inferred from software Chrome. Any city-wide budget is a separate D13 decision.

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

Nominal sedan clipping/cap, palm placement/projection, storefront surface partition and bench/sidewalk proxy feasibility studies are documented. Standalone Nix validation passed in run 46094628367 on x86_64-linux. Owner provisionally accepted era/fidelity and nominal variants; final palette and artistic expression remain open. The five bounded technical reviews have each verified eight nominal sections; acceptance evidence is recorded in g1-acceptance.md; promotion metadata revalidation passed and merged. See the consolidated readiness review. These are reversible proposals for the five types only, not final game policy. Formal family review and the bounded five G2 prototypes are complete; no wider family modeling authorized.

## Bench and sidewalk static proxy evidence

Nominal dependency-free fixture [sidewalk-bench-interface-study.mjs](../../tests/sidewalk-bench-interface-study.mjs), c6207b3, executed in agent JS runtime against the three unchanged parameter files. Initial run failed because structuredClone was unavailable in that runtime; replaced it with array copies and reran successfully. Standalone Nix specification CI subsequently passed; see g1-acceptance.md.

Sidewalk: a single closed sloped prism collision proxy (8 vertices, 12 triangles) covers the full 6 m run, width 1.8 m, crossfall 27 mm and volume 1.08 m³. Bounds [-0.9,-0.1135,0] to [0.9,0.0135,6]. Nine seam samples agree with the proxy top within 1e-9 m; maximum numerical residual 3.47e-18 m. Mismatched slope negative rejected. Three visual bands centered at route metres 1.5, 3, 4.5, each owned once and spanning ±2.5 mm; no collision discontinuity. Visual strip remains 20 logical vertices/36 triangles. Keep UV route phase across modules, same explicit tangent/downhill/normal frames; no independent geometry randomness. A shared route placement transform must carry both proxy and visual strip.

Bench: use ten closed axis-aligned proxy boxes (continuous seat, continuous back, two extended rails, two uprights and four legs). Seat/back proxy fills only respective visual slat gaps, with nominal projected gap-fill area 0.102 m² seat and 0.0765/0.102 m² back baseline/lower-back. Back proxy lower gap remains 0.105/0.050 m. Both variants retain the same 1.20 m clear width between supports, 0.37 m height below rails, four grounded feet and three anchors at x=-0.48,0,+0.48, y=0.45,z=0. Anchors refer to continuous proxy seat (z=0 falls in a decorative slat gap), not a character pose. All 45 proxy-box pairs per variant reject positive-volume overlap; all seat/back slats contained by respective proxy, out-of-seat anchor negative rejected. Use stable semantic negative/positive support IDs in final assembly, not floating-point coordinate strings as production identities. Do not block the entire underside with an enclosing box. No load, accessibility or actual physics claim.

Both studies preserve fixed geometry, named frames and collision regardless of material/wear seeds. Use shared OCP-SEED-V1 geometry/materials/wear domains; reserve geometry stream for approved variants only. Ground pivot and orientation conversion are as specified in existing family contracts; actual Bevy import, traversal, collision and character tests remain G2/G3. These are reversible inspection candidates and no G1 approval.

## Storefront and sedan static runtime candidates

Storefront: two axis-aligned collision boxes, above-grade [-3,0,-8] to [3,4.2,0] and foundation [-3,-0.12,-8] to [3,0,0], with no access and no encroachment beyond the parcel footprint. The roof/parapet void is intentionally included by the conservative nonenterable proxy; this proxy is not a walkable roof or structural model. Threshold remains (0,0,0), normal +Z, sign reference (0,3.375,0), roof reference (0,3.75,-4). These are analytic candidate bounds, not an executed collision test.

Sedan: one stationary conservative exterior box [-0.91,0,-2.47] to [0.91,1.43,2.33]. Includes wheelhouse void, ground clearance and inter-wheel space intentionally; no rolling, steering, entry or underbody traversal in this inspection candidate. Ground axle midpoint stays origin, front axle Z=+1.39, rear -1.39, wheel center Y=0.32 and X=±0.785/±0.795 respectively. Four named wheel frames use +X spin axis and explicit side convention; runtime transforms visual and proxy together. No physics library selection or actual collision behavior demonstrated.

Both candidate boxes follow unchanged dimensional inputs, and independent material/wear streams leave structural geometry and placement unchanged. These proxy choices and inspection ceilings are bounded provisional laboratory choices, not city-wide policy or runtime performance targets.


## Current gate

The earlier feasibility descriptions are historical candidate evidence, not current readiness status. [G2 acceptance](g2-acceptance.md) records all five merged prototypes, AV check qualifications, exact archives and remaining G3 obligations. Use that record and [v1 interface reconciliation](g2-interfaces.md) at runtime; do not overwrite accepted bytes or silently rename archived node IDs.
