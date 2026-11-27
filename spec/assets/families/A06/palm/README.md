# A06.palm — Fan palms

Status: research-backed specification draft 01. Scope candidate: A06.palm.01, a fictional tall fan palm inspired by Washingtonia robusta in coastal California. Feather and short ornamental palms are separate later research leaves. This is not a recommendation to plant a real invasive species. [Reference matrix](../../../../../campaigns/C04-assets/research/A06/palm/references.md) · [Manifest](manifest.json).

![Original conceptual anatomy diagram](schematics/anatomy.svg)

## Ontology

Tree → trunk (base flare, tapering stem, scar bands) + crown (attachment cluster, live fronds, optional dead-frond skirt). Each frond → petiole + costapalmate pleated blade → radially arranged, partly fused segments with individual droop and optional edge fibers. Ground pivot and crown anchor are distinct; frond attachments use crown-local frames. Age, maintenance state and wind are variant/state axes, not separate species. Leaf segment is not a separate world object.

## Observed dimensions and proposed study inputs

| Parameter | Evidence / candidate treatment |
| --- | --- |
| Mature height | R3: about 18.3–30.5 m; R2 upper reference about 30.5 m. R6 reports a lower maximum in its context. |
| Fan span | R3: about 0.91–1.22 m; distinguish blade width from frond length. |
| Leaf length | R2: about 0.91–1.52 m; confirm measurement convention before using. |
| Stem | Tapered, basal flare, close scars; diameter and flare ratio require paired references. |
| Crown | Compact relative to stem height; radii, frond number, attachment distribution and droop need measured evidence. |
| Maintenance | Retained skirt versus trimmed trunk; avoid random combinations that contradict maintenance state. |

Do not sample these dimensions independently as a fitted biological population. Proposed study inputs only: height, base and upper trunk radii, flare height, crown anchor, frond count, petiole length, blade span, segment count, radial opening, pleat amplitude, droop, scar spacing and skirt state. Hard constraints to formalize: positive sizes, base radius ≥ upper radius, crown anchor inside stem envelope, no inverted mesh, frond attachment at crown, plausible correlated size ranges. No numeric generator bounds are approved yet.

## Geometry design candidates

Trunk: ring-sweep along a centerline with taper profile, basal flare and material/normal scar pattern rather than individual sculpted scars. Crown: distribute named attachment frames using a deterministic angular sequence, with explicit vertical layer and maintenance state. Frond: curved petiole sweep into a fan blade defined by angular samples, pleated cross-section, variable radial segment lengths and droop. Use connected central blade geometry and separated tips; avoid independent flat triangles as final quality. Skirt: separate optional dry fronds, not scaled copies of live leaves. Test silhouette at side, top and low street-level viewpoints before committing construction approach.

Runtime follows [shared geometry contract](../../../geometry-contract.md): metre scale, ground pivot, crown anchor, trunk collision distinct from nonblocking canopy, wind weights zero at ground and increasing through frond, material slots trunk/live/dry, LOD simplification measured natively and on browser. LOD distances and mesh budgets are provisional until T03/T06 performance measurements. No production geometry before gate.

## Acceptance draft

Check scale, attachment frames, radius profile, finite vertices, valid indices/normals, plausible silhouette, no detached fronds, intentional open leaf surfaces, stable seeded variant output, crown bounds and collision footprint. Compare original schematic to rights-reviewed factual reference observations. Inspect a tall specimen and trimmed/untrimmed variants in the M01 lab. This remains a draft; no generator or mesh implemented.
