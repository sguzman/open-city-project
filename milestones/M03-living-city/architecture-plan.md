# M03 proposed simulation architecture and AI research plan

Status: delegated technical proposal, no implementation or benchmark claimed. Grounded in [runtime architecture](../../spec/architecture.md), [R01 mobility](../../spec/world/regions/R01/schematics/mobility.md), [Lua integration](../M01-asset-laboratory/lua-integration.md), and [M02 closure](../M02-coastal-district/closure.md).

## Boundaries and update flow

```mermaid
flowchart TD
 A[Versioned map and scenario] --> B[Validated mobility graphs]
 A --> C[Seeded world state]
 B --> D[Snapshot and perception]
 C --> D
 D --> E[Pedestrian decision policies]
 D --> F[Traffic policy]
 G[Normalized player input] --> H[Validated intents]
 E --> H
 F --> H
 H --> I[Deterministic arbitration]
 I --> J[Movement and state commit]
 J --> C
 J --> K[Interpolated Bevy presentation]
 J --> L[Trace and invariant checks]
```

Rust owns authoritative state, routing, occupancy, arbitration and validation. Bevy presents that state; no behavior hidden in rendering. Lua is an optional bounded rule-policy adapter evaluated against a Rust baseline, with no direct world mutation. Use immutable snapshots, typed intents and ordered host commit. Preserve last valid state on malformed data or policy error; no uncontrolled retries. Use the verified transaction fixture as baseline, not a production sandbox. Separate the simulation test crate from graphics dependencies where practical; share the same state transitions on native and WASM. Do not choose a new engine or physics library without measured need and target compatibility.

Propose fixed 20 Hz simulation ticks (50 ms), decisions at 5 Hz or event-triggered with deterministic cooldown, interpolation at render cadence. Numbers are starting experiment parameters, not final realism or performance approval. Cap catch-up work (proposed 4 ticks per render update); log overload and slow simulation rather than silently skipping authoritative steps. Define canonical trace by tick number, not wall time. Reset scenario from exact seed, data revision and input stream. Quantized integer decision state and stable ordering for reproducibility; continuous movement invariants separate. Use explicit unit conventions metres/seconds, map x east/y south -> runtime x/z, vertical Y. No RNG calls tied to render order.

## Mobility contract first

Derive sidewalks and exterior walkable connectors from approved reservations and actual staged geometry; do not interpret the conceptual road graph as pedestrian navigation. Validate clearance, obstacle/proxy exclusion, curb crossing endpoints, lane directions, permitted turns, crossing conflicts and closed boundary ports. The existing 24 m reservations and 7/6.5/7 m travel allocations are reversible layout inputs; exact lane/crosswalk dimensions must be tested, not silently asserted. Exterior destinations refer to stable PL/P/Z IDs plus verified anchors, not interior teleportation. Start with one connected coastal route and one junction fixture, then expand within R01. Use graph A* or Dijkstra with stable tie-breaks; represent disconnected paths explicitly. Compare local avoidance on simple capsules before considering navmesh/crowd dependencies. Never move through buildings or ocean merely to reach a destination.

## C02 AI research ladder

| Candidate | Hypothesis | Comparison |
| --- | --- | --- |
| Finite-state baseline | Explicit travel/wait/dwell/replan states suffice for basic routines | Minimal reference implementation and deterministic traces |
| Utility scoring | Context-sensitive choices improve flexible response without combinatorial state growth | Same available actions, bounded integer scores and stable ties |
| Behavior tree | Hierarchical reactive composition may improve interruptibility/readability | Same tasks; count nodes/evaluations, authoring effort, interruption latency |
| GOAP-style bounded planner | Multi-step goals can outperform reactive policies when prerequisites change | Small fixed action space, search expansion cap; measure failure/latency, no requirement to adopt |
| Lua rule adapter | Data-driven policy changes can preserve shared semantics with acceptable overhead | Existing transactional contract; measured fuel/memory/errors/aggregate tick cost versus Rust |

Start with FSM + deterministic routing; compare utility and behavior-tree variants on identical scenarios, then bounded planner only where a measured multi-step need exists. These are proposed comparison families, not preselected winners or claims of novelty. No external model API/LLM dependency, learning agent or production dialogue needed for M03. Perception records observable local entities/events and last-seen tick; bounded memory and expiration; no omniscient NPC state access. Proposed intent vocabulary: idle, move-to-exterior-anchor, wait, yield, replan, interact-request. Stable identity, schedule/activity, route, current intent, memory and cooldown separate from appearance. No demographic trait used as behavioral predictor. Implement only policies required by the approved scenario; future social/group or persistence complexity remains research rather than current feature obligation.

## Traffic and player

Directed lane graph, vehicle footprint proxy, path-relative position/velocity, deterministic safe following, stop/yield decisions, intersection conflict-zone reservations, crossing occupancy. Compare fixed priority/stop ordering and time-based reservation policies under identical input. Detect starvation/deadlock; bounded replan or safe stop with explicit reason, not teleport. Start with a single sedan prototype; preserve source mesh and distinguish moving proxy from parked static assets. Simple acceleration/braking/steering and collision constraints, no crash/deformation certification. C15 remains independently scoped.

Player input abstraction records normalized movement, look, interaction and driving intent; keyboard/mouse and optional controller map to the same commands. Player and NPC share movement rules and world constraints where applicable. Separate follow camera from diagnostic free camera; don't accidentally treat diagnostic input as approved gameplay. Exact camera and realism choice await owner response. Avoid adding combat, jobs, police, economy or narrative.

## Experimental evidence

Proposed seed fixtures (test-only numeric seed 1/2/3, canonical owner seed separate), fixed 1,200-tick runs and scenario-specific short negative cases. Begin with 1 pedestrian/1 vehicle, then 8/4, 24/12 and 48/24 only while within budget; counts are load probes, not approved population density or guarantee. Compare travel completion, waits, conflicts, route failures, replan/decision counts, per-policy work, starvation, collision/clearance violations, determinism traces, memory and p50/p95 simulation work. Report rendering cadence separately using D13 protocol. Use paired seeds and equal action capabilities; log seed, revision, configuration, target and tick counts. Include blocked path, simultaneous crossing, emergency stop, unreachable destination, policy failure/rollback, repeat/reset, input focus loss and closed ports. Define exact assertions and tests during L1/L2 before integrating. Keep test-only accelerated time separate from gameplay time.

No new external research citations or empirical AI comparisons claimed in this entry plan. Literature and API verification belongs to the C02 comparison work before selecting nontrivial algorithms. No audio, new map or production asset changes.
