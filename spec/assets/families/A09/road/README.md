# A09.road — Sidewalk slab

Status: specification draft 03. M01 candidate A09.road.04. A straight concrete walking-surface module only; curbs, curb ramps, driveway aprons, crossings, utility covers and intersections have separate interfaces and future work. [References](../../../../../campaigns/C04-assets/research/A09/road/references.md) · [Study parameters](parameters.json) · [Manifest](manifest.json).

![Original module and seam study](schematics/sidewalk.svg)

## Ontology

Roadside pedestrian facility contains walking route, furnishing zone, frontage interface, curb interface and transition modules. A slab is a render/placement component, not the pedestrian route itself. Route continuity, collision and traversal metadata are defined at assembled segment scope; superficial score lines and stains are material or appearance features. Expansion joints, decorative joints, repairs and height discontinuities must not be conflated.

## Synthetic module

Length 1.50 m along +Z; width 1.80 m along X; nominal visual thickness 0.10 m; cross slope 1.5% toward nominated +X side. Total height difference is 0.027 m across width. Origin at near-edge midpoint (z=0, x=0) at nominal top elevation: explicitly a route-surface interface datum, not a ground-contact pivot. Top surface y=-0.015x (symmetric about x=0); underside y=-0.015x-0.10 for the nominal study. Support envelope is below the route surface and must be resolved against terrain independently. This uses the continuous-route exception in the shared geometry contract. Keep both longitudinal boundary profiles identical; tile by translation +1.50 m along Z. Proposed four-module inspection strip spans 6 m. All dimensions are provisional game study values. The 1.5% slope is below the ordinary 1:48 reference threshold, not a compliance guarantee. Visual joints: 5 mm wide and 2 mm deep appearance suggestion, not a collision gap; no actual open void between walkable surfaces.

## Attachment and assembly

Declare near/far edge profiles (positions and normal), street-side and frontage-side boundaries, nominal top and underside, material slots and tile phase. Assembler matches edge profiles exactly under shared world transforms; slope reversal requires an explicitly specified transition rather than flipping one tile. Global material coordinates avoid repeating stains at every tile. Edge ownership must prevent coplanar duplicate faces or double joint bands. Render joint using material or bounded recessed detail; collision and pedestrian traversal remain continuous. Separate visual surface from navigation intent.

## Generator and validation candidates

Construct a sloped closed prism with deterministic vertex ordering; seam detail via shader/material first, compare actual grooves only if necessary. Derive dimensions from parameters, never from independent duplicated constants. Use original neutral concrete appearance, later introduce correlated roughness/wear and repairs; no imported textures without clearance. Generate fixture strip, test adjoining edge sample equality, no gaps/overlaps or unexpected height step, bounds, normals, collision continuity and native/browser import. Art direction, visual wear, precision tolerances, material and LOD budgets remain pending. No generator implementation before G1.


## Parameter contract refinement (draft 02)

[Study schema](../../../../schemas/sidewalk-study.schema.json) bounds the provisional investigation domain: length 0.6–3 m, width 1.2–3 m, thickness 0.06–0.25 m, cross slope 0–1/48, visual joint width 0–0.02 m and depth 0–0.01 m. These broad limits are synthetic study choices, not calibrated local distributions or real construction standards. Width and depth of a visible joint must either both be zero or both positive; depth must be less than slab thickness. Geometry is always derived from the same parameter instance. The analytical fixture evaluates three profile samples per near/far edge, translates them into a shared coordinate space, and checks all adjoining pairs to 1e-9 m in double-precision specification arithmetic. This is not a runtime mesh tolerance or a collision proof. The nominal four-module strip is expected to have three joins and total length 6 m. CI also rejects excessive slope and inconsistent joint parameters. Actual exporter, precision budget, geometry and collision tests remain pending.

The analytical validator is `tools/validate-sidewalk-study.jq`; the manifest cites this specification and schema, preserving the existing evidence path allowlist.

## Construction contract

See [construction and assembly contract](generator-contract.md) for draft topology, interface ownership, UV continuity, collision separation and acceptance fixtures. This is design only, not a production generator.

[Parameter-driven plan and transverse section](schematics/dimensioned.svg). Regenerate with `jq -r -f tools/render-study-schematic.jq spec/assets/families/A09/road/parameters.json`; CI compares output exactly. Dimensions in mm; no production geometry.
