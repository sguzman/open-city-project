# T04 — Data reload feasibility

Isolated dependency-free Rust probe, strict three-line synthetic fixture format (not production YAML). Validate version, field order, millimetre bounds, RGB channels and absence of unexpected fields. Parse then commit; invalid input preserves last valid state. CI builds once, edits data while the same process is running, checks updated and retained states, and verifies binary checksum. No engine-visible change or browser reload yet; those are T04 integration requirements after active GLB builds. Production data remains YAML/JSON Schema per architecture; this fixture isolates transactional reload without adding a parser dependency. CI pending.

Native transactional process probe [46085404696](https://github.com/sguzman/open-city-project/actions/runs/46085404696) passed. Actual Bevy scene updates and browser data reload remain pending.

Bevy integration candidate: custom asset loader using pinned tagged example, shared parser, cube position/color updates, last valid state retention. Native automated fixture edits generated live file and calls AssetServer::reload; browser explicitly fetches staged immutable assets. Both require application-state markers; no pixel comparison. Existing native GLB retry 46085480492 running; new builds pending. Native interactive launch uses staged assets rather than altering files. No production format change.

Integrated native 46085572212 and WASM 46085572211 builds both failed with E0596 at the same material mutation site (Bevy's mutable asset guard requires a mutable binding). Corrected only the mutation binding, leaving the invalid-state inspection read-only. Retry pending. Standalone reload 46085572221 passed again.

Integrated T04 passed both targets: native 46085754868 and browser 46085872260. Actual log markers confirm phase 1 x_mm=1500, rejected invalid data retaining transform/material, and GLB direction verification. Browser uses staged fetch rather than editing a remote file. Pixel/visual QA remains pending.
