# Sedan wheelhouse clipping — bounded algorithm proposal

Scope: fixed static rectangular cutouts in the existing seven-ring sedan study. Preserve all typed dimensions, four clearance boxes and wheel counts. No curves, dynamics, final exterior styling, or production mesh. Compare direct surface boolean subtraction (requires robust nonconvex cap loops) against a bounded convex-cell partition (preferred for this small fixed study because every cap is convex and ownership explicit).

## Define the input solid

The six-point clockwise XY ring at each Z station is strictly convex at nominal stations. Define each interval as a triangulated loft rather than an unspecified curved or bilinear surface. Fan-triangulate ring indices (0,1,2), (0,2,3), (0,3,4), (0,4,5). For each pair of consecutive rings, use sorted local triangle indices i<j<k and matching upper indices I,J,K. Partition the triangular prism into three tetrahedra [i,j,k,K], [i,j,J,K], [i,I,J,K]. This fixes the shared side diagonal from lower smaller index to upper larger index for every shared edge. Orient tetrahedra by signed volume. Reject a zero-volume tetrahedron, inverted correspondence, nonmatching shared faces or positive-volume overlap. The nominal input contains 6*4*3=72 tetrahedra, 42 original ring vertices, and 80 exposed boundary triangles before cutting. Nonparallel section edges mean this defines a specific piecewise-planar interpretation of the loft; do not silently mix it with bilinear interpolation.

## Partition by cut planes

Use the unique cutout boundary planes that intersect the body envelope: four X coordinates (-0.6725,-0.6625,0.6625,0.6725), Y=0.655, four Z coordinates (-1.725,-1.055,1.055,1.725). Outboard and below-ground box planes are outside the body and need not split it. Sort exact derived planes by axis and coordinate; deduplicate with analytical 1e-9 m epsilon. Thus at most 5*2*5=50 grid regions intersect any input tetrahedron, at most 3600 candidate convex fragments. This is an algorithmic upper bound, not a render budget.

Clip each tetrahedron by the common grid in the same plane order. For edge intersection use signed distances and linear interpolation, snap to the relevant plane, preserve canonical vertex/edge provenance, and deduplicate matching intersection points at 1e-9 m. A fragment lying entirely inside one cutout (interior classification at a strictly interior representative point) is discarded. Empty or zero-volume boundary-only cells contribute no solid. The retained fragments are a partition, not independent overlapping render solids. Refuse ambiguous classification, unexpected coincident points or inconsistent subdivisions; no silent geometry repair.

## Cap and boundary extraction

Each retained convex fragment has at most ten supporting planes (four tetrahedron plus six grid-region boundaries). Construct each face by ordering its boundary vertices in its own plane, including shared collinear edge subdivision points. Canonicalize by stable ordered vertex IDs, ensure opposite orientation on matching internal faces. Remove internal retained/retained faces; retained/discarded faces are the inward wheelhouse caps, with outward normal from retained solid into void. Exposed original-body fragments retain body role; cut caps get explicit wheelhouse role. No duplicate panel or interior faces. Use deterministic triangulation of each convex face with a face-center vertex and a fan over all consecutive boundary edges; this retains collinear edge split points without zero-area triangles. Face center must be strictly inside nondegenerate polygon. Shared boundary segmentation must conform even across original tetrahedra; reject T-junctions or an unpaired internal face. Do not rely on approximate centroid coincidence as the sole proof of matching face geometry.

A coarse combinatorial guard per convex fragment is 16 extreme vertices and 10 faces; collinear subdivision points require an additional conforming-edge check and may increase counts. Do not use that guard as a final mesh triangle budget. Establish the nominal actual retained boundary count with isolated analytical partition fixture before G1; record actual subdivision and topology rather than invent a cap count. Production generator may simplify coplanar faces only if equivalent geometry and ownership are demonstrated.

## Required feasibility evidence

1. Validate 72 input tetrahedra, positive volume, consistent face pairing and expected original boundary, with numerical volume agreement and no positive-volume overlap.
2. Test fixed cut-plane partition and retained/removed volume balance, exact cutout clearance containment, face incidence, caps and closed exposed boundary; reject a deliberately missing cap and mismatched subdivision.
3. Document nominal boundary triangles, material ownership and clipped cross-sections; compare side silhouette to the rectangular candidate. No claim of curved fender or moving clearance.
4. After G1 only, generate real body and wheel GLB, validate imported bounds, positive area, normal orientation, body/tire separation and actual material/UV splits on both targets.

This is a finite specification proposal. No production geometry or G1 approval.

## Nominal feasibility result — 2026-11-28 UTC

The isolated [fixture](../../../../../tests/sedan-partition-feasibility.mjs) (commit c9051bf) was executed as a JavaScript function in the agent tool runtime against the exact committed parameters. No npm packages, renderer or GLB generation. Standalone reproduction from repository root: `node tests/sedan-partition-feasibility.mjs`. Standalone Node invocation and CI integration have not yet been executed; Node is a temporary feasibility harness, not a production runtime selection.

| Metric | Observed |
| --- | ---: |
| Input tetrahedra / boundary triangles | 72 / 80 |
| Pairwise tetrahedron separating-axis checks | 2556 |
| Grid planes / total positive-volume fragments | 9 / 594 |
| Retained / discarded fragments | 528 / 66 |
| Input solid volume | 7.979901081716196 m³ |
| Retained solid volume | 7.8279158376615845 m³ |
| Discarded solid volume | 0.15198524405461605 m³ |
| Retained boundary polygons (body / wheelhouse) | 407 (296 / 111) |
| Face-center fan triangles (body / wheelhouse) | 1524 (1112 / 412) |

