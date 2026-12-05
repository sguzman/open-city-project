# Residential nominal generator and acceptance contract

Draft pending G1. Only the two pinned nominal variants; reject arbitrary parameter edits until a separately reviewed variant domain exists. No interiors, doors that open, rig, animation, transparent glazing, texture assets, LOD transition or navigation. These are not production performance guarantees.

## Algorithm and reproducibility

Compare independent panel assembly (cheap but needs exact shared-edge stitching), general CSG (dependency and robustness cost) and existing globally conforming compressed-cell union (more triangles but validated nominal topology). Choose the latter for first static prototype. Dependency order: validate pinned parameters and components -> assemble nonoverlapping solid cells and gable wedge -> cancel internal interfaces -> classify exposed material cells -> triangulate -> validate welded topology -> split render vertices by material, normal and UV -> serialize GLB and manifest -> independently decode and compare. Keep stable sorted cuts, fixed component/face traversal, stable material ID order and first-occurrence vertex indexing per material. No random geometry for nominal inputs; reserve versioned type/variant seed domains for later approved variants. Reject invalid input before output; stage artifacts atomically, refuse existing output unless an explicit replacement mode is reviewed. Use existing Nix toolchain, no new dependency.

## UV, normals and output

Each triangle has outward flat unit normal n. Choose the least aligned Cartesian reference axis (X,Y,Z tie order, tolerance 1e-12), u=normalize(ref cross n), v=n cross u. UV=(dot(position,u),dot(position,v)) in metres, one repeat per metre. Coplanar panels share UVs; hard edges and material seams split render vertices, welded topology remains separate. No tangent attribute or normal map for this candidate. Use 1e-9 rounding for analytical key comparisons; actual f32 export must independently validate positions within 1e-5 m, normals within 1e-5, UV within 1e-5, no collapsed/reversed triangles, positive UV orientation and area conservation within 1e-5 relative. Analytical UV area equals triangle area (1e-8 absolute). Material primitives grouped by role, indexed u16; POSITION/NORMAL/TEXCOORD_0 float32, 32 bytes per vertex, six bytes per triangle for indices. GLB root identity; attachment nodes use named local transforms from attachment study, proxy records in sidecar manifest. Geometry remains +Z forward, adapter applied at runtime only. No textures; use reversible original opaque diagnostic swatches, final D04 palette unresolved.

| Variant | Analytical triangles | Render vertices (study) | Primitives | Geometry bytes estimate | Triangle cap | Render vertex cap | GLB byte cap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A08.residential.01 | 3296 | 2759 | 8 | 108064 | 3500 | 10500 | 524288 |
| A08.residential.03 | 5012 | 3884 | 6 | 154360 | 5300 | 15900 | 786432 |

Provisional engineering caps, not measured production targets. Primitive caps 8/6; geometry estimate excludes JSON and padding; 64 KiB allowance checked against GLB cap. Actual encoded bytes independently checked. No scene frame-rate or memory claim. Global subdivision may be optimized later only with invariant equivalence and measured benefit.

## Prototype acceptance after G1

1. Exact nominal triangle/logical vertex counts and genus/volume as material study, no duplicate/internal faces, two oriented incidents per welded edge and cyclic links. All material areas match, including canopy occlusion. Validate both input and decoded output independently.
2. Every index in range, finite positions/UVs/normals, unit normals, outward winding, no degeneracy, stable material assignments and correct bounds. UV orientation/scale checks; assert actual GLB byte and primitive caps, no external resources or textures.
3. All 7 named local attachments and 14 transformed instances match analytical frames within tolerance; validate actual importer on asymmetric B03/B04/B10/B11, not just quaternion algebra. Seven conservative proxy boxes per variant, no physics/traversal claim until runtime check; roof envelope can overblock. Closed doors, no interior or rooftop interaction.
4. Two isolated clean generations byte-for-byte identical under pinned Nix environment, compare checksums and manifests, reject invalid inputs and preexisting output. Test actual native/browser imports separately; inspect front/rear/side/top, roof and porch closeups and court orientation under existing diagnostic lighting. Batch owner visual QA; no final palette or D13 performance approval implied.
5. Keep reference-only morphology distinct from original synthetic dimensions. Compare roof/porch/entry and court silhouettes to documented observations; no claim of real building code or representative measured distribution.

The exact analytical study ran in agent JS for both nominal fixtures, including UV area/handedness and three budget negatives. Estimated bytes and render counts are not GLB measurements. Standalone Nix CI pending. Formal nine-section review and reference sufficiency remain before G1.
