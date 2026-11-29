# T03 — Separate WebGPU feasibility fixture

Status: planned isolated CI experiment; no production backend decision. Preserve the working WebGL2/native configuration and its exact review-only staging artifact.

Use Bevy 0.19.1 and existing locked fixture. The [exact Bevy feature declaration](https://github.com/bevyengine/bevy/blob/v0.19.1/Cargo.toml) says webgpu overrides webgl2 for WASM. [Renderer settings](https://github.com/bevyengine/bevy/blob/v0.19.1/crates/bevy_render/src/settings.rs) select BROWSER_WEBGPU when webgpu is enabled for wasm32. In a disposable CI checkout, add `bevy/webgpu` to the existing locked Cargo build and metadata command. Change only the temporary package profile label and test browser flags; verify original source and lock remain unchanged. Do not silently regenerate the lock if feature resolution requires changes. Record failure, compare lock implications separately. No production runtime or existing package script change.

Acceptance:
- Locked metadata resolves the WebGPU feature in Bevy and bevy_render, with both optional LUT features absent; same asset/lua/runtime source and versions.
- Existing size profile, exact wasm-bindgen, same assets/checksums and static nested path, explicit WebGPU metadata label.
- Headless Chrome on hosted software renderer: try Vulkan/SwiftShader plus WebGPU enable flags; actual Bevy AdapterInfo must report BrowserWebGpu, not merely navigator.gpu or a successful compile. Report browser/environment and no special server headers.
- Full existing DPR1 inspection/capture, data reload, Lua transaction and measurement smoke. Preserve exact package and logs. A separate DPR2 run and hardware QA follow only after first execution succeeds.
- Record artifact bytes, backend and limitations. No performance superiority or production WebGPU support claim from software CI. No deployment or mixing this package into the already-reviewed WebGL2 stage; fresh redistribution review required for any eventual different package.

Original WebGL2 mainline runtime and asset source remains untouched. PR #22 internal review-only stage passed 751-file checksum verification; publication gate remains independent.
