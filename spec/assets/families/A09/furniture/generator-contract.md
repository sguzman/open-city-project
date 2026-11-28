# A09.furniture.02 — Bench construction contract (draft)

Scope: straight timber-slat bench with two metal end supports and backrest, no armrests in the nominal study. Not a structural design or production-ready asset. The dimensional study in parameters.json governs the seat, overall envelope, support centers and inspection anchors.

## Component hierarchy and interfaces

Use stable IDs: seat/slat/{i}, frame/{left,right}, frame/{side}/foot/{front,rear}, frame/{side}/seat-rail, back/upright/{side}, back/slat/{i}. Ground pivot at x=z=0, y=0, front +Z. Seat slats run along X, top y=seat_height, bottom y=seat_height-slat_thickness; center z=-seat_depth/2+slat_width/2+i*(slat_width+slat_gap). At each slat's underside, contact frames at x=±support_offset, y=seat_height-slat_thickness, z=center. Rails must contact every slat at these frames. Left/right are object semantic roles: glTF front +Z implies right -X. Positive/negative side naming must not reverse during Bevy import.

Nominal derived seat slat centers along Z: -0.23,-0.138,-0.046,0.046,0.138,0.23 m. Supports occupy x intervals [-0.66,-0.60] and [0.60,0.66]. Seat top 0.45, underside 0.415. Back upper extent y=0.92 and z>=-0.37; overall front extent z=0.27. Exact support leg spacing, back slat dimensions, thickness, profile and lean are unresolved; introduce explicit correlated parameters before generating those components, never silently use arbitrary dimensions.

## Construction design

Slats: deterministic extruded rectangular profiles, optionally small bounded bevel after art direction. Nominal un-beveled solid has eight logical vertices and twelve triangles. Preserve each intentionally closed component in logical topology; hard normals/UV seams may duplicate render vertices. Bevel radius must be less than half the smallest cross-section dimension and cannot close gaps. Frames: parameterized swept metal profiles with documented joints, end closures and foot anchors. Use shared local profiles and mirrored placement only with orientation/winding correction, not negative exported scale. Back supports carry attachment frames for back slats. Validate final back envelope against seat clearances; do not place back components until their input fields exist. Intentional material contact at joints differs from unexpected interpenetration. No boolean union requirement for separate timber and metal solids.

## Appearance

Material roles timber-seat, timber-back, coated-metal, optional fastener. Grain along X on timber; metre-scale UVs, coherent top/side/end grain policy, stable component seed streams. Candidate neutral wood and dark metal are technical placeholders only; final palette, wear, coating, graffiti and era require approved art direction. Do not use unlicensed texture imagery. Repeated slats share material instances; variation is bounded and stable per component, not arbitrary every-frame changes.

## Runtime

Collision proxies: continuous seat slab covering the visual gaps, back proxy and frame proxies or conservative envelope; no promise of physics library or traversal behavior. Seat anchor positions x=-0.48,0,+0.48, y=0.45,z=0 are contact references, not character root poses. Each has forward frame +Z in asset coordinates and a separate approach envelope determined by rig and navigation studies. Preserve adjacent accessible space in placement without claiming compliance. LOD candidate removes fasteners and bevels before merging silhouette components; retain seat, back and collision roles at every meaningful distance. Measure triangles, draw calls, material count and apparent size before fixing LOD thresholds.

## Acceptance fixtures

Validate dimensions and seat partition, stable component IDs, two contact frames per slat (12 nominal), slat gaps, ground-contact feet, back/seat clearances, support envelope, material/UV semantics, positive volume per closed part, deterministic export, native/browser transform and anchor mapping. Negative cases: mismatched count/width/gap; support outside seat; bevel erases gap; missing attachment; noncontact/floating rail; reversed mirrored winding; back beyond envelope; seat anchors outside usable surface. Human interaction pose and collision verification remain separate. Batched visual review at eye level and overhead.

No G1 promotion. Backrest and frame parameters, finish, reference sampling, collision and performance evidence remain open. No production mesh created.

## Frame dimension refinement

See [support and backrest study](frame-study.md) for a typed vertical-back alternative and derived rail/foot/slat positions. The derived rear rail extension closes the nominal attachment path; mesh and contact tolerance verification remain pending. No readiness promotion.

## Technical review

[Source comparison, component topology and proposed tolerances](technical-review.md) identifies a lower-back ergonomic discrepancy and a candidate adjustment for review. No automatic parameter replacement or readiness promotion.
