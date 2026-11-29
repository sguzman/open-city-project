# M01 — Asset laboratory

Status: bounded technical feasibility passed; owner QA and release gates remain open. First consolidated inspection laboratory; native and WASM.

The laboratory is an inspection scene, not the R01 production map. It must exercise representative assets selected from the R01 place requirements and keep placeholder humans explicitly labeled. No obligation to build all taxonomy leaves. T01 begins with the [runtime smoke fixture](../../experiments/runtime-smoke/README.md). See the [proposed bounded representative set](representatives.md); applicable creative decisions and readiness are still required; the asset family manifest must be spec-ready before any production generator. Isolated primitive smoke tests are exempt, labeled as feasibility only.

## Evidence gates

| Gate | Evidence |
| --- | --- |
| Runtime | C11 T01–T09 evidence, native build and execution, browser execution, target limitations |
| Asset specifications | Selected IDs, rights-reviewed references, ontology, dimensioned diagrams, parameter/generator contracts, validated readiness manifests |
| Asset outputs | Generator revision and seed, GLB/material files, structural checks, provenance, deterministic fixture evidence |
| Human placeholder | Clearly labeled inspectable placeholder with scale and basic interaction contract |
| Inspection | Camera, scale references, asset labels, variant controls as applicable; visual comparisons and documented budgets |
| Release | Commit-linked native artifact, browser URL, package hash/size, CI evidence, known issues |
| Owner QA | One consolidated checklist covering appearance, proportions, controls and browser/native experience; record explicit outcome |

A passing build is not aesthetic approval. A manifest passing schema validation is not research quality approval. If a gate is incomplete, record pending or blocked rather than silently redefining scope.

The milestone registry is authoritative for progress. See [technical plan](../../campaigns/C11-runtime/feasibility.md) and [asset gate](../../spec/assets/family-contract.md).

## Representative readiness

[Consolidated readiness review](consolidated-readiness.md) records the historical G1 review and completed G1/G2 checkpoints. [Initial technical gap review](readiness-review.md) preserves earlier evidence. All five selected nominal types are now prototype stage; G3 and M01 remain open.

[Shared static manufacturing and inspection contract](../../spec/assets/static-lab-contract.md) specifies proposed inputs, assembly, failure semantics, inspection ceilings and evidence requirements for the five selected representatives.

[Consolidated G2 acceptance](../../spec/assets/g2-acceptance.md) records the five immutable static artifacts, validated checksums and remaining G3 obligations. [Interface reconciliation](../../spec/assets/g2-interfaces.md) defines the v1 adapters.

## Current acceptance checkpoint

[Consolidated owner QA](owner-qa.md) is the next gate. Native and WebGL2/WebGPU software execution, inspection, Lua, measurement and separate original/Bevy audio diagnostics passed. No production soundscape or final art/hardware acceptance. Public release remains gated by [redistribution dispositions](../../experiments/browser-package/notices/final-dispositions.md).
