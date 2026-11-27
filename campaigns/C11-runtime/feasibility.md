# C11 — Native and browser feasibility plan

Status: planning complete; execution and measurements pending. This is a bounded experiment plan, not a production engine implementation. Owner-approved stack: Rust, Bevy, Lua, YAML/JSON Schema, WGSL, glTF, Nix, native and browser. No npm.

## Evidence and candidates

Bevy publishes working WebGL2 and WebGPU browser examples; its example build uses wasm32-unknown-unknown and wasm-bindgen. See https://bevy.org/examples/ , https://bevy.org/examples-webgpu/ and https://github.com/bevyengine/bevy/blob/main/examples/README.md . Use a released Bevy version compatible with the selected compiler; verify its manifest/MSRV and exact tagged documentation before pinning. Do not build from a moving main branch. mlua 0.12.3 documents wasm32-unknown-unknown with a WASI C runtime (https://docs.rs/crate/mlua/0.12.3/source/README.md); this is not proof of browser execution. Earlier versions document different target requirements. Test Lua 5.4 via pinned mlua and its browser-compatible C runtime, then evaluate pure-Rust Lua-compatible alternatives if necessary. Preserve the bounded script host API and report semantic differences; do not silently switch language or require a backend.

GitHub Pages has a published-site size limit of 1 GB and soft bandwidth limit of 100 GB/month (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Keep demo packages modest; full city hosting remains a separate decision. Public site remains informational and demo access free.

## Experiment sequence

| ID | Spike | Observable acceptance |
| --- | --- | --- |
| T01 | Nix toolchain and dependency pin | Committed flake.lock and Cargo.lock; record compiler, Bevy, bindgen and target versions; clean CI build without unpinned downloads or local cache deletion |
| T02 | Native Bevy smoke | Build and run scene containing camera, lighting, primitive and fixed-step counter; log initialization and controlled exit; no production geometry |
| T03 | Browser smoke | Same scene builds to wasm32-unknown-unknown; matching wasm-bindgen CLI packages relative URLs; run at /open-city-project/demo/ or equivalent subpath with no backend or special headers; confirm WebGL2 first, WebGPU separately |
| T04 | Data reload | Change validated data and observe visible update natively without recompiling Rust; browser fetch/reload acceptable; invalid data gives readable error and retains last valid state where feasible |
| T05 | Lua parity | Same script and inputs produce matching bounded integer/event output on native and browser; enforce execution and memory budgets, reject filesystem/process access, handle syntax and runtime errors |
| T06 | Asset import | Original tiny GLB fixture, material and transforms load correctly on both targets; no production model or visual-quality claim |
| T07 | Seed fixture | Stable domain-separated seed derivation yields matching integer fixture output; record version and inputs; no claim of bit-identical floating-point physics |
| T08 | Presentation and packaging | Single entry page, clear loading/error state, version/commit label, free demo access; collect browser console and HTTP asset errors, measured download and frame timing |
| T09 | Iteration measurement | Record cold build, warm no-op build, one Rust edit, data edit, output size and runtime measurements; no cache clearing except isolated disposable CI measurement |

T01–T03 precede any commitment to production runtime. T04–T09 are M01 engineering acceptance work. Exact engine/physics/Lua dependency versions remain pending until compatibility evidence. For failed target support, record root cause and compare bounded alternatives before choosing. Do not silently drop WASM.

## Build and cache policy

Use pinned Nix tools and stable Cargo cache directories; retain Cargo.lock, build products and incremental caches. No broad cargo clean, deletion of Nix store, or forced dependency updates on the owner's machine. Prefer CI for expensive clean experiments, with cache keys derived from toolchain/target/lockfile; do not claim cache hits until observed. Use separate native/wasm target directories where needed. Select a Nix-supported Rust toolchain with wasm std and matching bindgen CLI; do not assume stock rustc includes wasm target. Native Linux is first developer target; other desktops are future verification targets.

## Provisional budgets and review

Initial smoke demo engineering guardrails (not owner-approved final performance requirements): report compressed and uncompressed bundle bytes, cold/warm load timing, median and p95 frame time on named hardware/browser, and console errors. Aim for small static downloads; no fixed FPS promise before measuring. Record WebGL2 and WebGPU capabilities independently, input/audio limitations and browser test environment. Test with hardware acceleration when possible; software-rendered CI establishes functional smoke only. Human visual review is consolidated at M01; do not claim visual QA based on compilation. D13 remains open.

## Evidence and stop condition

Each spike records commands, revision, target, dependencies, CI URL, artifact hash/size, measured results, limitations and next action. CI compile is not execution; browser execution is not native execution. If any target fails, mark it failed or blocked and continue independent work. M00 requires this written plan only; M01 requires actual tests and selected representative family specs. No actual smoke build has been produced at this point.
