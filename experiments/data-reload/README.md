# T04 — Data reload feasibility

Isolated dependency-free Rust probe, strict three-line synthetic fixture format (not production YAML). Validate version, field order, millimetre bounds, RGB channels and absence of unexpected fields. Parse then commit; invalid input preserves last valid state. CI builds once, edits data while the same process is running, checks updated and retained states, and verifies binary checksum. No engine-visible change or browser reload yet; those are T04 integration requirements after active GLB builds. Production data remains YAML/JSON Schema per architecture; this fixture isolates transactional reload without adding a parser dependency. CI pending.

Native transactional process probe [46085404696](https://github.com/sguzman/open-city-project/actions/runs/46085404696) passed. Actual Bevy scene updates and browser data reload remain pending.
