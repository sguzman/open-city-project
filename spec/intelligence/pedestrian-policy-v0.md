# C02 — Pedestrian behavior contract V0

Status: bounded technical draft; implementation and experiments pending. Applies to M03 R01 isolated pedestrian corridor, not production NPC intelligence. [World state](../simulation/world-state-v0.md), [mobility](../world/regions/R01/schematics/mobility-v0.md) and [M03 plan](../../milestones/M03-living-city/architecture-plan.md) govern authority and scope.

## Policy interface

Rust host constructs immutable per-actor observation from pre-tick state, calls a deterministic policy on decision ticks (5 Hz, every fourth 20 Hz tick) or explicit bounded interruption, validates the proposed intent, arbitrates movement and commits once. Rendering and appearance cannot affect decisions. Stable actor ID, tick, route revision, current directed edge/progress, remaining distance, arrival flag, schedule activity, local blocked flag and last seen local event constitute the first observation. Do not expose omniscient world state or use demographic/appearance attributes as behavioral predictors. For the first fixture blocked is an injected test input, not actual sensor or collision detection.

Policy state: goal endpoint, travel direction, phase (travel/wait/dwell/replan), dwell deadline, last observation tick, optional blocked-since tick, current intent and monotonically increasing sequence. Bound memory to one obstruction record in this fixture; expire on a configurable finite horizon. No persistent guest globals. Policy result is typed intent plus proposed next policy state and diagnostic work count. Invalid intent, malformed policy result or budget violation discards staged policy changes and emits safe hold; authoritative tick can progress after host records the failure. Test no partial update. Reuse existing transactional world validation rather than mutate route state from policy. Commands for all actors are resolved against the same pre-tick snapshot.

## Initial finite-state baseline

| State | Condition | Intent / next state |
| --- | --- | --- |
| Travel | Path available, not at endpoint | Move forward at seeded nominal walking speed |
| Travel | Local obstruction | Hold / wait; record blocked-since |
| Travel | Endpoint reached | Hold / dwell, choose fixed seeded dwell ticks |
| Wait | Path clear | Resume travel at next decision |
| Wait | Block persists beyond timeout | Hold / replan request; no teleport |
| Replan | Alternative validated route available | Host may bind valid route; resume travel |
| Replan | No alternative | Hold with explicit unreachable reason |
| Dwell | Deadline elapsed | Request reverse pedestrian edge at shared endpoint; host validates position continuity |
| Any | Invalid observation/intent, policy failure | Hold; rollback proposed policy state |

First fixture is west sidewalk, endpoint anchors only; no real PL destination, intersection, multi-agent avoidance or interior. A reverse walking edge may be selected only at the exact common endpoint. Never reverse a vehicle lane implicitly. Stop during dwell and blocked conditions; hold every tick while host detects obstruction even between policy evaluations. Keep current action between decisions only if host safety gate allows. Dwell and wait use tick numbers, not wall time. Proposed dwell 20–60 ticks and replan timeout 80 ticks are reversible fixture parameters. Movement and endpoint clamp reuse verified route primitives; no new locomotion model.

## Comparable experimental protocol

Define same observation, intent vocabulary, fixed scenarios, seeds 1/2/3, 1200 ticks and host validation for each candidate. Start with deterministic FSM; next compare integer utility policy, then behavior tree and bounded planner only if a meaningful multi-step task exists. Lua adapter is a separate execution comparison of equivalent rules, not a different behavioral capability. Candidate outputs need not match unless the policies are intended to be equivalent. Measure completed goals, blocked hold violations, endpoint continuity, reaction latency ticks, dwell duration, repeated route failures, decision count and explicit policy evaluation work. Runtime timing and memory are distinct measurements, report target and build. No claims about real-world AI sophistication or performance before tests.

Required cases: nominal round trip with seeded dwell; temporary blockage and recovery; persistent blockage and explicit unreachable result; invalid observation or command rollback; identical seed/reset trace and stable order; missing input and host safety override; reverse only at endpoint; vehicle direction restriction. Initial actor count one, later expand only after physical occupancy contracts. C02-01 remains in progress until reviewed contract and tests; C02-03 harness and M03-01 remain pending actual implementation. No production dialogue, LLM, combat, detailed humans or audio.

## Baseline and comparison progression

Initial isolated FSM passed four cases across three seeds, 2400 ticks per case; see [CI evidence](../../experiments/living-state/README.md). Paired utility equivalence control adds long blockage/recovery and shared host full-state comparison. This deliberately tests semantic parity rather than choosing a production AI architecture; alternative routes, full observation validation and general policy integration remain pending. Explicit unreachable diagnostic is currently represented by Replan phase in the isolated fixture, not a general error/event schema.


## N04 traversal evidence and destination policy

[CI 47842077158](https://github.com/sguzman/open-city-project/actions/runs/47842077158) at bf294fdcfad07fb73aee858abc30406a8a98a129: 44 native tests passed; exact browser/native traces 623907/625019/622779 bytes (1871705 total). Traversal results per seed: speed 1137/1355/1029 mm/s; arrival ticks 1856/1720/1945; hold ticks 296/409/222. All complete 88600 mm, acquire/release once and complete 72000 mm fallback. Logs inspected. New goal policy prefers east endpoint, selects local fallback if unreachable, replans only at safe unreserved nodes, retries unreachable on 5 Hz cadence with transition-count diagnostic, and preserves distance/position. Five cases x three seeds: open, closed initially, closed mid-travel, both goals unreachable, recovery after reopening. Reject unsafe interior spawn without reservation and invalid commands. CI pending; single walker, injected closures, no general multi-agent conflict resolution, real PL destinations or rendering.
