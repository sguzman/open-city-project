# Storefront surface partition and adjacency study

Status: provisional analytical contract for the unchanged 32-box exterior candidate; no production mesh or G1 approval.

## Surface ownership

Retain each component as a separate closed logical solid. Hidden mating faces are intentional and must not be mistaken for an exposed duplicate surface; do not weld the shell or introduce an overlapping facade/sign panel. At positive-area contacts, the two opposing mating faces have the respective component owners. A contact graph edge requires exactly one shared coordinate plane and strictly positive overlap along both other axes. Edge/point touch alone is not an assembly connection. Reject positive-volume overlap and disconnected components.

The seven provisional material roles are opaque_wall, roof, trim, glazing, door, base_panel and sign_backing. Roof owns its slab; jambs/sills/heads use trim, display glass and closed door insert use distinct roles, all other solids default to opaque_wall. Assign sign_backing only to front-facing (+Z, Z=0) opaque wall and roof slab portions inside the specified sign band. Base_panel applies only to the exposed front of the two display bulkheads. No separate sign or base overlay. Glazing remains a closed opaque neutral inspection insert, not an approved real transparency treatment. No textures or branding.

At each interior sign-band boundary crossing a component, introduce an entire horizontal perimeter ring (four vertices), subdividing all four vertical faces conformingly while preserving top and bottom faces. Only the relevant front rectangles change material; other faces keep their base roles. Do not create internal cap faces. For k interior cuts a box has 8+4k logical vertices and 12+8k triangles. This is a logical budget, not GPU vertex count; UV charts, flat normals and material boundaries may split vertices. UV coordinates follow the shared metre-scale facade phase with +Z outward, and continuous sign-band coordinates across the roof edge. G2 verifies actual edge incidence, winding, UV/material splits and absence of exposed duplicate triangles.

## Nominal executed evidence

The dependency-free fixture [storefront-surface-study.mjs](../../../../../tests/storefront-surface-study.mjs) (b413e1f) consumes the existing jq-derived box report. In the agent JS runtime, equivalent box equations were evaluated against the unchanged committed parameters; standalone jq/Node/Nix reproduction remains unverified. The fixture checks all 496 component pairs, rejects overlap, finds connected positive-area adjacency, and tests every elementary XY rectangle at Z=-0.041 m (inside the closed glazing and door inserts) for exactly one owner. This is a single-section closure test, not a global watertight shell proof.

| Metric | Observed |
| --- | ---: |
| Components | 32 |
| Positive-area face adjacencies | 86 |
| Total mating area, counted once per pair | 25.4398 m² |
| Connected components | 1 |
| Section cells checked | 130 |
| Section coverage | 25.92 m² |
| Interior perimeter cuts | 6 |
| Logical vertices / triangles after splits | 280 / 432 |
| Sign band area | 3.30 m² |
| Base panel area | 1.80 m² |

Five opaque facade boxes (two piers and three headers) split at Y=3.10 m; the roof slab splits at Y=3.65 m. The section spans the full width from foundation bottom to parapet top, including closed insert fields. Removing a 10 mm strip from the left display glass triggers the section-gap rejection; connectedness alone would not detect this opening.

| Material | Logical triangles |
| --- | ---: |
| opaque_wall | 230 |
| roof | 18 |
| trim | 132 |
| glazing | 24 |
| door | 12 |
| base_panel | 4 |
| sign_backing | 12 |
| Total | 432 |

Scope limitations: the fixture counts faces and cuts analytically, not actual exported topology. Other slice depths can intentionally contain recesses. Hidden faces, actual UV seams and render splits, collision import, visual appearance and G1 approval remain pending. The seven roles and perimeter splitting are reversible technical proposals. Do not infer code compliance or real accessibility.
