# M03 world state, seed and replay contract V0

Status: approved entry direction; proposed technical contract for L1 implementation. No runtime or parity tests yet. [M03 architecture plan](../../milestones/M03-living-city/architecture-plan.md) and [existing seed implementation](../../experiments/geometry-fixtures/src/lib.rs) constrain this draft.

## Authoritative records

- Scenario identity: schema_version, region_id=R01, immutable content revision (Git commit plus geometry/graph content digest), generator_version, root_seed (unsigned 64-bit encoded decimal string), tick_hz, population recipe, initial state and explicit overrides. Reject unknown versions, duplicate IDs and dangling graph references before allocating simulation state.
- Use stable string IDs independent of ECS allocation order. Examples R01/ped/000001, R01/veh/000001; nonempty ASCII, fixed zero-padded indices; distinct namespaces for player, routes, places, lanes and crossings. Sort by byte order. Entity identity is not mesh identity.
- World state contains tick (u64, decimal string for JSON), agents and vehicles keyed by ID, graph references, integer mm positions/speeds and route progress, active intents, occupancy/reservations, schedules and bounded memory. Store previous state only for presentation interpolation. Source geometry never regenerated from population seed.
- Simulation clock starts at tick zero; proposed 20 Hz fixed steps, 5 Hz routine decisions on ticks divisible by four; use integer tick counters for dwell/cooldown, not renderer time. Carry integer remainder explicitly when integrating non-divisible speeds. Distinguish real-time accumulator and accelerated harness; overload cap four ticks per render is provisional, never drop authoritative steps silently.
- Input records include target tick, actor ID, sequence, normalized signed integer axes and enumerated action; no raw wall-clock or device state in trace. Consume ordered valid commands once, reject duplicates/stale/out-of-range, neutral input on focus loss, explicit safe fallback on policy error. Commands from one tick read same pre-tick snapshot; arbitration and commit happen once in deterministic ID order where priorities tie.
- Trace canonical state as ordered arrays and integer decimal strings, UTF-8, stable field order, no floats or unordered-map serialization. Compare exact bytes and digest for discrete fixture; continuous rendered positions have separate tolerance tests. Record revision, seed, scenario, tick count, target and policy version. No cross-version replay compatibility implied.

## Seed derivation

Reuse existing seed_v1(root, domain, id), FNV-1a64 with OCP-SEED-V1 prefix, little-endian root and length-prefixed UTF-8 domain/ID. Existing T07 verified three integer vectors; no claim of collision resistance or physics parity. Version domain strings (population/v1, routine/v1, traffic/v1), stable ID plus purpose/draw index; derive each draw independently, no shared mutable global RNG or render-order dependence. For bounded uniform integer range use rejection sampling over u64 with explicit attempt index and integer arithmetic; reject zero bound, cap attempts with explicit error, no modulo bias or floating-point draws in authoritative initialization. Keep root seed 1 for canonical development fixture, 2 and 3 for alternate fixtures. Root seed and generator version do not alter map geometry. No secret/security RNG claim.

## L1 acceptance tests (planned)

Identical inputs -> identical initial state and trace in native Rust and actual browser WASM; different seed changes at least one non-geographic choice in a defined test population; adding unrelated IDs or changing entity iteration order must not change existing independent draws. Preserve original map digest across seeds. Negative cases: invalid version, malformed seed, duplicate stable ID, dangling anchor, duplicate or stale commands, out-of-range axes, arithmetic overflow, missing route, failed policy transaction and reset/replay mismatch. Define fixed golden vectors for new domains from independent reference and test Rust; no pass until executed. Run small headless fixture first using existing Nix toolchain and no additional engine dependency. Persist actual trace checks before ECS integration. Durable gameplay save migration and continuous physics parity not in scope.

## Bounded implementation progression

Initial seed, transaction and isolated route probes have passed native/browser parity (see [living-state evidence](../../experiments/living-state/README.md)). Integrated typed scenario V0 now reuses shared validation and route logic; one actor per physical corridor is a fixture restriction, not a traffic capacity rule. Forward throttle only, seeded nominal speeds, integer speed quantization and no input movement on missing commands are reversible test choices. External JSON schema, general graph topology and policy/perception transactions remain pending. Integrated CI pending.

Integrated typed fixture passed 31 native tests and byte-identical browser traces for three seeds; see evidence above. External JSON contract remains pending, as do general occupancy, policy and perception transactions. Do not mark L1 complete solely from the synthetic typed fixture.

The bounded external scenario fixture now has a Draft 2020-12 schema and offline graph-aware canonical JSON compiler; CI pending. Runtime JSON loading, external command logs and general save serialization remain separate. The schema alone cannot enforce u64 upper bound or graph relationships; compiler does.
