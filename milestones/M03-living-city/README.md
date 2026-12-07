# M03 — Living city

Status: active; owner approved D05/D07/D10 entry choices on 2026-12-07 UTC; L1 contracts drafted. M02 [bounded closure](../M02-coastal-district/closure.md) is the fixed integration baseline. This is a simulation laboratory within the existing 300 × 340 m R01 footprint, not new geography or production gameplay. Existing registry tasks M03-01..05 and dependencies C02/C05/C08/C09/C10/C11/C12 remain authoritative. No narrative, combat, interiors, detailed characters, audio restart, production art or public release.

## Entry constraints

The approved R01 [layout](../../spec/world/regions/R01/layout-review-v1.md) contains 12 road nodes, 17 edges and three reserved expansion ports; it does not establish lane/crossing traversability. [Mobility schematic](../../spec/world/regions/R01/schematics/mobility.md) and [place program](../../spec/world/regions/R01/places.md) identify initial destinations, not accessible interiors. Derive and verify pedestrian paths, directed vehicle lanes, junction connectors and exterior destination anchors before moving entities. Preserve all 95 imported placements and seven temporary envelopes; proxy boxes are descriptors, not existing collision bodies. No changes to M02 fixture.

Use pinned Rust/Bevy, Lua, Nix, existing WebGL2 baseline; no npm or mandatory backend. [Human capsule](../../spec/humans/README.md) remains a visual placeholder; introduce a separate simulation identity and movement proxy only after a contract. Keep appearance independent of behavior. [Architecture](../../spec/architecture.md) owns platform and seed policy. Existing [Lua transaction fixture](../M01-asset-laboratory/lua-integration.md) proves bounded transactions, not production security or per-agent interpreter throughput. No user scripts. D13 approved provisional 60/30 Hz 1080p aspirations and matched-pilot guardrails, not certified performance. No extrapolation from current near-60-Hz static district.

## Work sequence

| Phase | Deliverable | Registry relationship |
| --- | --- | --- |
| L0 | Owner decisions D05, D07, D10; versioned technical contracts and acceptance fixtures | Entry gate; no task closed |
| L1 | Integer seed streams, tick/input/world-state schema, stable entity IDs, replay traces; derived pedestrian/vehicle networks with negative geometry cases | C09, C08-01; prerequisites for M03-03 |
| L2 | Pedestrian decision-policy comparison and scenario harness, bounded navigation, exterior routines and reactions | C02, C05; M03-01 |
| L3 | Directed lanes, occupancy, following, junction arbitration, crosswalk contention; kinematic driving candidate | C08; M03-02 |
| L4 | Player movement, camera/input and vehicle interaction under approved choices; integrated seeded scene | C10; M03-03/04 |
| L5 | Native and WASM execution, invariant/replay and performance evidence, one owner QA batch | C11/C12; M03-05 |

Independent specification work may proceed after owner decisions. No premature completion of a campaign or promotion of human/vehicle production assets.

## Proposed acceptance

A single versioned fixture preserves R01 geography and demonstrates autonomous pedestrians traveling to exterior destinations, waiting and re-routing; vehicles following directed paths, yielding and traversing intersections; approved player locomotion/vehicle interactions; identical canonical initialization across targets and repeatable bounded discrete traces. Report divergence where continuous geometry differs. Start tiny, test load incrementally, use native and real browser execution. Compare workload timing, decision counts and queues under named conditions to static M02 baseline; choose actual population ceiling from evidence. Invalid paths, stale commands, blocked destinations and unavailable input must fail safely and observably. No unsupported claims of citywide traffic realism, collision fidelity, NPC intelligence or physics parity.

Read [architecture and research plan](architecture-plan.md), [owner entry decisions](entry-decisions.md), [world state contract](../../spec/simulation/world-state-v0.md) and [mobility contract](../../spec/world/regions/R01/schematics/mobility-v0.md). Stop at approved milestone scope; M04 human showcase and M05 gameplay laboratory remain separate.