All nominal assertions passed: positive tetrahedra and fragments, pairwise SAT separation within 1e-9 m, opposing matched face cycles, input boundary volume agreement, per-tetra conservation, retained/removed balance, discarded-cell containment and retained-cell box separation, boundary volume agreement, opposite two-use boundary edges, nondegenerate face fans, and rejection of a deleted cap and mismatched polygon subdivision. Coordinate quantization at 1e-9 m is a provisional matching method, not exact predicates or canonical edge provenance; volume epsilon 1e-9 m³ and small positive volume threshold 1e-12 m³. Independent singleton-face attribution to original exterior triangles, explicit vertex-link topology, variant robustness and cross-section/silhouette drawings remain to be checked. No production GLB or G1 approval. Nominal total including 3072 proposed wheel triangles is 4596 before any material/UV/normal splits; not an approved ceiling.

## Independent boundary checks

Expanded fixture c487913 executed against the committed nominal parameters in the agent JavaScript runtime. All 330 singleton faces (including 34 discarded exterior fragments) lie within exactly one original exterior triangle using normalized plane-distance and edge-half-space tests. This separates external surface attribution from shared-face incidence. The retained polygonal boundary contains V=357, E=762, F=407, Euler characteristic 2, one connected component and zero invalid vertex links. Each vertex link must be a single connected cycle. Two closed tetrahedral shells sharing only one vertex pass the edge test but fail the vertex-link test as intended; an unrelated face also fails exterior attribution. Four negative fixtures now pass; previous counts and volumes unchanged. These are nominal tolerance-based analytical checks, not proof for all possible variants or a production mesh.

The existing Nix specification check now includes the pinned nixpkgs Node runtime (no npm packages or installation steps), executes the fixture, and asserts nominal report counts. Test changes trigger specification CI. Changes 5b5f655, 2ec0421 and 2e2ccf5; CI and standalone Node execution remain unverified at this checkpoint. Cross-section and silhouette drawings, variant robustness and exact provenance remain open.

## Geometry-derived inspection drawings

[Clipped sections and side projection](schematics/clipped-sections.svg) are generated by the same feasibility fixture (7538b23; SVG 9e0d9ef). Four views: whole-solid ZY projection, longitudinal ZY section at X=+0.700 m, and XY sections at the rear and front axle stations. The full side projection is the union of projected retained convex cells, not a visible-surface render; inboard body hides the void in silhouette. The longitudinal section is explicitly not the exterior silhouette. Removed cross-sectional material is colored separately from retained material; dashed rectangles are the nominal clearance boxes (0.670 m longitudinal extent, upper Y=0.655 m, inner absolute X 0.6625 m front / 0.6725 m rear).

| Section | Retained area (m²) | Removed area (m²) |
| --- | ---: | ---: |
| X=+0.700 m | 3.655174 | 0.682165 |
| Rear axle Z=-1.390 m | 1.539967 | 0.116224 |
| Front axle Z=+1.390 m | 1.485597 | 0.137484 |

Convex cell intersections with each plane are projected to 2D, hull-ordered, and duplicate polygons removed by quantized vertex key. The section void polygons have positive area and every vertex lies inside a clearance box; these are area sums of nominal partition sections, not physical measurements. No claim of visible exterior arch shape, curved fenders or real-vehicle fidelity. The section X=0.700 m is an inspection choice, not a new production parameter. The SVG was generated from the committed parameters in the agent JS runtime; standalone Nix CI byte-comparison is wired but not yet confirmed. Reproduce: `nix develop -c node tests/sedan-partition-feasibility.mjs spec/assets/families/A02/car/parameters.json --svg`. Visual inspection, variant robustness and exact edge provenance remain open.

## Canonical vertex identity audit

Fixture d94660c adds independent nominal provenance classification: the minimal original tetrahedral simplex containing a vertex (nonzero barycentric weights, original ring/station indices) together with all active grid-plane IDs. The active-plane constraints must have full rank on that simplex's affine span; two distinct support/plane keys must never merge in the same coordinate bin, nor may one key occupy multiple bins. Check all unique cell-local vertices, reconstruct the point from barycentric weights and independently confirm exterior boundary identity. This establishes a nominal tolerance-based identity correspondence; it does not implement exact arithmetic or replace the clipping fixture's coordinate-keyed face pairing.

| Metric | Result |
| --- | ---: |
| Cell-local vertex observations | 4040 |
| Canonical identities | 592 |
| Exterior boundary identities | 357 |
| Maximum repeated-coordinate scatter | 6.24e-16 m |
| Maximum barycentric reconstruction error | 1.65e-15 m |
| Minimum positive barycentric weight | 0.001883345 |
| Unrelated vertex negative | rejected |

Executed in agent JS runtime against the unchanged nominal parameter object. Previous topology and triangle counts unchanged. For G2 use the support/plane key as logical vertex identity, validate its rank and residuals, and reject ambiguous classification, unmatched subdivisions or numerical disagreement. Canonical face cycles must use these identities; coordinate binning alone is not an acceptable production substitute. Exact-predicate generalization and parameter variation are not established: the first laboratory candidate is restricted to the named nominal input, and new variants require separate correlated-domain evidence and review. Standalone CI remains unverified.
