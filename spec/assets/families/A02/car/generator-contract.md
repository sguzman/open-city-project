# A02.car.01 — Sedan construction contract (draft)

Scope: generic fictional four-wheel, three-volume passenger sedan; stationary exterior inspection first. A four-door closed-body study is proposed, not a final era or brand. Vehicle dynamics, working doors, interior access, damage, suspension animation and traffic AI are separate interfaces. No production mesh until G1.

## Envelope and interfaces

Use ground datum at midpoint of axles, +Y up, +Z front, -X right. Nominal body width 1.82 m excludes mirrors; x bounds ±0.91, y roof maximum 1.43, z tail -2.47 and nose +2.33. Nominal body underside clearance reference 0.14. Axle centers at z=±1.39, tire center height 0.32. Derive wheel centers from track: front x=±0.785, rear x=±0.795. Tire axial half-width 0.1075, giving nominal outer static tire faces |x|=0.8925 front, 0.9025 rear. Remaining body half-width margins are only 0.0175 and 0.0075 m respectively: these are static envelope margins, not fender or steering clearance. Front/rear wheel radial z intervals [1.07,1.71] and [-1.71,-1.07]. Tire ground contact y=0, upper y=0.64.

Stable role IDs: platform, body/shell, body/closure/{hood,trunk}, cabin/glazing/{front,rear,left,right}, rolling/{front,rear}/{left,right}/{tire,rim}, trim/{lamp,mirror}/{role}, interface/{wheel,hinge,seat,lamp,mirror,collision}/{role}. Object-side roles follow -X right, +X left. Wheel spin axis +X in asset coordinates with explicit per-side rotation convention; steering pivot axis initially +Y only as an abstract reference. Do not infer actual kingpin axis or steering angle from envelope. Attachment frames stored independently of mesh detail and transformed exactly once at import.

## Body construction strategy

Compare a symmetric transverse-section loft with a panel-based surface assembly; first feasibility design uses a common longitudinal station table and mirrored half-sections. Stations include rear extremity, rear closure, rear axle, cabin rear transition, roof region, cabin front transition, front axle and front extremity; their strictly ordered positions and section profiles are future correlated parameters, not implied by these labels. Each station records lower sill, shoulder, glazing boundary and roof crown positions where applicable, with explicit topology transition if a section disappears. Derive side and plan views from the same section data; do not create independently inconsistent silhouettes. Specify cross-section interpolation, tangent continuity, cap topology and wheelhouse cutout representation before generation. No extrapolation from the three reference vehicles' exterior dimensions to proprietary surface shapes.

Mirrored geometry must use orientation-aware vertex/face construction, not exported negative scale. Maintain outward winding and logical welded topology where a surface is intended closed. Physical panel seams are separate material/geometry features, not coincident duplicate opaque surfaces. Glazing may be separate open surfaces with explicit normal and transparency policy. A closed underbody proxy and render shell may have distinct purposes; do not call an open shell watertight. Wheel arches must be derived against a clearance envelope including tire radius, axial width and approved steering/suspension travel. Current static dimensions cannot establish moving clearance. Collision proxy, body shell and wheel visual meshes stay separate.

## Wheel construction and appearance

Candidate tire and rim use rotational profiles around the X axis; define cross-section control points, rim radius, bead and sidewall transitions, radial/angular tessellation and texture phase as future parameters. Use one canonical wheel geometry when compatible, placement through named axle/side frames. Distinguish static tire contact convention from actual deformation. Material roles body paint, rubber, rim metal, glazing, lamp lens, trim, optional interior backing. Neutral fictional appearance; no brand badges or copied body styling. UV seams, tangent consistency and material boundaries are part of acceptance. Paint color, roughness and wear derive from separate stable variant seeds; geometry dimensions remain correlated. No final paint palette, mesh count or LOD distance assumed.

## Runtime and acceptance

Runtime owns physics, wheel state, steering and animation; generator exports named pivots and transforms. Static inspection uses no vehicle dynamics. LOD candidates preserve roof/body silhouette and wheel placement, reduce small trim and rim detail before changing major volumes. Verify bounds, logical topology, section order, cross-section symmetry, wheel/body intersections, clearance, winding, material/UV references, pivot positions, seed repeatability and target imports. Negative fixtures: broken length partition, track/tire exceeds body, reversed side labels, unordered stations, collapsed cross-section, wheelhouse intrusion, missing pivots, mirrored winding error and conflicting material ownership. Verify actual wheel-center positions and facing in both targets, then inspect silhouette from front/side/top and oblique angles in batched QA.

G1 remains open: section parameters and orthographic evidence, wheel profile and dynamic clearance, era/style, final component scope and performance/LOD budgets. The static study is not roadworthiness or structural engineering certification.

## Section refinement

See [section and static wheel exclusion study](section-study.md) for the typed seven-station envelope and four conservative static tire exclusion boxes. Actual wheelhouse topology and moving clearances remain open.

## Technical review

[Bounded static construction and tolerances](technical-review.md) proposes explicit wheel meridian, matching bore/rim tessellation, rectangular static wheelhouse cut and simplified uncut loft. These are review candidates, not final typed inputs or production geometry. Moving clearance deferred; actual static intersection and topology must be verified.

## Selected M01 nominal contract

Owner provisionally approved the static rectangular wheelhouse and simplified exterior for the first laboratory pass. The fixed parameters.json, section-study.md, technical-review.md and wheelhouse-clipping.md supersede earlier open algorithm alternatives in this document. No other body shape or independently randomized dimensions are authorized. Body uses the defined piecewise-planar seven-ring partition and closed face-center fan, with separate body and wheelhouse surface roles; wheel assemblies use the specified six-point meridian and solid disks. Initial material roles body paint, wheelhouse, rubber and rim metal only; no separate glazing, door, lamp, mirror or cabin geometry. Retain neutral diagnostic materials independently configurable for more expressive colors. See shared static-lab-contract.md for 4596 logical triangles, conservative envelope proxy and measurement protocol. Moving clearances, detailed panels, curved fenders and vehicle dynamics remain separate. Use the canonical support/plane vertex identity design described in wheelhouse-clipping.md and reject ambiguous results. Actual artifact and CI validation remain open; no G1 promotion.
