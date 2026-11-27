# A09.road — Sidewalk slab

Status: specification draft 01. M01 candidate A09.road.04. A straight concrete walking-surface module only; curbs, curb ramps, driveway aprons, crossings, utility covers and intersections have separate interfaces and future work. [References](../../../../../campaigns/C04-assets/research/A09/road/references.md) · [Study parameters](parameters.json) · [Manifest](manifest.json).

![Original module and seam study](schematics/sidewalk.svg)

## Ontology

Roadside pedestrian facility contains walking route, furnishing zone, frontage interface, curb interface and transition modules. A slab is a render/placement component, not the pedestrian route itself. Route continuity, collision and traversal metadata are defined at assembled segment scope; superficial score lines and stains are material or appearance features. Expansion joints, decorative joints, repairs and height discontinuities must not be conflated.

## Synthetic module

Length 1.50 m along +Z; width 1.80 m along X; nominal visual thickness 0.10 m; cross slope 1.5% toward nominated +X side. Total height difference is 0.027 m across width. Origin at near-edge midpoint at nominal top elevation; top surface y=-0.015x (symmetric about x=0). Keep both longitudinal boundary profiles identical; tile by translation +1.50 m along Z. Proposed four-module inspection strip spans 6 m. All dimensions are provisional game study values. The 1.5% slope is below the ordinary 1:48 reference threshold, not a compliance guarantee. Visual joints: 5 mm wide and 2 mm deep appearance suggestion, not a collision gap; no actual open void between walkable surfaces.

## Attachment and assembly

Declare near/far edge profiles (positions and normal), street-side and frontage-side boundaries, nominal top and underside, material slots and tile phase. Assembler matches edge profiles exactly under shared world transforms; slope reversal requires an explicitly specified transition rather than flipping one tile. Global material coordinates avoid repeating stains at every tile. Edge ownership must prevent coplanar duplicate faces or double joint bands. Render joint using material or bounded recessed detail; collision and pedestrian traversal remain continuous. Separate visual surface from navigation intent.

## Generator and validation candidates

Construct a sloped closed prism with deterministic vertex ordering; seam detail via shader/material first, compare actual grooves only if necessary. Derive dimensions from parameters, never from independent duplicated constants. Use original neutral concrete appearance, later introduce correlated roughness/wear and repairs; no imported textures without clearance. Generate fixture strip, test adjoining edge sample equality, no gaps/overlaps or unexpected height step, bounds, normals, collision continuity and native/browser import. Art direction, visual wear, precision tolerances, material and LOD budgets remain pending. No generator implementation before G1.
