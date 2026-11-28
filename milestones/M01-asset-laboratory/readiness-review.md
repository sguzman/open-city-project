# M01 representative readiness review

Snapshot: 2026-11-28 UTC, source revision a6fc6a2106c7f1832e0f31c67b04970e85b0be13. This is a technical gap analysis, not a G1 approval. All five representative manifests are spec-draft; all nine sections in each are still draft. No production geometry, G2 or G3 pass. The last validated revision is not necessarily the latest draft. 

| Representative | Analytical evidence | Remaining shape/interface questions |
| --- | --- | --- |
| A09.road.04 sidewalk | Parameters, seam profile, route datum, manufacturing contract; spec CI 46086273526 | Joint rendering, final regional dimensions, tolerances, collision seam, assembly budget |
| A09.furniture.02 bench | Seat/back/rail/foot dimensions and rear support contact; 46087045826 passed | Contact/bevel tolerances, actual reference comparison, finish, interaction/LOD budgets |
| A08.commercial.01 storefront | Bay partition, roof/floor/frame sections; 46087125676 passed | Shell ownership at roof corners, closed insert hardware/silhouette, glazing, regional variants, interior scope |
| A02.car.01 sedan | Seven section stations and static tire exclusion; 46087212040 passed | Sill/roof profile, wheelhouse topology, rim cross-section, dynamic steering/suspension, orthographic evidence |
| A06.palm.01 fan palm | Elliptical profile 46086834357 passed; petiole/deformation 46087294402 passed on subsequent check | Biological correlations, exact connected/distal topology, wind/culling, dry skirt scope and LOD |

## G1 review sequence

1. Technical review of source matrices: verify claims, distinguish dimensional facts from image rights, note sample limitations. No proprietary reference asset reuse. For each chosen subtype, establish a limited representative scope instead of pretending to cover every variant. 
2. Complete the remaining shape/interface contracts and parameter-driven dimensioned schematics. For the initial static lab, explicitly defer dynamic features outside the selected variant rather than claiming they are implemented; record interfaces and acceptance scope. Do not defer mandatory geometry correctness.
3. Prepare shared reversible visual-direction options (era, shape language, palette, fidelity and regional fit) for consolidated owner decision. No arbitrary final art direction. Separate real-world reference observations from proposed fictional design.
4. Specify numerical geometry tolerances and provisional inspection budgets by component; distinguish analytical fixtures from measurements. Actual G2 artifact and G3 target/visual checks follow G1, not prerequisites masquerading as completed tests. 
5. Review manifest sections individually; close only substantiated blockers. Do not promote automatically because CI passes. Owner creative approval is distinct from technical review.

## Scope and dependencies

M01 remains the five selected types plus clearly labeled human placeholder, audio study and isolated runtime fixtures. Start with sidewalk and bench as first technical review candidates because their nominal geometry is most constrained; this is a sequencing decision, not a scope expansion or production authorization. Storefront, sedan and palm remain equally required for the representative set. Runtime native/browser baseline passed; optimized package 46086519246 still running at review, separate from G1. Shared Lua standalone rollback passed 46086900916, integration pending. Public deployment, WebGPU, hardware and visual QA pending.

The next review deliverable is an evidence-backed bounded G1 package, not more arbitrary fields. Consolidate remaining human decisions once the technical options and evidence are ready.

Sidewalk first technical review: [bounded design, source recheck and tolerances](../../spec/assets/families/A09/road/technical-review.md). No G1 promotion.

Bench technical review: [reference comparison and proposed topology/tolerances](../../spec/assets/families/A09/furniture/technical-review.md). Lower-back edge candidate requires review; no G1 promotion.

Visual direction: [era and fidelity alternatives](visual-direction-options.md) prepared for consolidated owner review; no decisions changed. Lower-back comparative fixture CI 46087630333 passed; parameter-driven diagrams CI 46087724558 running at check.

Size-optimized browser package 46086519246 and browser execution 46087781567 passed. Diagram regeneration 46087724558 failed because jq reserves `label`; helper renamed `svg_text`, retry pending. No production readiness promotion.

Storefront technical review: [bounded shell assembly and reference recheck](../../spec/assets/families/A08/commercial/technical-review.md). Proposed 32 closed solids; analytical overlap checks and dimensioned drawings pending. Diagram regeneration correction 46087897692 passed.

Sedan technical review: [source recheck, static wheel and loft proposal](../../spec/assets/families/A02/car/technical-review.md). Analytical profile and cutout checks remain pending. No G1 promotion.

Palm technical review: [bounded static topology and tolerances](../../spec/assets/families/A06/palm/technical-review.md). No new source recheck in this iteration; candidate counts and shared edge design remain to be checked analytically. Sedan polygon CI 46088910750 passed.

Palm six-source recheck identified a substantive crown calibration gap: 24-frond/0.65 m petiole baseline is reduced relative to UF/IFAS descriptive evidence. Separate 32-frond/1.25 m comparison proposed, not approved. Incidence and geometric sample CI passed; schematic CI 46089382817 success.

## Superseding review

See [consolidated readiness review](consolidated-readiness.md) at source 45cfb65a98a0fdb0ee1868218a2174965d682273 for the current five-family evidence and remaining bounded work. Fuller crown comparison CI 46089574222 passed; all five baseline schematic regeneration checks passed. No automatic promotion.
