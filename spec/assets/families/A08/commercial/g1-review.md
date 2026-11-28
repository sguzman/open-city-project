# M01 storefront technical gate review

2026-11-28 UTC. Review applies only to the selected fictional static exterior A08.commercial.01. Owner provisionally accepted E1/V1, closed opaque inserts, unbranded sign, conservative proxies and LOD0; final color and city-wide access remain open. See [creative decisions](../../../../creative-decisions.md).

| Section | Bounded review finding |
| --- | --- |
| Scope | One 6 x 8 x 4.2 m exterior with foundation below grade; no accessible interior, brand, projecting sign, awning or real premises |
| References | Four documented factual sources; sufficient morphology reference for the named original nominal study, not regional calibration or code compliance |
| Ontology | 32 separately closed component candidates, shell/frontage/insert roles, separate material sign band and place identity |
| Schematics | Source inspected; elevation sign band previously 5.3 m wide, corrected to 6 m consistent with 3.30 m² assigned area; end-pier section and footprint plan agree with nominal bounds. New drawing regeneration pending |
| Parameters | Fixed parameters.json and correlated width/aperture/depth constraints; arbitrary combinations not authorized |
| Appearance | Seven material roles; closed opaque inserts, unbranded sign, provisional V1 with independent color parameters |
| Runtime | Two conservative collision boxes, five named attachment references and local frontage frame; placement study below; LOD0 |
| Generator | 32 boxes, six conforming perimeter cuts, 280 logical vertices/432 triangles; positive-area adjacency and single aperture-plane closure, no duplicated sign solid |
| Acceptance | Prior verified baseline CI and newer agent JS nominal studies; standalone updated Nix CI not confirmed |

The first eight sections are reviewed as nominal specification evidence; acceptance remains draft until standalone CI is verified. Actual winding, export, UV, collision/import and visual QA follow G1. No stage promotion. Broader regional sampling and final art direction are separate.

## Placement evidence

Fixture [storefront-placement-study.mjs](../../../../../tests/storefront-placement-study.mjs) f86a6f4 evaluated exact nominal parameters in the agent JS runtime. Three explicit orthonormal right-handed frontage frames (identity, quarter-turn and 0.37-radian arbitrary orientation), translation [13,0.5,-7], five named references, two proxy boxes; 48 transformed corner round-trip checks and three aligned adjacent frontage edge checks passed. Reflected frontage frame rejected. This is local frame arithmetic, not actual Bevy import, arbitrary neighboring parcel collision, terrain alignment or a world layout approval. No double application of facing conversion. New CI integration and drawing byte regeneration unverified.

The sign width discrepancy was corrected in both schematic source generator (9eb2d6e) and committed SVG (bf2a38a); direct source comparison confirms the changed extent. No visual rendering or standalone jq regeneration claimed. Updated generator/section documents distinguish approved static closed inserts and full-width flush sign assignment from historical alternatives (8eef86e, 9d1ae39).
