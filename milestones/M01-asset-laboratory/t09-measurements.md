# T09 — laboratory measurement protocol

Scope: current inspection lab with the five archived static assets and P-HUMAN-01. No production performance target, GPU timing, city-scale load, or final hardware approval. CI uses software rendering (native Vulkan lavapipe and Chromium ANGLE SwiftShader); report actual CPU/OS/RAM/browser/viewport/adapter and build profile.

## Increment 1

- Runtime: after all 36 technical camera presets, sample fixed Orbit sidewalk normal, palm normal and palm overlay, with 12 discarded transition/warmup intervals and 60 real update intervals per case. Raw milliseconds, median (middle pair mean) and nearest-rank p95, physical viewport dimensions. Sampling is before screenshots and manual input; elapsed update intervals include scheduling, presentation and CPU/renderer work, not isolated GPU execution. Return to default view after sampling. Inspection startup gains 216 update frames; this is a laboratory-only diagnostic.
- Asset load: existing OCP_LAB_IMPORT_VERIFIED elapsed_ms measures request to validated imports, not first paint. Browser OCP_PACKAGE_INITIALIZED_MS measures existing initialization boundary. Data phases 0 initial, 1 valid update, 2 rejection, timed from request to accepted/rejected state; native explicit file copy/reload versus browser separate fetch, not equivalent transport.
- Native locked debug build after cargo test, repeated no-op build, exact executable bytes and environment log. This is not a clean build. Browser selected profile build and repeated no-op, exact WASM/JS, asset and package file bytes, compressed artifact size recorded separately from GitHub metadata. No cache clearing.
- Browser package capability marker is checksummed; old packages do not require the new markers. Native and browser readiness require measurement completion, while all prior screenshot/geometry regression checks remain in place.

Source commits 1f27de0/048395d/7c1eea3/b12c713/92b1a54/107d05f/0dbbc71. Runtime compilation/execution and numerical results pending. Next: verify CI, extract exact raw samples and independently recompute statistics, persist results and limits. Controlled one-Rust-edit measurement, comparable clean build and cold/warm load repetitions remain outstanding (historical evidence retained); final hardware QA and D13 remain open. No new dependencies, production art, or public deployment.
