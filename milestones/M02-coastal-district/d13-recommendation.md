# D13 — provisional district performance recommendation

Status: provisional targets approved by owner 2026-12-07 UTC; production evidence pending. Scope: bounded R01 diagnostic only, not city-scale production. Evidence: [validated owner hardware QA](hardware-qa.md) at ed9dba97548694bddb29e71f71458d420307f6ee and [M02 charter](README.md).

## Evidence and guardrails

Four fixed workloads on integrated AMD graphics, 120 measured intervals each after 30 warm-up updates, per runtime. Native debug Vulkan 946×1036; browser size-optimized WASM/WebGL2 946×900. Median worst case 17.345 ms native and 16.9 ms browser; p95 worst case 19.466 ms native and 18.8 ms browser. These are update intervals, not isolated GPU timings, uncapped FPS, or matched resolutions.

| Metric | Native | Browser | Interpretation |
| --- | --- | --- | --- |
| Current worst median | 17.345 ms | 16.9 ms | Measured pilot |
| Current worst p95 | 19.466 ms | 18.8 ms | Measured pilot |
| Provisional matched-pilot median ceiling | 20 ms | 20 ms | Regression investigation threshold |
| Provisional matched-pilot p95 ceiling | 22 ms | 22 ms | Regression investigation threshold |
| Future 1920×1080 median aspiration | 16.67 ms (60 Hz) | 33.33 ms (30 Hz) | Unverified target; not acceptance today |
| Future 1920×1080 p95 aspiration | 25 ms | 50 ms | Proposed stability target; not established |

The pilot ceilings round up the observed worst results, provide modest tolerance, and must be assessed with the same device, backend, build profile, viewport, scene, weather and sampling protocol. One anomalous run triggers inspection/repeat only if necessary, not an automatic regression verdict. Do not use these ceilings on software CI. No local rerun is necessary solely to approve the provisional goals. The production 1080p target needs a matched run before it can be certified. Native and browser rendering feature sets are not equivalent.

## Quality tiers and transfer

- Baseline browser: existing WebGL2 diagnostic feature subset; preserve graceful omission of unsupported advanced effects. Baseline desktop: existing Vulkan diagnostic. Both retain the same approved geometry and weather semantics. No quality parity claim or new renderer implementation.
- Enhanced desktop/browser: optional higher-quality features and discrete-GPU/WebGPU candidates remain research options; no production requirement or assumed performance.
- Pilot package reference: 57,432,190 uncompressed bytes (54.77 MiB), including 53,184,869 encoded body WASM bytes on local HTTP. Propose 60 MiB uncompressed as an investigation threshold for the unchanged pilot package, not a download budget or city asset cap. Report compressed artifact bytes, HTTP transfer encoding and cold/warm loading separately before proposing WAN targets.
- GPU/CPU memory, discrete GPU, matched 1080p, mobile, WebGPU physical hardware, WAN and scene-scaling targets remain unmeasured or undecided. No extrapolation or mandatory hardware purchase. Preserve exact revision and environment for comparisons.

## Gate

Recommend owner approval of the two 1080p aspirations and provisional pilot regression guardrails, with the remaining production budgets explicitly deferred until relevant evidence. Approval would not certify a production tier, release, or M02 visual acceptance. Owner approved the provisional goals and guardrails at M02 closure; D13 is partially decided, with production budgets open. No audio work or expansion.
