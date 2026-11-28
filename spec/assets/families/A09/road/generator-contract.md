# A09.road.04 — Construction and assembly contract (draft)

Scope: straight, constant-width, constant-cross-slope sidewalk slab. Curved routes, intersections, grade transitions, curb ramps, driveway cuts and utility holes are excluded. This is a manufacturing design, not a generated asset or production approval. Study parameters remain the sole numeric inputs.

## Geometry and topology

Let w = width, l = length, t = thickness, s = cross_slope. In the local route-surface datum frame use x = ±w/2, z = 0 or l, top y = -s*x, bottom y = -s*x-t. Eight corner positions define a closed prism. Use consistent outward winding; top normal is normalized (s,1,0), bottom is its negation, end normals are ±Z and side normals ±X. Each of six quadrilateral faces uses two nondegenerate triangles; canonical corner order, face order and diagonal choice must be stable. Split render vertices by face normal and UV/material seam; validate topology against logical welded vertices rather than treating intentional hard-normal duplication as an open solid.

A single closed manufacturing solid is 8 logical vertices, 12 triangles, volume w*l*t. A flat-normal indexed render mesh may use 24 vertices. These are proposed exact fixture counts, not final LOD budgets. Test finite geometry, positive volume, triangle orientation, analytic bounds and deterministic repeated export.

## Assembly and interfaces

Near/far interfaces are the top and underside cross-section profiles at z=0 and z=l. Each has explicit route tangent +Z, downhill axis +X and top normal. Assembler translates each successive module by i*l, preserving slope orientation; compare transformed end profiles before joining. Do not independently seed dimensions on a matched interface. Choose one of two explicit artifact modes:

- Standalone inspection solid retains both end caps.
- Assembled route strip uses a continuous welded top/underside and removes interior coincident end caps, retaining only exposed end boundaries. Do not certify individual uncapped render tiles as closed solids. Collision uses one continuous route surface or a welded strip; the visible joint is never a collision gap.

For N identical modules, route length N*l, expected internal joins N-1. In the nominal fixture these are 6 m and 3 joins. Verify exact profile agreement in analytical double arithmetic; candidate runtime positional seam tolerance 0.1 mm in local small-coordinate fixture, to be measured rather than assumed acceptable for world-scale coordinates.

## Appearance and material boundaries

Use one neutral concrete top material for the initial study, with side/underside assigned explicit slots even if they share the same temporary material. Keep top UVs in metre-scaled route coordinates (x,z); apply assembly offset to preserve texture phase. No external texture required for technical fixture. Joint band belongs to a single shared boundary; width/depth parameters are visual intent, initially represented by material rather than a physical gap. Width/depth zero disables band. Weathering, repairs, stains and aggregate use independent deterministic seeds; no final wear distribution or palette selected.

## Runtime and acceptance

Retain datum and support envelope in metadata. Region route tangent is world +Z only in the nominal fixture; placement uses explicit frame transforms. For directional glTF import, apply the verified conversion exactly once and derive placement in runtime coordinates; do not apply an additional flip to downhill axis. Verify actual transformed endpoints and normal on each target. Test collision continuity with a representative traversal fixture; final physics library and tolerance pending. Check failure cases (inconsistent slope, mismatched width or thickness, visual joint gap treated as collision gap, reversed normals, duplicate caps, invalid coordinates). Inspect assembled strip from overhead and pedestrian height in batched QA.

No G1 promotion: local reference sampling, final appearance, era, collision and performance assumptions remain open. No production generator or asset has been created by this document.

## Technical review

[Bounded fixture design and proposed tolerances](technical-review.md) fixes the visual joint ownership and strip topology for review; actual artifact checks remain pending.
