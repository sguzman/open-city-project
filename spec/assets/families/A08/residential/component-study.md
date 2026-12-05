# Residential component study — nominal closed exterior

Status: analytical draft; no actual mesh or physical collision. The envelope study passed exact Nix CI [47451935800](https://github.com/sguzman/open-city-project/actions/runs/47451935800), job 145455653953. This extension uses the same pinned parameters. [Component input](components.json) and [derived report](component-report.json).

## Geometry and material ownership

Use closed solid base/body, not hollow habitable shell. Partition the four vertical body faces into a deterministic rectilinear grid at aperture and frame cuts. Each cell receives exactly one material role: wall, frame, opaque glazing or closed door. No overlays, transparency or false openings; no duplicated full wall behind insert. Doors only on ground-level front; aperture dimensions include the frame. All other bay/level positions use windows. Rear and both ends receive independently spaced windows. Floor bands computed from the nominal eave/base/stories. Frame 60 mm. Cells are analytical regions, not extruded plates. Shared edge coordinates and outward face normals must be preserved by the future mesh builder. Body base is a separate material region below the facade. Side faces meet at shared edges; do not add coplanar corner thickness.

Bungalow: solid gable wedge, ridge parallel local Z at 3.7 m, bottom plane at 2.8 m, overhang from nominal roof bounds. Remove internal coincident body/roof contact faces; render only exposed overhang underside and exterior wedge faces. Roof envelope in report is a conservative box, not the actual sloped roof. Porch platform 0.2 m; canopy 2.45–2.65 m; two 0.18 m square posts from platform to canopy. Porch meets body front at Z=4; canopy remains below eave. Closed entry aligns with platform. Apartment: 0.18 m roof slab and 0.18 m parapet walls, front/rear own corner regions, side walls terminate at inner edges. Top parapet height 7.2 m. Internal mating faces excluded from rendering. Roof is not a walkable gameplay area.

## Runtime and reproducibility

Local origin envelope center at ground; +Z front, +Y up, metres. Entry, ridge/datum and porch post frames use positions and outward unit normals; exact XYZW rotations, named mesh nodes, import adapter and world transforms still require verification. Conservative AABBs in report separate base/body, roof, porch platform/posts/canopy and parapet. They are proposed static proxies, not tested collision; roof box may overblock space at elevation. No interior access, climbing, traversal or physics claim. Material roles independent of palette. Deterministic cut sorting, stable face/level/bay IDs; only nominal fixtures, no arbitrary parameter draws. Invalid inputs reject before any artifact. G2 builder must emit exposed boundary triangles, metre-scale planar UVs, stable materials and GLB metadata, validate normals/winding, seams and absence of duplicate faces; implementation and numeric tolerances/budgets still open.

## Analytical results

| Type | Apertures (doors/windows) | Partition cells | Component envelopes | Pair checks | Attachment records |
| --- | ---: | ---: | ---: | ---: | ---: |
| A08.residential.01 | 10 (1/9) | 259 | 7 | 21 | 4 |
| A08.residential.03 | 32 (2/30) | 771 | 7 | 21 | 3 |

The exact analyzer body executed in the agent JS environment, all 10 negative cases rejected. Checks face area and role-area conservation, aperture bounds, component-envelope containment/nonoverlap, porch support and entry contact, roof parameters, stable unique frames. Standalone Nix execution and byte-for-byte report regeneration pending. No actual triangles, normals, UV, GLB or imports tested. Remaining G1: review source sufficiency, roof/body exposed surface topology and attachment rotations, bounded generator output budgets and acceptance review. No production generation until gate.
