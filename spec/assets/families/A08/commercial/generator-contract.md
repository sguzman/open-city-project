# A08.commercial.01 — Storefront construction contract (draft)

Scope: single-storey exterior shell with symmetric display bays and centered entry, no accessible interior, no real business identity. All numbers below derive from the existing synthetic study; final architecture, regional variation, era and finish are open. No production generation.

## Local frame and partition

Origin at frontage center on ground, front +Z, interior toward -Z, +Y up, object right -X. Shell x=[-3,3], z=[-8,0], y=[0,4.2] in nominal study. Canonical x-increasing bay order: pier [-3,-2.65], display [-2.65,-0.65], entry [-0.65,0.65], display [0.65,2.65], pier [2.65,3]. Do not label x-increasing order as semantic left-to-right without specifying viewpoint. Stable component IDs: shell/side/negative-x, shell/side/positive-x, shell/rear, shell/roof, shell/parapet/{edge}, facade/bay/{index}/{role}, facade/sign/backing, interface/threshold, interface/parcel. Resolve material roles separately from geometry.

Nominal roof plane y=3.75 (overall height less parapet); sign band y=[3.10,3.65], display glazing y=[0.45,2.90]. Door clear target 0.90 x 2.20 is not a rough opening; jamb, frame and glass dimensions are defined by section-study.md and parameters.json; no separate mullion geometry in this candidate. Reserve nominal centered entry target x=[-0.45,0.45]; prohibit opaque panels in that clear target unless the exterior-only backing policy is explicit. No claim of compliance or usable door mechanism.

## Manufacturing approach

Construct facade as a partition of nonoverlapping rectangles around explicit aperture regions. Piers are solid from floor to roof; display bays contain bulkhead, frame and glazing aperture, header above; entry contains jambs, aperture and header. Aperture rectangles subtract from the opaque front-face domain, not from a duplicate wall behind them. Sign band is a material/attachment zone, not an overlapping coplanar facade solid. Use flush full-width material assignment per surface-study.md. Plan wall thickness 0.25, rear and side runs use consistent corner ownership (rear full width, side runs terminate at rear inner face, front panel owns its corners); interior extent depends on final facade thickness and floor/roof design. Roof slab and parapet thickness are both 0.18 m; floor thickness 0.12 m.

Closed wall/panel components are indexed extrusions; use shared interface profiles and deterministic vertex order. Exposed normals outward, glazing is a closed opaque inspection insert; open surfaces are outside this fixture. Roof, parapet corners and adjacent frontage interfaces require explicit mating profiles. No coincident coplanar render surfaces, hidden duplicate walls or unsupported boolean cleanup. Separate base structural shell from removable frontage and sign attachments.

## Materials and runtime

Material roles: opaque wall, trim, glazing, door, base panel, roof, sign backing. Neutral original sign without text. Candidate glazing mode for exterior-only inspection: opaque closed inserts, no implied interior. True transparency sorting, reflections, interior exposure and night lighting need separate tests. UVs in metre-scale wall plane coordinates, facade phase stable across adjoining bays. Keep signs/place metadata separate from asset generator.

Attachment frames: threshold (0,0,0), front plane normal +Z; sign center (0,3.375,0) before final mounting offset; roof reference (0,3.75,-4); parcel anchor frontage center; adjacent facade edge frames x=±3. Convert directional asset once at import, align explicit world frontage tangent/normal, verify threshold matches regional sidewalk datum and no encroachment. Collision exterior shell is nonenterable in this study, including a clear visible restriction at doorway; no navigation through windows or into nonexistent interior. Final access policy pending. LOD candidates preserve silhouette and opening proportions, merge minor frame elements and replace sign detail before changing major volumes. Measure budget rather than assuming.

## Acceptance

Validate exact partition, positive dimensions, opening containment, sign/roof ordering, logical topology, no duplicate coplanar panels, contact interfaces, exterior collision closure, doorway visual restriction, material/UV validity, deterministic export, native/browser transform and adjacency. Nominal facade five bay boundaries: -3,-2.65,-0.65,0.65,2.65,3. Negative tests: partition gap/overlap, impossible clear aperture, sign exceeds roof top or is duplicated as a solid, duplicate backing wall at glazing, misaligned side/rear corner, missing threshold frame, reversed facing, parcel encroachment. Batch visual review from street, oblique corner and overhead. No claim of structural engineering, zoning or accessibility certification.

G1 remains open: aperture/frame, roof/parapet parameters, regional reference sampling, finish/era, collision, transparency and performance evidence.

## Section refinement

See [section and aperture study](section-study.md) for typed provisional roof, floor, parapet and aperture sections. Door hardware, wall/roof panel ownership and final appearance remain open. The floor support envelope extends below grade; threshold datum is unchanged.

## Technical review

[Bounded assembly and tolerances](technical-review.md) resolves proposed shell corner/roof ownership and temporary closed insert for the initial static study. Analytical component and material split checks and dimensioned drawings are recorded; see surface-study.md and g1-review.md. No G1 promotion.
