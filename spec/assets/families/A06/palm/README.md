# A06.palm — Fan palms

Status: research-backed specification draft 02. Scope candidate: A06.palm.01, a fictional tall fan palm inspired by Washingtonia robusta in coastal California. Feather and short ornamental palms are separate later research leaves. This is not a recommendation to plant a real invasive species. [Reference matrix](../../../../../campaigns/C04-assets/research/A06/palm/references.md) · [Manifest](manifest.json).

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

## Parameter refinement

[Study parameters](parameters.json) and [schema](../../../../schemas/palm-study.schema.json) define a synthetic tall-palm domain, not fitted biological distributions. Stem height is measured to the crown anchor, distinct from total canopy height. The nominal stem is 20 m, base radius 0.32 m, upper radius 0.16 m; 24 frond attachment references are distributed over a 0.6 m vertical band using a deterministic 137.507764° angular increment. This is an engineering arrangement candidate, not measured phyllotaxis for this species. Each attachment record has an azimuth and height; final position and orientation on the stem profile are to be derived by the generator. The conservative horizontal crown radius is upper stem radius + petiole length + sqrt(blade radial length² + (droop + pleat amplitude)²) for the nominal straight stem; future leaning trunks require an updated bound. Blade span and radial length are distinct; span cannot exceed twice the radial length. Trunk taper and flare, blade envelope, crown-to-stem size, and retained-skirt consistency are checked in `tools/validate-palm-study.jq`. The retained-skirt alternative has a positive fixture and trimmed/retained states are explicit. Actual pleated mesh, frond collision/attachment transforms, wind, variation, material choices and measured LOD budgets remain open. No production readiness claimed.

## Construction contract

See [construction and interface design](generator-contract.md) for ring topology, crown surface attachment frames, blade topology, wind and acceptance. A circular-sector chord conflicts with the nominal fan span: the blade profile and radius convention must be resolved before generation.

## Blade profile refinement

The [elliptical fan study](blade-profile.md) resolves the circular-sector span conflict without changing nominal inputs. Actual opening, center ray and lateral span are now jointly constrained; conservative pre-wind crown bound includes normal droop/pleat displacement. Analytical tests pending; no production modeling.

[Report-driven dimensioned stem, crown bound, blade tip-ray detail and petiole centerline](schematics/dimensioned.svg). The blade detail shows distal tip rays, not the full proximal connectivity or actual canopy silhouette. Exact regeneration checked in specification CI; no production geometry.

[Fuller crown comparison parameters](variants/fuller-crown.json) retain all baseline inputs except frond count and petiole length. The baseline is unchanged. Comparative crown envelope and topology totals are analytical; neither variant is an approved production design.
