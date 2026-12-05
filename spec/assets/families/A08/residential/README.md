# A08.residential — bungalow and courtyard apartment

Status: prototype (bounded nominal G2; promotion metadata CI pending). [G2 review](g2-review.md). Original static exteriors; runtime import pending.

## Scope and ontology

A08.residential.01 detached bungalow and A08.residential.03 courtyard apartment wing; first R01 P02/P06 exterior treatment. Building composes ground-contact base, opaque body, roof, front entry/window groups and optional porch. Wing is a building instance; a courtyard is a composition of two facing wings and open ground, not a solid mesh or a separate residential interior. Each roof has its own material role; facade frame, glazing, wall, base and porch finish independently selectable. Other residential types unscoped. No functional interiors, stairs, doors, inhabitants or traffic. 

## Nominal study

| Type | Local envelope W × D × H (m) | Storeys | Roof |
|---|---|---:|---|
| Bungalow | 12 × 14 × 3.8 | 1 | Gable |
| Apartment wing | 30 × 15 × 7.2 | 2 | Flat/parapet |

B03/B04 face each other in their existing reserved boxes, with a conservative 20 × 30 m court and open north/south ends. B10/B11 face east, within their individual placeholders. B12 is not changed in this first proposal. Local +Z front, +Y up, metres, ground pivot at envelope center. East/west placement uses a single directional import adapter and world yaw; exact runtime convention must be verified with asymmetric fixtures. No change to frozen R01 plan or actual runtime. The dimensions are original synthetic limits, not local measured distributions.

## Parameter and appearance contract (draft)

Only the two nominal fixtures are scoped. Numeric fields in parameters.json are metres, except integer stories/bays. Positive finite dimensions, nested footprint and roof, bounded porch contact, ordered elevations, bay width and floor-height clearances, placeholder fit and non-overlap enforced. Gable ridge along local depth; nominal ridge/eave; roof thickness, fascia, porch roof/support geometry, exact window/door cut topology, variants and correlated numeric ranges remain open. No arbitrary sampling. Use reversible original material roles and restrained test swatches; final style D04 undecided. Opaque closed doors and windows imply no access. No historic building copied.

## Runtime and manufacturing (draft)

Propose simple exterior shell using modular facade partitions and roof profiles; compare closed solid body with material insets versus true cut/recess surface partition. Keep ground datum, stable semantic attachment IDs (entry, roof ridge, porch and facade bay) and conservative per-building proxy; actual transforms, topology, proxy dimensions, UV, surface semantics, LOD and budget need detailed specification. No mesh generated. Export GLB plus manifest after G1; deterministic ordering and stable type/variant seed streams; invalid input fails before artifact output. No new dependencies.

## Acceptance

Analytical validator checks two nominal envelopes, four placements, six placement pairs, court orientation/clearance and seven negative fixtures; same data generates the plan/silhouette SVG. This is not construction, navigation or actual geometry verification. Nix CI pending. Next settle detailed component partitions, roof/porch interface, exact facade openings, parameter correlations, attachment and proxy contracts, then nine-section review; do not promote G1 or generate production GLB before blockers resolve.

## Component study

Envelope CI passed [47451935800](https://github.com/sguzman/open-city-project/actions/runs/47451935800). [Detailed component and surface study](component-study.md) supersedes the earlier unresolved component-dimension proposals. Actual boundary mesh and import remain unverified. G1 draft.

## Exposed-boundary study

[Boundary study](boundary-study.md) checks the nominal solid union analytically, including the two intentional porch handles. No material-subdivided mesh, GLB or runtime import yet.

## Conforming material boundary

[Material study](material-study.md) validates nominal material ownership on a conforming analytical boundary; no production export or G1 acceptance.

## Attachment transforms

[Attachment study](attachment-study.md) defines nominal local and world frames and the directional adapter composition. Actual import remains unverified.

## Generator and acceptance contract

[Generator contract](generator-contract.md) defines nominal UV mapping, provisional output limits and prototype acceptance; no production export or G1 promotion.

## G1 technical review

[Exact component elevations](schematics/components.svg) supplement the historical envelope drawing. [Bounded technical review](g1-review.md) records eight reviewed sections; acceptance remains pending CI.

Full specification CI passed [47461730962](https://github.com/sguzman/open-city-project/actions/runs/47461730962); see the updated G1 review. G2 manufacturing and decoded validation remain pending.

## G2 static prototypes

Both nominal GLBs manufactured, decoded, archived and restored byte-identically in Nix CI. See [G2 review](g2-review.md) for evidence and qualifications. Earlier draft wording above is historical. G3 integration pending.

## G3 bounded runtime acceptance

See [G3 review](g3-review.md): four imported instances, actual interface transforms, native/browser CI and dedicated browser captures passed. Static exterior prototypes only; owner visual QA and production gates remain open.
