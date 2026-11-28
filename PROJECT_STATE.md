# Continuation checkpoint — 2026-11-28 UTC

Active: M01 Asset laboratory. M00 complete ([record](milestones/M00-foundation/README.md)). Fictional LA-inspired world, Venice-inspired R01; exact layout open, story deferred. Public README stable. Owner-approved Rust/Bevy candidate, Lua, Nix, YAML, WGSL/glTF, native and WASM; no npm. Keep caches; use CI, never clear owner caches. No production asset before family G1 review. Earlier checkpoints and failure chronology preserved in Git history (previous checkpoint at 52e7ca0bde40210b68b5e229d11e471441fe1f6e).

## Runtime evidence

| Spike | Current evidence / remaining |
| --- | --- |
| T01 | Rust/Cargo 1.95.0, Bevy 0.19.1 (0.20.1 MSRV rejected), flake.lock and Cargo.lock, wasm std, bindgen 0.2.130; 46084463002 passed |
| T02 | Native software Vulkan smoke 46084433414; 120 fixed ticks, controlled exit, warm rebuild 14.72s; explicit Nix lavapipe ICD |
| T03 | Browser actual WebGL candidate smoke 46085162380, nested static path; software Chrome; WebGPU separate pending |
| T04 | Native 46085754868 and browser 46085872260 passed actual data apply/invalid retention; native live file reload, browser staged fetch. No pixel QA |
| T05 | mlua 0.12.3 native 46085824705 passed independent MemoryError and recovery; exact lock committed. Browser requires WASI/allocator/exceptions. Lunita 0.1.2 raw browser and native flags=15 passed 46085913295, exact lock committed. Expanded Rust callback/range/count/memory/recovery flags=127 passed 46086128864; locked baseline 46086063893 passed. Added eight shared integer semantics vectors and separate locked license inventory; mlua shared vectors 46086349701 passed; license inventory 46086349706 passed, exact declarations persisted; Lunita vectors 46086349748 passed native/browser; preferred experimental shared candidate, production integration and notice review pending. Direct MIT license, transitive review pending. No production interpreter selected |
| T06 | Geometry fixture 46085089794, native 46085480492 and browser 46085328037 passed directional GLB import; explicit native BEVY_ASSET_ROOT and Y half-turn; actual transforms, not visual/material acceptance |
| T07 | Integer seed parity native/browser 46085350409 passed; FNV-1a64 versioned domain-separated three vectors; not physics determinism |
| T08 | Versioned metadata, page loading/error states, initialization time marker added 52e7ca0; package run 46086188671 passed; browser execution 46086286885 passed metadata checksum and initialization 3037 ms; compressed artifact 25174570 bytes (15239171893). Auto execution follows successful exact package. Public deployment not yet done |
| T09 | Initial native cold compile 6m00s 46083609473; warm edit 14.72s; browser debug package 138394030 bytes WASM, ZIP 25096777 bytes in 46084463002. Size-optimized package 46086519246 running at initial check; systematic measurement and hardware QA pending |

Runtime source in experiments/runtime-smoke; browser-package scripts; independent geometry-fixtures, seed-parity, data-reload, lua-parity and lunita-probe. Preserve locks. Native runtime and browser builds use separate cache keys. Browser execution checks artifact checksum and runtime markers; no browser/backend/special-header requirement demonstrated for baseline static package. No public playable city, no pixel QA, hardware benchmarks or WebGPU verification.

## Asset work

Five selected draft representatives only: A02.car.01 sedan, A06.palm.01 fan palm, A09.furniture.02 bench, A08.commercial.01 storefront, A09.road.04 sidewalk. All formal study parameter contracts passed; spec CI 46085984323 passed after route-surface datum clarification. Sidewalk construction/assembly contract passed spec CI 46086273526. Bench construction/interface contract passed spec CI 46086444485; storefront construction/interface contract passed 46086592001; sedan specification 46086666073 passed; palm construction CI 46086742080 passed; fan palm construction/interface contract now drafted, all five manufacturing drafts present, no production geometry. Palm elliptical-sector analytic profile now resolves span/opening/central reach, updates conservative crown bound; new specification CI 46086834357 passed; bench frame/backrest typed study 46086980082 passed; derived rear rail extensions now close nominal attachment path, attachment CI 46087045826 passed; storefront section and aperture refinement CI 46087125676 passed; sedan seven-station/static wheel exclusion CI 46087212040 passed; palm petiole arc/taper and bounded blade deformation CI 46087294402 passed; sidewalk source recheck and bounded topology/tolerance design CI 46087488207 passed; bench five-source recheck CI 46087571478 running at initial check; separate lower-back variant, dimensional comparison and unchanged interface tests added, CI pending; consolidated five-family G1 gap review at milestones/M01-asset-laboratory/readiness-review.md; all five remain spec-draft. Human P-HUMAN-01 capsule spec/negative tests passed 46084195647; integration pending. C06 audio ontology and eight planned cues passed 46084954138; no audio assets/model/license clearance. C03 geometry technical fixtures passed, G1 family contracts incomplete. Evidence regex restricts manifest paths to spec/campaigns/tests, tools paths documented in README. Final era, appearance, performance and local reference sampling remain open. No G1 approval or production modeling.

## Next action

1. Standalone Lua transactional staging/rollback flags=511 passed CI 46086900916; integrate with Bevy only after active optimized build completes, preserve mlua baseline and review notices before redistribution.
2. Verify optimized browser package and automatic browser execution, compare sizes, then stage exact verified artifact without replacing dashboard; T08 baseline passed.
3. Continue G1 gap review: sidewalk source facts and bounded tolerance design documented; parameter-driven schematic and creative review remain. Bench lower-back comparison added; verify CI and prepare parameter-driven schematics; no automatic promotion. Integrate human placeholder, audio study, WebGPU and T09 measurement as independent work permits.
4. Consolidate QA only after acceptance gates; no human action presently required.

Dashboard last verified 46085297394; current registry still marks M01 in progress. Do not promote runtime/milestone tasks prematurely.
