# Continuation checkpoint — 2026-11-27

Active M01 Asset Laboratory. M00 complete ([record](milestones/M00-foundation/README.md)). Original fictional LA-inspired world, Venice-inspired R01, exact layout open. Story deferred. Public README unchanged.

## Runtime

Pinned Nix Rust/Cargo 1.95.0, Bevy 0.19.1, Cargo.lock and wasm std verified; Bevy 0.20.1 rejected for MSRV. Native compile 46083609473 passed in 6m00s; cache saved. First execution 46084276647 failed due to missing Vulkan ICD, cached rebuild 20.61s. Explicit Mesa lavapipe ICD fixed it: [46084433414](https://github.com/sguzman/open-city-project/actions/runs/46084433414) succeeded, cache restored, rebuild 14.72s, llvmpipe CPU Vulkan, scene created, fixed ticks=120, controlled exit. T02 functional native smoke passed; no pixel or hardware QA. Browser build retry [46084463002](https://github.com/sguzman/open-city-project/actions/runs/46084463002) running at last check, previous attempt failed before compiler due to compgen command; nullglob fix committed. CLI 0.2.130 exact from lock; T03 package and actual browser execution pending. C11-02 and C11-03 remain in progress until target requirements verified. T04–T09 pending. Preserve caches, do not restart active build.

## Assets

Five selected draft families: sedan, fan palm, bench, storefront, sidewalk; no spec-ready or production geometry. C03-01 geometry contract, C04-01 acceptance contract written. Sidewalk revision 02 schema and analytical seam fixture queued CI 46084522266 at last check. Bench revision 02 now includes typed parameters, analytical assembly and three negative fixtures; CI pending. Human placeholder contract and negative fixtures passed 46084195647, integration pending. C05 modular production human schema incomplete. Next: verify browser and specification CI; refine storefront, sedan, palm parameters; implement independent audio ontology and technical fixtures; do not widen M01. D03 era, D04 style, D13 performance open, no final asset approval. No owner action required yet. Dashboard last passed 46084276604; occasional artifact metadata failure on other runs, not owner settings issue.

## Storefront refinement and CI correction

Sidewalk CI 46084522266 failed because tools/ paths are not allowed in readiness evidence. Corrected sidewalk and bench manifests without weakening schema; validator paths documented in family README. Storefront revision 02 added typed provisional bounds, analytical bay partition and aperture checks, three negative cases. New spec CI pending. Browser retry 46084463002 running at last check; native 46084433414 passed as recorded. Next verify all three parameter fixtures and browser result, refine sedan and palm. No production readiness promotion.

## Sedan envelope refinement

Corrected sidewalk/bench/storefront specification CI 46084679298 passed. Native smoke rerun 46084594791 passed. Sedan revision 03 now includes typed synthetic parameter domain, longitudinal partition and nominal tire-envelope checks, four wheel and two axle centers, three negative fixtures. No steering/suspension or mesh tested. New CI pending; browser retry 46084463002 still running at last check. Next verify new CI, refine palm, then audio ontology and technical fixtures. No production readiness promotion.

## Fan palm parameter refinement

Sedan specification CI 46084801293 passed. Palm revision 02 defines typed synthetic study parameters, analytical stem profile and deterministic crown attachment references, three negative fixtures and retained-skirt positive fixture. Five selected M01 families now have formal study parameter contracts; palm CI pending, no spec-ready or production geometry. Browser retry 46084463002 running at last check. Next inspect CI, work on C06 audio ontology and isolated technical fixtures; no widening M01.

## Audio ontology

C06-01 written baseline complete; C06-02 workflow rights evaluation in progress. Eight planned cues, bounded representative soundscape, audio domain model, provenance and validation requirements, schema and negative fixture (unreviewed artifact). No clips, model selection, license clearance or audio execution. CI pending. Native smoke passed; browser retry 46084463002 running and palm CI 46084885845 in progress at last check. Next verify runs and develop isolated technical geometry fixtures; preserve caches. No production readiness promotion.

## Isolated geometry fixture implementation

Palm CI 46084885845 passed, all five study parameter contracts validated. Added dependency-free Rust cube fixture, finite/index/area/edge/volume checks, malformed fixtures and initial domain-separated integer seed function (8 tests). Dedicated Nix CI; no local Rust execution available, CI pending. C03-02, C03-03, M01-04 in progress. Not production modeling. Audio CI 46084954138 and browser 46084463002 still running at last check. Next inspect actual CI, add known seed vectors, original GLB and attachment fixture, verify runtime import separately. No cache resets or changes to existing builds.

## Directional GLB fixture

Audio specification CI 46084954138 passed. Added fixed-layout original GLB export (body, green +Z front, red -X right, normals, materials, indices), deterministic byte/container checks, independent integer seed vectors, translated mating edge test. New geometry CI exports artifact and hash. First geometry CI 46085026618 and browser 46084463002 in progress at initial check; no test or GLB import success claimed. T06/T07 parity still pending. Dashboard 46085026627 failed, previous 46084954244 passed. Next verify fixture CI and browser result, then integrate import using pinned Bevy API. No production modeling.

## WASM package succeeded; browser execution harness

T03 package 46084463002 passed (wasm-bindgen 0.2.130; Cargo debug build 4m09s; WASM 138394030 B, JS 109587 B, total 138504542 B, artifact ZIP 25096777 B; cache saved). Added separate browser execution workflow using exact successful artifact, checksum check, nested URL and software Chrome WebGL with scene/tick log checks. No rebuild or cache changes; browser execution pending. Initial geometry 46085026618 passed eight tests; expanded GLB CI 46085089794 pending at initial check. Specification 46085026656 passed. Next verify browser execution and expanded geometry CI, then integrate GLB import in shared runtime; no production modeling. Large debug WASM package requires later size optimization, not final target budget.

## T06 import integration

Expanded geometry CI 46085089794 passed. First browser execution 46085162380 running at initial check; redundant package 46085162355 was triggered by broad paths, not cancelled. Integrated original GLB export into shared runtime via prepare-fixture script; tagged Bevy 0.19.1 WorldAssetRoot and default coordinate conversion checked, explicit Y half-turn and world position verification added. Native controlled exit now requires import marker; browser package includes GLB and hash. Narrowed workflow triggers to avoid unrelated documentation/runner changes; no Cargo.lock or cache key change. New runtime builds pending; first browser execution still refers to original pre-import package, so must separately test new artifact with import marker. Next verify prior browser execution, new native and WASM results; no visual QA yet.

## Original browser execution passed

T03 baseline [46085162380](https://github.com/sguzman/open-city-project/actions/runs/46085162380) passed: package integrity, Chrome 158.0.8127.36, nested URL, actual scene creation and 120 tick console markers. T01 pin complete (C11-02), T02 passed, T03 baseline WebGL candidate smoke passed; WebGPU separate, hardware/visual QA pending. New native T06 run 46085235229 and WASM packaging 46085235250 in progress at initial check. Browser execution now automatically follows successful main-branch same-repo package run via workflow_run; requires GLB marker if artifact includes directional.glb. If event missed due to workflow update timing, dispatch exact package run manually through connector. No dependency/cache change. Next check new builds and import markers, then T07 integer seed parity. Do not confuse old browser smoke with new GLB acceptance.

## T07 standalone seed parity probe

Native T06 run 46085235229 and WASM package 46085235250 still in progress at initial check; geometry 46085235221 passed. Added separate dependency-free native/wasm rustc build importing exact geometry seed implementation and browser execution of three fixed integer vectors; no Bevy source, lock, or cache change. New CI pending. Browser uses hosted Chrome and static HTTP as prior harness. Next inspect T06 and T07 results, then T04 data reload. No cross-platform physics determinism claim.

## T04 transactional data reload probe

Integrated WASM package 46085235250 passed; automated browser execution 46085328037 and native import 46085235229 running at initial check. T07 seed parity 46085350409 running. Spec and Pages for d0fa6f2 passed. Added isolated strict data parser, atomic validate/commit semantics, persistent native process with valid/invalid edits and binary checksum check. No runtime integration or browser reload yet, no general YAML parser; production YAML contract unchanged. CI pending. Next inspect import, seed and reload evidence, then integrate visible data reload. No cache or active runtime source changes.

## T06 browser import and T07 parity passed

Browser import 46085328037 passed checksum, direction and 120 ticks, automation worked. Native 46085235229 failed because Bevy searched target/debug/assets rather than generated crate assets; compiled and ticked, exit 124 timeout. Set explicit BEVY_ASSET_ROOT to crate root based on tagged file reader API, check file exists; retry only native, preserve cache. T07 seed parity 46085350409 passed, T04 isolated persistent process reload 46085404696 passed. Next verify native retry and implement Bevy-visible reload using tagged custom AssetLoader example, reader and explicit asset requests; avoid unnecessary overlapping builds. No actual visual inspection, hardware performance or production assets.

## T04 Bevy reload integration

Native T06 retry 46085480492 in progress at initial check. Integrated custom Bevy asset loader and shared parser into runtime smoke; native CI modifies generated live asset and requests reload, browser loads staged data via asset server. Update cube transform/material and verify retained state on invalid file; require markers on both. No new dependency/lock changes. New builds pending. Next verify native T06 retry, new native and browser T04 runs, fix observed errors; T05 Lua feasibility research can proceed independently. No actual visual QA or production asset promotion.

## Native GLB and T05 candidate

Native GLB retry 46085480492 passed; both native and browser directional coordinate verification now observed (browser 46085328037). Integrated T04 native 46085572212 and browser package 46085572211 running at initial check. T05 isolated mlua 0.12.3 lua54 vendored candidate: tagged Rust 1.88 and WASI C-runtime/allocator/import/exceptions requirements verified. Added native budget/error probe and lock capture CI. No production Lua dependency; first candidate CI pending, persist resolved lock from logs before subsequent changes. Browser approach remains experimental; pure-Rust alternatives piccolo/lunita if needed. Next inspect T04 and T05 results, persist exact Lua lock, prove hard memory limit separately. No visual QA or cache changes.

## T04 compiler correction

Integrated native 46085572212 and WASM 46085572211 failed at reload.rs:62 E0596, Bevy mutable asset guard binding not declared mut. Corrected mutation binding; retry both targets, no dependency/lock/cache changes. Standalone reload 46085572221 passed. T05 mlua run 46085680519 in progress at last check; do not restart or regenerate lock before capturing result. Next inspect all three runs, persist Lua lock and test budgets, then continue T04/T05. No visual QA or production readiness.

## T05 native Lua success and dependency pin

mlua 0.12.3 native run 46085680519 passed, compile 14.36s, result=43. Exact Cargo.lock captured from CI, persisted; workflow now locked and pipefail with explicit markers. Added independent MemoryError assertion via exponential string growth and fresh VM recovery check. New Lua run pending. T04 retry 46085754868 native and 46085754951 browser in progress at initial check; do not restart. Next verify memory and reload checks; evaluate browser candidate in isolation, prefer no backend or special headers. No production interpreter selected.

## T05 pure-Rust alternative probe

At initial check, Lua memory run 46085824705 and T04 retry native 46085754868/WASM 46085754951 running; standalone reload passed 46085754904. Verified current lunita 0.1.2 docs for raw WASM panic-abort, fuel, and memory API. Added separate native and raw-WASM browser probe for four flags, no imports intended. Local Lua emit stand-in, no host callback or independent memory rejection proof; initial lock/compilation/license review pending. This is candidate comparison, not selecting or replacing mlua. Next verify active runs, capture exact new lock and fix observed failures, test independent resource limits and true host binding. No Bevy changes.

## Integrated T04 and native memory ceiling passed

Native 46085754868 and browser 46085872260 passed actual GLB, data update x_mm=1500 and invalid state retention markers. T04 functional pass, no pixel QA. Locked native mlua 46085824705 passed independent MemoryError and recovery markers. Lunita 46085913295 running at last check. Corrected A09 sidewalk pivot ambiguity with explicit route-surface datum exception (no numeric fixture change); revision 03, still draft. New spec CI pending. Next check Lunita and persist exact lock; continue T05 and T08/T09, deepen G1 family specs. No production assets or final readiness promotion.

## Pure Rust Lua portability passed

Lunita 0.1.2 [46085913295](https://github.com/sguzman/open-city-project/actions/runs/46085913295) passed native test and actual raw browser WASM with empty imports, flags=15. Captured exact Cargo.lock and changed workflow to enforce it. Basic portability only: local Lua stand-in for emit, actual Rust callback, independent memory cap, recovery and licensing pending. Native mlua remains verified baseline. Spec CI 46085984323 running at first check. Next implement equivalent bounded host callback and independent memory failure on Lunita, check license and exact Lua semantics, then decide candidate based on evidence; T08/T09 and family G1 work still open.

## Lunita bounded host parity extension

Spec validation 46085984323 passed. Locked Lunita rerun 46086063893 still running at initial check. Extended raw WASM/native probe with Rust callback, bounded event range/count, typed memory failure under separate high fuel, and fresh VM recovery (flags 127). Direct MIT license verified in versioned docs; transitive licenses and compatibility review pending. New CI pending, no production choice or Bevy changes. Next verify expanded probe and correct observed issues; then T08 package presentation and asset gate work.

## T08 presentation candidate

Lunita expanded 46086128864 and locked baseline 46086063893 running at initial check. Added versioned browser build metadata, responsive lab entry page, loading/error states, raw size and initialization time, checksum coverage and package-specific browser marker. No public deployment or performance claim; new packaging/execution CI pending. Next inspect Lua expanded run and correct observed failures, verify T08 artifact, then evaluate public demo staging and performance. No lock or cache changes.
