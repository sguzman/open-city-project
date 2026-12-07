# L1 — Discrete living-state parity probe

First narrow implementation of [world state V0](../../spec/simulation/world-state-v0.md). Three synthetic actors, domain-separated draws, stable ID order and 20 Hz integer tick trace, with 5 Hz synthetic phase updates. No actual world geometry, routing, NPC behavior, player inputs or ECS integration. Three independent FNV seed vectors derived in agent JavaScript: ab7ee60b9ea02792, 3b565acc464e40a5, a2a1c98895714f8e. Native tests include invalid IDs, duplicate IDs, zero bound, over-budget ticks, reset, order independence, unrelated actor insertion and cadence. Compare every UTF-8 byte of three 1,200-tick traces in real browser WASM against native output. Trace is a probe-specific CSV text format, not the final serialized world-state schema. No dependency changes. Run through pinned Nix runtime shell and build.sh; CI performs actual browser execution. CI pending; no pass claimed. Remaining L1: scenario schema, map digest, graph validation, input and intent transactions, authoritative state transition and replay contract. Independent RD01 geometry study next while CI runs.

## Exact-head parity result

[CI 47729508108](https://github.com/sguzman/open-city-project/actions/runs/47729508108), job 146335399800, succeeded at af4e566b4e73124cad8ea980811e4da8ee861bdd. Job logs inspected: 16 native tests passed (including imported geometry tests), actual Chromium matched native UTF-8 traces for seeds 1,2,3: 92,794 / 93,995 / 91,593 bytes; total 278,382. Synthetic fixture only; no full state schema, physical simulation or input transactions. No independent artifact byte audit claimed.

## Input transaction and route-bound increment

Input CI [47731711687](https://github.com/sguzman/open-city-project/actions/runs/47731711687) passed at fa93d573112781bb653ef0be42001ba68658b9b9: 22 tests, exact browser/native trace bytes 95,516 / 96,717 / 94,315. Logs verified, no independent archive download claimed. Next increment regenerates RD01 graph with verified analytical validator, checks exact expected SHA256, compiles six directed edges into Rust and includes digest in traces. Two actors on separate straight paths, integer progress and retained remainder, endpoint clamp, invalid route/mode/speed tests. No dynamic collision, junction, NPC policy, input-to-route integration, stopping dynamics or ECS yet. New CI pending. Graph regenerated from matching source, not downloaded artifact. Existing phase and input fixtures preserved.

## Route-bound verification and integrated world fixture

[CI 47732093152](https://github.com/sguzman/open-city-project/actions/runs/47732093152) passed at 417e14245bf7e018884e6edff73431c9164c8d89: 26 native tests; browser/native exact trace bytes 135,679 / 136,880 / 134,478, total 407,037. Logs inspected; graph regeneration and pinned SHA gate passed as part of the build; no independently downloaded archive claimed. New increment shares input-batch validation and directed Traveller implementation in a versioned world fixture: fixed source revision/graph digest, canonical u64 seed string, stable IDs, seeded speed caps, atomic forward-only throttle commands, missing-input neutrality, and one actor per disjoint corridor. Three 1,200-tick integrated traces, including rejected tick-60 command and neutral tick 61, appended to existing probes. Strict scenario/route/sequence tests written; CI not yet executed. This is a typed bounded scenario fixture, not the full external JSON schema, map collision model, live device input, AI policy or ECS integration. No new dependencies.

## Integrated world-state verification

[CI 47735422261](https://github.com/sguzman/open-city-project/actions/runs/47735422261) passed at ecef4e192b9be6ee912a53494b6cba240791874e: 31 native tests; exact browser/native bytes 293,872 / 295,000 / 292,662 (881,534 total). Job logs inspected. [Specification validation 47735422459](https://github.com/sguzman/open-city-project/actions/runs/47735422459) passed. Typed scenario identity, seed canonicality, mode/corridor validation, command ordering, rollback and neutral missing input are bounded verified tests. External JSON parser/schema, general graph and full L1 acceptance remain open; no independent archive inspection, production simulation or ECS claimed. Next C02 pedestrian contract and FSM fixture may proceed independently while scenario serialization is completed.

## External scenario authoring increment

Canonical JSON fixture and Draft 2020-12 schema added. Offline Node compiler checks exact keys, identity, canonical u64 seed, route/mode and corridor exclusivity, rejects noncanonical raw JSON (including duplicate members), emits Rust constants for native/WASM, and runs seven semantic negative cases. Existing three-seed replay uses compiled actors with alternate seed overrides. This is a bounded build-time adapter, not arbitrary runtime JSON ingestion; schema document is not independently validated by a JSON Schema engine in this increment. CI pending.

## Scenario compilation evidence and pedestrian baseline

[CI 47735886676](https://github.com/sguzman/open-city-project/actions/runs/47735886676) passed at 886323e3be0472a7995582461a53656e1f9e88b3: canonical scenario SHA256 e5c18e246622e29b244acffbd1035e71dd6177c86a498d919f7809a116e768a1, seven semantic negatives, 31 native tests and identical previous traces (881534 bytes). Specification CI 47735886597 passed; schema engine coverage for new schema not separately established. New isolated FSM fixture uses shared directed route primitives, seeded walking speed/dwell, decisions every four ticks, host obstruction hold, timeout to replan, endpoint-only reversal and injected invalid-intent rollback. Four 2400-tick scenarios per seed (extended from 1200 to allow round trip at minimum speed). No physical sensor, multi-agent avoidance, alternative routing, general world integration or timing benchmark. CI pending. Existing input/world fixtures unchanged.

## FSM verification and utility equivalence control

[CI 47736477484](https://github.com/sguzman/open-city-project/actions/runs/47736477484) passed at 837f115a475f5ac0ab7bed76b1019f7ac2702383: 35 native tests and browser/native exact trace bytes 622061 / 623173 / 620933 (1866167 total). Four cases across three seeds passed (28800 pedestrian ticks); dashboard and specification checks also passed. New paired FSM/utility control evaluates five cases per seed, 2400 ticks each, checks full state equality each tick and emits summary counters. The fifth case checks recovery after replan timeout. See [research note](../../campaigns/C02-intelligence/policy-comparison-v0.md). No performance or behavioral superiority claim. Pending CI.

## Utility control verification and behavior tree

CI 47737444112 passed 36 tests, 15 paired scenarios, 36000 ticks per selector, exact browser/native 1869119 bytes. See [comparison evidence](../../campaigns/C02-intelligence/policy-comparison-v0.md). Added reactive behavior-tree selector/sequence traversal and paired full-state check with FSM and utility. Build emits 15 case summaries into CI log and artifact. Tests pending. No runtime timing or production choice.


## Three-selector result

CI [47737841274](https://github.com/sguzman/open-city-project/actions/runs/47737841274) at dc0f60edde3abc2745cded4510a97d4b76744d64 passed 36 native tests and all 15 three-selector cases (36000 ticks per selector). Exact browser/native lengths 623254 / 624366 / 622126 = 1869746 bytes. All seed rows had the same case metrics:
Full case metrics in C02 comparison note. N04 analytical candidate build pending.
