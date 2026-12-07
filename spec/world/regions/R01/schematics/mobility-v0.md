# R01 mobility contract V0

Status: draft technical contract for M03 L1; not validated navigation geometry. Preserve [approved footprint](../layout-review-v1.md), [ground partition](../district-b-ground.json), [coastal frontage strips](../coastal-frontage-a.json) and final M02 placement evidence. This layer is derived, versioned and reversible; never modify approved R01 geometry to make a route test pass silently.

## Two directed networks and shared conflict zones

| Record | Required semantics |
| --- | --- |
| Pedestrian node | Stable ID, map x/y mm, exterior anchor or junction endpoint, clearance proxy radius, source geometry and revision |
| Pedestrian edge | Directed ID/from/to, polyline mm, length, walk/cross classification, applicable conflict zone, validated swept clearance |
| Vehicle lane | Stable road ID + travel direction, directed endpoints and centerline, lane width/speed ceiling, swept vehicle proxy, source profile |
| Junction connector | Incoming and outgoing lane IDs, permitted turn, sampled path, conflict-zone IDs, clearance and curvature constraints |
| Conflict zone | Stable node/crosswalk ID, geometry bounds, occupancy and reservation rules shared by walkers and drivers |
| Exterior destination | Existing PL/P/Z ID plus verified reachable node, no interior access or assumed door traversal |

Map x east / y south corresponds to runtime x/z in metres; elevation remains separate. Use integer millimetres at the contract boundary, one explicit conversion. No crossing an ocean tile, entering an unverified parcel or leaving closed E01/E02/E03 ports. Graph adjacency must not be inferred from geometric proximity. Bidirectional walk edges are paired explicit directed records.

## Initial geometry derivation

R01 has 12 planning nodes and 17 internal edges, but lane graph is not currently proven. For RD01 initial test use approved coastal frontage: west walk x82.8–84.6 m (center x83.7), east walk x99.4–101.2 (center x100.3), travel x88.5–95.5 (center x92), longitudinal V0 y90–138 m. Candidate right-hand traffic lane centers x90.25 southbound and x93.75 northbound: with south positive y, right of southbound is west; confirm runtime mapping. The nominal 3.5 m lane widths do not by themselves certify vehicle proxy clearance. Endpoints at y90/138 are reservation boundaries, not legal spawn points; inset by swept footprint plus stopping margin. No straight crossing between sidewalks until a candidate is validated with actual junction geometry. A nominal 0.25 m pedestrian proxy radius is a proposed conservative engineering starting point, distinct from the collision-disabled inspection capsule. Validate final staged asset placements and imported proxy bounds, not merely strip arithmetic or old massing boxes. If a strip is blocked, shorten/reject fixture and document obstruction before wider layout work. No invented sidewalks in the flat B ground partition: derive candidates from 24 m reservations, actual surfaces and obstacles, then validate.

First fixture: one coastal walking segment and two opposing lane segments with no boundary transitions. Next fixture: N04 junction with explicitly bounded turning paths and pedestrian crossing conflicts. Use exterior waiting/dwell anchors on validated paths; PL destination links only when independently traversable. Extend graph within the approved district after these pass. No requirement to model all 34 directed road directions or twelve destinations in the first implementation.

## Rules and tests

Graph validation: unique IDs, existing endpoints, nonzero finite positive length, path endpoint continuity, bounds/clearance, no route through closed port, explicit disconnected graph semantics, no incompatible turn or invalid crossing occupancy. Swept proxy checks must include endpoints and segments, with documented conservative geometry and continuous/tolerance limitations. Determine vehicle dimensions from the existing sedan proxy record; never assume the full mesh is a collision hull. Yielding/arbitration must grant only compatible simultaneous movements, use deterministic priorities and stable tie-break, hold on blocked/stale routes, expose starvation/deadlock events and safe stop. Do not release reservation until actor footprint clears conflict zone. Validate no simultaneous incompatible ownership. Routing uses stable shortest-path ties and rejects missing destinations. Negative fixtures: off-map path, duplicated IDs, reversed lane, blocked walk segment, crossing overlap, disconnected route, occupied exit and closed port. Compare route and graph digests native/browser; no production collision, lane markings or traffic compliance claims.

L1 deliverable is a machine-readable minimal derived fixture plus tests against exact source geometry, not new production assets. C08-01 remains in progress until verified.

## N04 pedestrian connectivity candidate

New independent analytical fixture derives connectors from unchanged V0/V1 sidewalk surfaces and N04 flat reservation (78–104 m east, 138–162 m south). Extend each validated RD01 sidewalk from y134 to junction node y150 and RD02 stub y166. Cross between sidewalk centers at y150. This connects eight walking nodes with fourteen directed edges, subject to pending CI. Crosswalk is only a flat-surface candidate, not a marked or physically verified crossing. All five new bidirectional segments use 250 mm conservative swept footprint; test source sidewalk coverage, reservation bounds, 84 existing obstacle descriptors, directed graph connectivity, disconnected graph when crossing blocked, and three deliberate negative geometry cases. Exclusive N04 conflict descriptor is provisional; prohibit live vehicle movement until occupancy/exit and vehicle junction contracts verified. Preserve RD01 exact graph bytes and M02 geometry. No PL access or dynamic traversal claimed.
