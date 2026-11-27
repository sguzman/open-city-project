# Continuation checkpoint — 2026-11-27

Active: M01 Asset Laboratory. M00 closed; [acceptance record](milestones/M00-foundation/README.md) documents all six deliverables. Final M00 CI 46083211833 and Pages 46083211854 succeeded. No creative approvals implied. R01 Venice-inspired fictional coastal region, exact layout open; story deferred.

Current work: isolated runtime smoke fixture in experiments/runtime-smoke, candidate Bevy 0.20.1 pinned in manifest (upstream MSRV 1.97.1). Runtime dependency resolution workflow probes actual pinned Nix compiler and WASM standard library, resolves candidate Cargo.lock and uploads/prints it. New CI pending; no Cargo.lock committed, no compilation or execution yet. This is a reversible T01 candidate, not a production engine selection. No production asset family spec-ready.

Next: retrieve resolution result and actual lock from workflow artifact/logs; verify and commit lock before build. If Nix compiler/wasm target unavailable, choose a pinned Nix-compatible toolchain with explicit target support. Then configure native libraries, build and run T02 with controlled exit and fixed-step proof; T03 browser packaging. Continue source-backed family research independently while CI runs. Preserve cache, no broad cleanup. Latest dashboard and spec CI for new commit pending. README unchanged.
