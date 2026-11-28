# Bench technical review

Bounded representative: stationary straight timber-slat/metal-frame bench, no armrests, fasteners, articulated parts or structural load certification. Original rectangular vertical-back variant. Five source pages opened directly on 2026-11-28 UTC; no product geometry, images, drawings or marks reproduced.

## Reference comparison

ADA §903 is applicable only where scoped by the standard. Nominal seat length 1700 mm, depth 540 mm, height 450 mm match its dimensional reference ranges; top of back 470 mm above seat and horizontal rear setback 25 mm also fit its stated dimensions. Lower back begins 105 mm above seat, exceeding the 51 mm reference maximum by 54 mm. This is not an accessibility-compliant bench. Propose reviewing a lower back edge of 0.50 m while preserving upper edge 0.92 m: four 0.09 m slats with three 0.02 m gaps give 0.42 m total back height. Do not silently replace current study parameters; this is a candidate to validate and compare visually. Clear approach space, loading and wet-surface requirements are outside current geometric fixture. Manufacturer observations are separate product examples, not a population or evidence of Venice-specific installation.

## Technical topology and tolerances

For the current un-beveled rectangular variant, ten timber slats (six seat, four back) plus two continuous rails, four legs and two uprights give 18 separately closed cuboids, 144 logical vertices and 216 triangles total. Flat-normal UV-split representation can use 432 vertices. Intentional face contact between components is permitted; no duplicate component or positive-volume overlap, no boolean union claim. Hidden faces at contact may be kept as separate solids for G2, with no exposed coplanar overlap. Use two material roles (timber and coated metal) and no third-party textures; one LOD for bounded inspection, later measure batching. Zero bevel for first artifact candidate; any bevel variant requires explicit contact treatment and revalidation.

Proposed local fixture tolerances: dimensions, attachment contacts and ground y error <=0.1 mm; unit normal length error <=1e-5; expected direction dot >=0.99999. Logical face area positive, closed oriented topology and positive per-component volume mandatory. Verify six seat slats, four back slats, 12 seat-rail and 8 back-upright contact frames, four rail-leg contacts, two rail-upright contacts. Anchor transforms and seat collision envelope separately checked. Static placement, collision and actual import tested only after G1; no load or ergonomic certification. Contact frame precision and actual runtime costs unmeasured. Parameter-driven front/side/top schematics, lower-back candidate review, regional sampling and final finish remain outstanding.

No G1 promotion. No production mesh created.

## Lower-back comparative fixture

[Separate study variant](variants/lower-back.json) preserves the original nominal input and changes only three backrest values. Schema absolute lower-edge domain extended to 0.48 m; correlated checks still require above seat and exact back partition. The comparison fixture tests 50 mm lower gap, 470 mm upper-back height above seat, 25 mm rear setback and unchanged frame, seat slats and interaction anchors. These are dimensional comparisons only, not ADA certification. Analytical CI pending; visual preference and nominal selection remain open.

## Selected lower-back component contact check

Owner provisionally selected the lower-back, vertical, zero-bevel variant for the initial lab. Fixture [bench-component-contact-study.mjs](../../../../../tests/bench-component-contact-study.mjs) (356fb30) evaluated the committed selected parameters in the agent JavaScript runtime: 18 closed-box candidates, all 153 unordered component pairs, 26 expected positive-area face contacts (12 seat/rail, 8 back/upright, 4 rail/leg, 2 rail/upright), connected contact graph, no positive-volume overlap. Lowering one rail top by 1 mm correctly rejects missing attachment. This is analytic box incidence, not mesh winding or actual physics validation. Standalone Nix CI remains pending. No load/compliance claim.
