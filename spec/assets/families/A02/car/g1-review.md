# M01 sedan technical gate review

2026-11-28 UTC. Scope is the single named static A02.car.01 candidate; owner provisionally accepted the E1/V1 and rectangular wheelhouse direction. See [creative decisions](../../../../creative-decisions.md). No vehicle dynamics, proprietary vehicle styling or final palette approved.

| Section | Nominal specification finding |
| --- | --- |
| Scope | One fictional stationary generic sedan, closed exterior and four wheel assemblies; no separately modeled cabin, doors, mirrors or lamps |
| References | Three manufacturer paired measurements and nominal tire arithmetic support bounded plausible dimensions, not proprietary surfaces, loaded radius, local population or moving clearance |
| Ontology | Body shell, wheelhouse caps, tire/rim assemblies, four named wheel frames and distinct collision proxy; future panel/interior roles not required now |
| Schematics | Existing dimensioned views and geometry-derived clipped sections; side projection explicitly not an external visible-surface render; section areas and cutout boxes checked, latest SVG regeneration and visual inspection unverified |
| Parameters | Fixed parameters.json, seven station rings and typed wheel/cutout fields; no arbitrary variant sampling |
| Appearance | Simplified static body and blocky cutouts accepted for initial laboratory; four material roles, color independent of geometry |
| Runtime | Axle midpoint ground pivot, four named wheel centers, spin axis +X, conservative envelope box, LOD0; no dynamics |
| Generator | 72-tetrahedron partition, nine cut planes, retained/discarded face ownership, canonical support/plane identity, conforming face-center fan; 4596 nominal logical triangles including wheels |
| Acceptance | Prior baseline CI and agent JS analytical topology, clearance, volume, attribution and provenance checks; updated standalone CI not confirmed |

Eight sections reviewed for the named nominal specification only, not actual production geometry. Acceptance remains draft pending standalone CI. Geometry realization, canonical-key implementation in exporter, UV/render splits, actual wheel/body separation, imports and visual QA remain G2/G3. Generalized exact predicates and variant robustness remain outside the selected fixed-input candidate; no extrapolation.

The [clipping study](wheelhouse-clipping.md) and [fixture](../../../../../tests/sedan-partition-feasibility.mjs) record 4040 cell-local vertex observations, 592 canonical support/plane identities and 357 exterior identities, no conflicts, repeated coordinate scatter 6.24e-16 m, reconstruction residual 1.65e-15 m; unrelated-point negative passed. Classification uses double precision and 1e-9 tolerance, not exact arithmetic. A production implementation must use canonical identity for shared face cycles and reject numerical ambiguity rather than silently welding by rounded coordinates. Fixture d94660c, Nix integration b3dc363, documentation feedb634. Existing agent JS tests pass; no confirmed standalone Nix result. No G1 promotion.
