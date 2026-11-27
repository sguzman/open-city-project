# Continuation checkpoint — 2026-11-27

Active: M01 Asset Laboratory. M00 closed; [acceptance record](milestones/M00-foundation/README.md) documents all six deliverables. Final M00 CI 46083211833 and Pages 46083211854 succeeded. No creative approvals implied. R01 Venice-inspired fictional coastal region, exact layout open; story deferred.

Current work: isolated runtime smoke fixture in experiments/runtime-smoke, candidate Bevy 0.20.1 pinned in manifest (upstream MSRV 1.97.1). Runtime dependency resolution workflow probes actual pinned Nix compiler and WASM standard library, resolves candidate Cargo.lock and uploads/prints it. New CI pending; no Cargo.lock committed, no compilation or execution yet. This is a reversible T01 candidate, not a production engine selection. No production asset family spec-ready.

Next: retrieve resolution result and actual lock from workflow artifact/logs; verify and commit lock before build. If Nix compiler/wasm target unavailable, choose a pinned Nix-compatible toolchain with explicit target support. Then configure native libraries, build and run T02 with controlled exit and fixed-step proof; T03 browser packaging. Continue source-backed family research independently while CI runs. Preserve cache, no broad cleanup. Latest dashboard and spec CI for new commit pending. README unchanged.

Parallel M01 work: C03-01 shared geometry contract defined in spec/assets/geometry-contract.md. Establishes glTF/Bevy coordinate boundary, assembly and artifact metadata, structural validation and six planned fixtures. Written contract only; actual importer behavior and tests remain pending. Runtime resolution 46083346131 was in progress at last check. No production modeling or new asset readiness claim. Next: check dependency resolution and start source-backed M01 representative family research if still running.

## T01 compatibility decision

Resolution CI 46083346131 succeeded with rustc/Cargo 1.95.0 and WASM_STD_PRESENT. Bevy 0.20.1 requires 1.97.1; do not adopt its candidate lock. Pin Bevy 0.19.1 (upstream manifest MSRV 1.95.0), retaining stable Nix pin. This is a provisional engineering choice, not a successful compile. New dependency resolution pending. Retrieve and commit new lock before build. Geometry contract committed and verified on main; C03-01 written contract complete, importer tests pending. No human action needed.

## Parallel asset study

A06.palm advanced to spec-draft: research-backed fan palm anatomy, source matrix, conceptual SVG, parameters and generator candidates. No readiness claim; age/size correlations, full numeric constraints, art direction and LOD budgets open. C04-05 and M01-06 in progress. Rerun 46083456319 still running at last check; retrieve Bevy 0.19.1 lock when ready. Pages run 46083416334 failed at artifact metadata retrieval again after successful upload; new registry change triggers retry. Investigate repeated artifact metadata issues without assuming user settings are wrong.

## T01 lock and native compilation

Revised resolution run 46083456319 succeeded. Extracted exact 139580-character Cargo.lock from generated lock markers in job 140787517970; Bevy 0.19.1 and root package verified, no ANSI escape sequences. Persisted lock, added Nix runtime shell for native libraries and cache-preserving locked native compilation workflow. CI has not run at commit creation; shell evaluation and compilation are unverified. Next: inspect native compile, fix actual issues, add fixed-step controlled-exit execution, then WASM packaging. No production code or asset readiness claim.

## Sedan study 02

A02.car draft now has three manufacturer dimensional samples, normalized paired measurements, original synthetic envelope, attachment vocabulary, side/plan schematic and generator alternatives. Reference sources linked; no images/brands reused. No production readiness: era/style, detailed body and interfaces, ranges, LOD, tolerances still open. Native compile 46083609473 was running; palm schema validation 46083558517 and dashboard 46083558476 succeeded. Next check native compile, then continue T02 and family readiness research. No README changes.

## Street furniture study

A09.furniture.02 bench advanced to spec-draft: five reviewed public/manufacturer references, original schematic, component ontology, correlated slat parameters, assembly and acceptance plan. No readiness claim. Native build 46083609473 in progress; sedan validation 46083697480 passed. Next: inspect native result, then continue technical feasibility and bounded representative asset research. README unchanged.
