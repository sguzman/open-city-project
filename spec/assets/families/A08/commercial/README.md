# A08.commercial — Storefront module

Status: specification draft 02; A08.commercial.01 candidate for M01. Exterior single-story neutral commercial shell and reusable frontage. Cafe, restaurant and market programs may later share interfaces but are distinct leaves. No real premises, brands or production interior commitment. [Reference matrix](../../../../../campaigns/C04-assets/research/A08/commercial/references.md) · [Study parameters](parameters.json) · [Manifest](manifest.json).

![Original elevation and plan](schematics/storefront.svg)

## Ontology and assembly

Commercial structure contains shell (foundation, wall runs, roof, parapet), frontage (end piers, display bays, entrance bay, glazing, mullions, base panels, optional transom, signage band), and interfaces (parcel anchor, sidewalk threshold, roof plane, adjacent facade edges, optional awning and rear service opening). Storefront is an architectural module, not a business instance. Sign identity, opening hours and interior program belong to the place instance. Recessed versus flush entry, number of bays, corner conditions, transom, awning and surface finish are candidate variant axes. Do not generate combinations that overlap the door or project into neighboring parcels.

## Synthetic study envelope

| Dimension | Value |
| --- | ---: |
| Frontage width | 6.00 m |
| Shell depth | 8.00 m |
| Overall height including parapet | 4.20 m |
| Wall thickness | 0.25 m |
| End piers | 0.35 m each |
| Display bays | 2 × 2.00 m |
| Entrance bay | 1.30 m |
| Target clear doorway | 0.90 m |
| Door height | 2.20 m |
| Base panel top | 0.45 m |
| Glazing top | 2.90 m |
| Sign band | 3.10–3.65 m |

Width partition: 0.35 + 2.00 + 1.30 + 2.00 + 0.35 = 6.00. These are reversible original engineering choices, not code or final ranges. Clear doorway is a target, not the rough opening or door leaf width; actual hardware/clearance geometry needs definition. Use +Y up, +Z street-facing and -X object right, origin at ground center of frontage; shell extends toward negative Z. Floor at sidewalk threshold; map cross slope/approach not yet resolved. No claim of real accessibility compliance.

## Manufacturing candidates

Use partitioned facade rectangles and explicit aperture boundaries instead of coincident solid walls behind windows. Assemble shell by wall-run profiles with shared corners, roof plane and parapet; resolve seams and corner overlap. Compose window units with frame, separate glazing and optional base/transom; parameterize entrance bay independently within width constraint. Define named frames for threshold, sign panel, roof edge, sidewalk and optional awning. Avoid z-fighting, reversed normals and light leaks at adjacent wall joints. Material slots: wall, trim, glazing, door, roof, base panel, sign backing. Neutral placeholder sign without text/brand. Exterior-only inspection can use an explicitly opaque interior backing rather than pretending an accessible interior exists. Final art style, era, glazing strategy, interior policy, LOD and numerical tolerances remain open.

## Acceptance draft

Validate dimensional partition, nonnegative apertures, no panel intersections, aligned edge joints, orientation, ground pivot and shell bounds; compare elevation and plan to shared parameters. Test repeated facade adjacency and consistent material references; verify native/browser import. Actual GLB, collision and visual tests remain pending. No production modeling before G1.

## Parameter refinement

[Study schema](../../../../schemas/storefront-study.schema.json) and `tools/validate-storefront-study.jq` define a provisional two-display-bay investigation domain, including width partition, entrance clearance target, non-overlapping vertical bands and shell wall thickness. Compute bay extents from the left boundary; never independently place openings. A centered threshold is an inspection reference, not a final door frame. Negative fixtures reject mismatched width, oversized clear opening and sign/parapet overlap. These bounds are synthetic; actual mesh, collision, art direction and regional calibration remain pending.

## Construction contract

See [construction and interface design](generator-contract.md) for derived bay boundaries, aperture ownership, shell construction, material roles and runtime interface tests. Unresolved component dimensions are explicit prerequisites.

[Parameter-derived elevation, end-pier longitudinal section and wall footprint plan](schematics/dimensioned.svg). Dimensions in mm, footprint plan is not an aperture cut plan; regenerate using `jq -r -f tools/render-study-schematic.jq spec/assets/families/A08/commercial/parameters.json`. CI compares exact bytes. No production geometry.
