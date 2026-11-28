# LUT-free renderer experiment — redistribution risk reduction

**Status:** separate feasibility branch, not a production or art-direction decision. Baseline PR #16 remains immutable; notice review PR #17 is independent. The original artifact embeds three tone-mapping and two SMAA lookup textures. Some material-specific provenance remains unresolved. Rather than infer grants, test omission of all five optional LUTs.

## Exact change

Bevy v0.19.1 [root manifest](https://github.com/bevyengine/bevy/blob/v0.19.1/Cargo.toml) expands the current `3d` feature into default_app, default_platform, 3d_bevy_render, scene and picking. Expand 3d_bevy_render and 3d_api to their exact member features except smaa_luts and tonemapping_luts; preserve ui_bevy_render, ktx2, zstd_rust, default font, all existing GLB/scene/render/input APIs. No dependency version changes intended. Preserve the existing lock if accepted by Cargo --locked; otherwise inspect and regenerate only required changes before acceptance. Bevy's [Tonemapping](https://github.com/bevyengine/bevy/blob/v0.19.1/crates/bevy_core_pipeline/src/tonemapping/mod.rs) default TonyMcMapface requires a LUT. Explicitly set ReinhardLuminance on the diagnostic camera as a reversible non-LUT candidate (not color equivalence or final grading). No changes to geometry, materials, lights, Lua, camera pose or existing inspection sequence.

## Acceptance

- Native and browser exact-head full smoke and regression gates pass, including all nine Lua phases; verify actual camera transform selection log, no missing-LUT warnings/errors.
- Locked wasm target-filtered metadata shows neither smaa_luts nor tonemapping_luts enabled in relevant Bevy crates; other expected features remain.
- Verify selected original baseline archive digest and inner checksums; compare exact original five LUT slices with candidate WASM; none may match contiguously. Verify a positive control using the original Fira Mono font bytes, document limitations (transformed/fragmented material not ruled out by byte scan).
- Compare actual captures for same camera/asset/view, note color differences and preserve baseline; no final aesthetic acceptance without owner QA.
- Refresh exact candidate dependency/material notices and original license attribution. constgebra and other independently unresolved terms remain release gates. Do not deploy or relabel baseline as cleared. If regression fails, retain baseline and investigate without changing approved scope.

Original exact package PR #16 run 46173990912 artifact 15275251848 SHA256 6adcef699cff2a239e31e8f286a350139251c90d1484d3b83630be193eca5cbe; source 2214b5169f8494281d0eb10c5d5d548682ae619d, build checkout 809b85a55733a2b9c82fa630e05022804f3f2daa. Baseline WASM 78248841 bytes. All five original lookup textures and one font previously found by exact hashes; review record on PR #17. This spike intentionally does not choose production tonemapping or claim visual parity.
