# T05 — experimental Lua transaction integration

Use the already tested Lunita 0.1.2 probe as a local Rust dependency. Preserve the standalone mlua and Lunita baseline locks; expose the existing transaction adapter without changing its semantics. Runtime lock adds only the probe's five missing package entries and disambiguates dependency versions; locked Cargo validation pending. No production interpreter decision.

## Fixture and gates

- Startup calls the original shared probe, requires flags=511, including eight shared integer vectors, unavailable io/os/require/load/debug/pcall, bounded fuel, memory, host event count/range and recovery.
- Isolated Bevy entity experimental/lua-transaction has integer component and local X translation in millimetres; no mesh, collision, player control or modification to archived assets. Run nine known steps through the same adapter on actual ECS state. Commit one event after success; staged state/transform unchanged on runtime failure, fuel exhaustion, memory exhaustion, duplicate event, out-of-range event or syntax failure. A successful no-event result is unchanged. Final recovery reaches 44 mm from initial 21 mm, two commits, six rollbacks, one no-op.
- Existing limits: 4096 bytes source, 2 MiB VM memory budget, one event in [-1000,1000], 10,000 fuel normally; separate deliberately larger 100,000,000 fuel memory test isolates the memory gate. These are fixture parameters, not a wall-clock deadline or production sandbox certification. No arbitrary external/user Lua accepted. Separate process/isolation review required before untrusted scripting.
- Native controlled exit and browser capability-marked readiness require completion; verify all phase markers and preserve prior geometry, captures and T09 gates. Existing cache restore prefixes retained, new dependency lock changes exact cache key. No npm or added backend.

Exact-head CI pending. Verify lock resolution, tests, native and both browser execution logs, package size change and notice inventory delta; do not claim deployment clearance. Source changes 23eccba/638316a/53e1a90/2c24401/bdfa514/f9c5d09/16cbd9b/9df4601/7e72aff. Next extract matching transaction phase records and verify outcomes, then record T05 evidence. Remaining independent notice, audio and WebGPU work, final hardware/art QA.
