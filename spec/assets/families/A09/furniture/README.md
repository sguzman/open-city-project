# A09.furniture — Public bench

Status: specification draft 02. Candidate A09.furniture.02 for M01 and R01. Start with one generic timber-slat, metal-frame bench with backrest; backless variant is a later optional extension. No commitment to other street furniture types. [References](../../../../../campaigns/C04-assets/research/A09/furniture/references.md) · [Readiness manifest](manifest.json).

![Original dimensional assembly schematic](schematics/bench.svg)

## Ontology

Street furniture → seating → bench → seat assembly + support assembly + back assembly (optional) + armrests (optional) + attachment/ground interface. Seat assembly comprises longitudinal slats and underside rails; back assembly comprises slats and uprights. Support frames may be end frames or individual posts; do not mix topology without a compatibility contract. Visual state axes include finish, wetness, wear and maintenance. Seating interaction and collision are distinct from mesh topology.

## Proposed synthetic dimensions

| Parameter | Value | Basis |
| --- | ---: | --- |
| Width along X | 1.70 m | Original design choice |
| Seat surface height | 0.45 m | R1/R3 ergonomic range |
| Seat depth | 0.54 m | Within R1 reference interval |
| Back upper edge | 0.92 m | 0.47 m above seat, R1 reference |
| Overall depth | 0.64 m | Provisional original envelope |
| Seat slats | 6 | Chosen topology |
| Seat slat width | 0.08 m | Proposed |
| Gap between slats | 0.012 m | Derived: 6 × 0.08 + 5 × 0.012 = 0.54 |
| Slat thickness | 0.035 m | Proposed visual dimension |
| Support frame X centers | ±0.63 m | Proposed original layout |

All values are study inputs, not structural engineering specifications or approved production ranges. Game geometry is not physical construction guidance. Front +Z, Y up, origin at ground-plane center per shared geometry contract. Seat interval z=-0.27 to +0.27, rear upright extent z=-0.37 (vertical back for the selected fixture); overall depth from -0.37 to +0.27. Seat top y=0.45, underside y=0.415. Back top y=0.92. Selected lower-back vertical geometry and frame clearances are defined in frame-study.md and variants/lower-back.json.

## Generator plan

1. Validate correlated dimensions and topology; derive seat slat positions from depth, count and gap. No independent random width/depth inconsistency.
2. Assemble end frames and underside rails using named attachment frames; use closed rectangular profiles without bevel for the first inspection candidate.
3. Place repeated slats along X, attach optional back support and back slats; align surface grain along length, assign timber and metal material slots.
4. Generate collision primitives, seat interaction anchors and simplified LOD; keep seating and approach envelopes distinct.
5. Export GLB plus metadata; test correct pivot, scale, attachment alignment, dimensions, no floating parts, no visible unintended intersections, valid material slots, repeatability, and native/browser import.

Propose two or three seat anchor positions, but human rig/animation and wheelchair approach are unresolved. Keep accessible adjacent approach space in region placement; do not claim ADA compliance from geometry alone. Materials, bevel dimensions, wear, LOD budgets and visual acceptance need art direction and measured target performance. No generator implementation before readiness gate.

## Parameter refinement

[Study parameters](parameters.json) and [schema](../../../../schemas/bench-study.schema.json) formalize the initial envelope. Six seat slat centers are derived from seat depth, count, slat width and gap, not independently sampled. Supports at ±0.63 m with proposed 0.06 m width must remain within the seat envelope and distinct. Three proposed seat anchors at x=-0.48, 0, +0.48 m, y=0.45 m, z=0 are inspection references, not rigged seating poses. Analytical checks reject incompatible partitions, misplaced supports and out-of-envelope anchors. Study bounds are original engineering choices and not structural or accessibility certification. Backrest geometry, final attachment frames, appearance, LOD and runtime acceptance remain open.

The analytical validator is `tools/validate-bench-study.jq`; the manifest cites this specification and schema, preserving the existing evidence path allowlist.

## Construction contract

See [construction and interface design](generator-contract.md) for component hierarchy, seat contact frames, material roles, runtime anchors and acceptance fixtures. Frame/backrest parameter completion remains a prerequisite to generation.

[Parameter-driven front, side and seat plan](schematics/dimensioned.svg) · [Lower-back comparison](schematics/lower-back.svg). Regenerate using `jq -r -f tools/render-study-schematic.jq` and the respective parameter file; CI compares output exactly. Drawings are provisional orthographic studies, not manufacturing certification.

## Selected M01 candidate

Owner provisionally selected [lower-back](variants/lower-back.json), zero bevel, no hardware, retaining the baseline. The vertical back is authoritative for this fixture; a leaned-back alternative is not authorized here. Use the technical review and shared static-lab contract for final nominal construction inputs, not the historical proposal above. Final color and aesthetic remain open.
