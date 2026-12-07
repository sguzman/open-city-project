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

## L4 entry — rendering integration sequence

L1–L3 bounded probes now cover route search, goal fallback, mixed arbitration and same-lane following (see [CI evidence](../../experiments/living-state/README.md)); campaign acceptance remains open because these are separate fixtures, not yet an integrated world. Start the next bridge with the already-tested mixed host case 0, one pedestrian and one sedan. LiveScene exposes read-only tick, stable IDs, map position, heading, arrivals and owner. Compile the exact pinned N04 graph constants into both standalone Rust tests and combined runtime via the existing staging/build path; avoid copied movement code or new dependencies. Preserve M02 static mode by opt-in living mode; retain static asset verification and parked sedans, spawn separate moving proxy/mesh with independent identity after verified scene readiness. Existing map conversion x_mm/1000, z=(y_mm-66000)/1000; measure actual sidewalk elevation/ground pivot before rendering and keep presentation Y independent. Fixed 20 Hz update, max four ticks per render, explicit retained lag/slow simulation, no skipped ticks; interpolate only committed positions, no interpolation across reset. Stable terminal pose until explicit reset; no route teleport or silent restart. First verify native/browser live actor transforms and actual movement in CI, then add player movement/camera and interaction. Goal reroute, following and shared reservation are separately validated fixtures, not all yet active in this scene. No audio restart, new geography or production character assets.

## Live adapter verification and Bevy integration

[CI 47849954434](https://github.com/sguzman/open-city-project/actions/runs/47849954434) at c1c63e01087cc37e5b3a751976720adaaa6299a0: 67 native tests; live completion ticks 1052/989/945, two arrivals each, no owner at finish; exact trace bytes 997039/979318/960979 (2937336 total). New opt-in Bevy living mode (L starts, K resets), staged shared navigation/vehicle/seed modules and pinned graph compilers; no added dependencies. Separate capsule and reused sedan GLB instance, stable IDs, 20 Hz accumulator with four-tick catch-up and retained lag, interpolation from committed frames, diagnostic camera preset. Sidewalk top manifest .0135m, pedestrian soles held at that level across flat junction (up to 18.5mm offset), sedan pivot at road zero. Native CI exits after transform motion marker at tick >=40; browser uses trusted key events after existing static regression, tests reset marker. CI pending; rendered mesh/visual QA, live player control, general traffic/AI integration still open. Existing audio behavior unchanged, no audio work.
