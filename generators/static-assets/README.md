# Static asset manufacturing

Bounded first implementation for the G1-reviewed A09.road.04 nominal strip. The Rust crate reuses the existing dependency-free geometry fixture helpers for closed-mesh incidence and OCP-SEED-V1; this path dependency is a temporary internal reuse choice, not a new external package or runtime dependency. The wrapper validates the exact committed parameter object, records source and Nix lock identity, and stages a new output directory.

```sh
nix develop --no-write-lock-file -c cargo test --locked --manifest-path generators/static-assets/Cargo.toml
nix develop --no-write-lock-file -c bash tools/stage-sidewalk.sh /tmp/ocp-sidewalk-42 42
```

The first candidate exports 20 logical vertices / 36 triangles with hard-normal UV seams, one original diagnostic concrete material, and a continuous collision prism in metadata. Material-space joint rendering is deliberately incomplete, as is independent decoded-artifact AV01–AV11 validation. No G2 pass, G3 import, visual acceptance or production publication is claimed. Preserve fixed dimensions; do not sample arbitrary variants. CI runs the Rust tests and identical-input staging comparison, uploads unaccepted candidate bytes and metadata. Actual execution remains pending until workflow results are inspected.
