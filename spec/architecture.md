# Architecture (baseline, not implemented)

```mermaid
flowchart TD
 A[Versioned geographic sources] --> B[Offline import and generation]
 C[Ontology and schemas] --> B
 C --> D[Validated data and Lua behavior]
 B --> E[GLB, textures, audio, world chunks]
 D --> F[Rust / Bevy runtime]
 E --> F
 F --> G[Native demo]
 F --> H[WASM browser demo]
 I[Campaign registry] --> J[Static Pages dashboard]
 H --> J
```

Rust owns ECS, rendering integration, simulation primitives, persistence, input and platform abstraction. Lua handles bounded behavior rules through a narrow host API; investigate mlua and alternative interpreters with native/WASM build and script budget tests. YAML is authoring format, validated via JSON Schema; normalize to runtime artifacts offline. WGSL and glTF/GLB are preferred. Nix pin and Cargo.lock required before reproducible claims. Prefer asset and script hot reload in native development; browser reload or fetch-based content update is acceptable initially. Avoid host filesystem/process access in web runtime. No native-only dependency becomes mandatory without documented web alternative. WebGPU and WebGL2 feature profiles to be evaluated separately. Browser demos must be static, relative-path-safe, modest in size and not require a backend, special response headers or threads unless proven supported. Desktop may have richer effects but shared game rules.

Seed contract: choose stable IDs and versioned PRNG algorithm; derive independent streams from root seed + generator version + domain + stable chunk/entity ID. Keep approved fictional map geometry and landmark anchors independent of random seeds. Canonical seed is owner decision; other seeds permitted later. Save manifest records data snapshot, generator versions, root seed and overrides. Test same-platform repeatability and cross-target invariants; do not promise bit-identical physics. Avoid order-dependent generation.

Research references (not implementation proof): https://bevy.org/examples-webgpu/ ; https://bevy.org/examples/ ; https://github.com/mlua-rs/mlua ; https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits .
