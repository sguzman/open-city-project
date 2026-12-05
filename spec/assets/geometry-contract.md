# Shared geometry contract

Status: baseline engineering specification, not yet implemented or tested. Applies to selected asset family manufacturing routes (original, adapted or hybrid); family-specific constraints remain normative at their respective scope.

## Coordinate spaces

Use metres, right-handed coordinates and +Y up. Generated object-local GLB geometry follows glTF 2.0: +Z forward, -X right. Bevy's runtime forward is -Z. The import boundary must convert directional objects exactly once (a 180-degree rotation about +Y maps asset forward to runtime forward); choose loader settings or an explicit adapter after T06 confirms behavior, never both. Cameras/lights have distinct glTF conventions and are excluded from this generic asset rule. World region plan east/south coordinates map to world +X/+Z respectively; elevation is +Y. Geographic origin is explicit and distinct from model pivots.

Grounded discrete objects use a ground-contact pivot at the declared reference position. Continuous route modules may instead declare a route-surface datum at an interface, provided the datum, support envelope and assembly translation are explicit in the family contract; this is not a ground-contact pivot. Moving parts use joint pivots; suspended/flying objects use a documented body reference. Store attachment frames (position, unit quaternion in XYZW, semantic role, compatible interface). Preserve physical scale; avoid negative scale in produced artifacts.

## Manufacturing data flow

```mermaid
flowchart LR
  S[Ready family specification] --> P[Validated parameter instance]
  P --> G[Original construction or rights-cleared adaptation]
  G --> A[Assembly and attachment]
  A --> M[Materials and UVs]
  M --> L[LOD and collision representations]
  L --> E[GLB and metadata export]
  E --> V[Structural validation]
  V --> Q[Inspection and batched QA]
```

Construction algorithms are chosen per family: swept profiles for suitable trunks and poles; parametric surfaces for shells; modular assembly for architecture and street objects; rigged deformation for bodies; instanced or card-based vegetation only when justified by visual and target budgets. These are candidate techniques, not blanket choices. Design notes must specify parameter ranges, failure modes, tolerance, material slots, topology, seam rules and required fixtures before implementing each generator.

## Output and validation contract

For licensed adaptation, preserve input provenance, separate source snapshots from derivatives, document normalization and transformation history, retain required license notices, and record tool/revision and source/output hashes. See [source and asset policy](../provenance.md). Repeatability may be a deterministic script or a versioned manual edit record plus independent invariant checks; do not claim byte-repeatable generation for manual work. Apply the same family topology and interface requirements.

Each artifact, including adapted inputs and hybrid assemblies, must carry stable type/variant IDs, generator version and source revision, input specification revision, parameter set and seed/seed-stream version where applicable, coordinate convention, unit, declared bounds, pivot, attachment frames, material slots, LOD/collision references where relevant, provenance, and validation evidence. Keep an external manifest when metadata is not portable in GLB; no machine-specific paths. Store intermediate and final assets separately. Generate to a staging location; reject failures before promotion. Never overwrite accepted artifacts without versioning.

Structural checks to implement: finite vertices and transforms, index range, valid triangle topology and nondegenerate faces within specified tolerance, appropriate normals and winding, UV/material references, valid bounds, correct attachment transforms, compatible component interfaces, collision envelope, rig weights and joints when applicable, budget measurements, successful GLB validation and import on both runtime targets. Watertightness applies only to closed solid classes; leaves and other intentional open surfaces are exempt with explanation. Exact numerical tolerances and polygon budgets must be family-specific and tested. Use stable ordering and domain-separated seed derivation; test repeated runs under a pinned environment, do not assume binary equality across machines.

## Acceptance fixtures

| Fixture | Intended assertion |
| --- | --- |
| Directional asymmetric arrow | GLB front/left/right and runtime forward conversion exactly once |
| Unit cube at ground origin | Metre scale, ground pivot, bounds and basic topology |
| Two attached modules | Position and orientation of mating frames |
| Invalid input (negative dimension, missing interface) | Rejected before geometry creation |
| Repeated seeded input | Repeatability under identical toolchain |
| Missing material / bad index | Validation rejects malformed output |

These are planned tests, not results. Isolated fixtures are exempt from production family readiness gates; production generators are not. T06 must verify actual importer behavior.

References: [Khronos glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), [Bevy coordinate conversion documentation](https://docs.rs/bevy/latest/bevy/gltf/convert_coordinates/struct.GltfConvertCoordinates.html). The pinned Bevy API and loader settings must be confirmed during implementation.
