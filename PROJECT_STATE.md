# Continuation checkpoint — 2026-11-27

Active: M01 Asset Laboratory. M00 closed ([record](milestones/M00-foundation/README.md)); original fictional LA-inspired world and R01 Venice-inspired theme approved, exact map layout and further regions open. Story deferred. Repository hygiene per CONTRIBUTING.md; public README unchanged.

## Runtime

T01 candidate Bevy 0.19.1 pinned against verified Nix Rust/Cargo 1.95.0 with WASM std present. Candidate 0.20.1 rejected due to MSRV. Resolution [46083456319](https://github.com/sguzman/open-city-project/actions/runs/46083456319) succeeded; exact Cargo.lock persisted in d3862ade544d1ae04964d5908567da1e55fa8b63. Native compile [46083609473](https://github.com/sguzman/open-city-project/actions/runs/46083609473) running at last check; no native compilation/execution or browser build verified. Nix runtime shell and cache-preserving workflow added. Do not restart a running build or delete caches. Next on completion: inspect actual result; add controlled-exit/fixed-step T02 and browser T03. T04–T09 remain pending.

## Asset program

C03-01 shared geometry contract written; C04-01 baseline acceptance contract now written (12 check IDs, three distinct gates, inspection requirements). No actual asset validator yet. Three family branches spec-draft: A02.car (sedan measurements and schematic), A06.palm (fan palm anatomy), A09.furniture (bench assembly). No branch spec-ready or production geometry implemented. Proposed bounded M01 selection in milestones/M01-asset-laboratory/representatives.md: sedan, fan palm, bench, storefront, sidewalk slab, plus human placeholder and technical fixtures. Scope is provisional; D03 era, D04 style, D13 performance and other applicable creative decisions remain open. No mandate to model all 238 candidates. Next parallel work: storefront and sidewalk research, then deepen selected family contracts rather than widen scope.

## Verification

M00 final CI and dashboard passed. Latest completed spec CI [46083831107](https://github.com/sguzman/open-city-project/actions/runs/46083831107) and Pages [46083831072](https://github.com/sguzman/open-city-project/actions/runs/46083831072) passed, covering bench draft. New acceptance and representative documents not yet CI-verified; proposed IDs checked against catalog. Prior transient Pages artifact errors recovered. No human action required until applicable creative gates or consolidated QA.

## Storefront study

A08.commercial.01 spec-draft: four public reference sources, original elevation/plan, typed study parameters, checked facade width partition, component ontology and construction alternatives. No readiness claim; regional samples, interfaces, art and interior choices remain open. Previous spec CI 46083932869 and Pages 46083932759 passed. Native compile 46083609473 still running at last check; do not restart. Next: verify native compile and research sidewalk slab, then deepen selected family constraints. Public README unchanged.

## Sidewalk study

A09.road.04 spec-draft: public sidewalk reference matrix, synthetic module parameters, original plan and cross-section, edge assembly contract, collision continuity and validation design. Five of five proposed M01 representative branches now have draft manifests; zero spec-ready. Next deepen selected contracts rather than add families; human placeholder and audio separate. Native compile 46083609473 still running at last check; storefront CI pending and Pages 46084030497 failed (cause not yet checked). New registry change triggers redeployment. README unchanged.

## Human scale fixture

P-HUMAN-01 specification, original SVG, JSON Schema and relational validation with two negative fixtures added. Preliminary modular human ontology outlined; no production body/rig. C05-01, C05-02 and M01-03 in progress, not complete. Five representative production branches remain spec-draft. Native compile 46083609473 still running; latest sidewalk Pages deployment 46084113875 succeeded, specification CI pending at last check. Next: verify runtime and new specification checks; implement controlled native smoke after current build completes, and refine representative constraints. README unchanged.

## Native compilation passed

Run 46083609473 completed successfully, Cargo locked build 6m00s, 229M unoptimized executable, native cache saved. Updated smoke source with 60 Hz fixed-step counter, --smoke-exit after 120 ticks, and CI Xvfb/software Vulkan execution with timeout and required markers. C11-03 in progress; new execution path not yet verified. Native cache key retained. Latest human spec CI pending at initial check; dashboard attempt failed again; next registry update retries. Next check execution and actual errors, prepare WASM build separately, resume asset parameter refinements. No production geometry or visual QA.

## T03 browser packaging

Pinned WASM dependency version 0.2.130 extracted from committed Cargo.lock. Added separate browser packaging workflow and static relative-path shell under experiments/browser-package; CLI installed with exact version and --locked in existing Nix runtime shell, cached separately. Native build workflow and source unchanged, no restart. Browser CLI compatibility, wasm compile, packaging and execution all pending. Native execution 46084276647 still in progress at last check; dashboard 46084276604 succeeded. Next inspect both actual CI results and fix failures, then run browser under nested path. Resume selected parameter contracts independently. README unchanged.

## Native execution failure and fix

CI 46084276647: cache restored, locked rebuild 20.61s; graphical execution failed before scene initialization (Vulkan loader found no drivers, exit 101). Nix Mesa package provides Vulkan ICD files; runtime shell now exposes its exact store path, CI locates exactly one lavapipe manifest and explicitly sets VK_DRIVER_FILES and VK_ICD_FILENAMES. No game source or lock changed; native cache key retained. Browser CI 46084349857 running; unchanged source and lock, no need to restart. New native run pending; inspect actual logs. Sidebar parameter refinement next independent task. Dashboard and specification CI for c32e525 passed.

Browser CI 46084349857 failed before CLI installation/compilation because `compgen` unavailable in shell. Replace with nullglob array check, trigger browser-only rerun. Native retry 46084433414 queued at last check. No asset parameter refinement in this iteration because both runtime failures were actionable; next resume sidebar parameter validation while retries run.

## Sidewalk parameter refinement

Draft 02: JSON Schema for provisional study ranges; jq relational joint constraint and analytical edge matching for four modules, with excessive-slope and inconsistent-joint negative fixtures. No generated geometry or collision tested; CI pending. Native retry 46084433414 and browser retry 46084463002 running at initial check; dependency resolution 46084433436 passed. Next verify those actual results and refine bench parameters. No production readiness promotion.
