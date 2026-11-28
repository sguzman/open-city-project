# Static asset manufacturing

Bounded first implementation for the G1-reviewed A09.road.04 nominal strip. The Rust crate reuses the existing dependency-free geometry fixture helpers for closed-mesh incidence and OCP-SEED-V1; this path dependency is a temporary internal reuse choice, not a new external package or runtime dependency. The wrapper validates the exact committed parameter object, records source and Nix lock identity, and stages a new output directory.

```sh
nix develop --no-write-lock-file -c cargo test --locked --manifest-path generators/static-assets/Cargo.toml
nix develop --no-write-lock-file -c bash tools/stage-sidewalk.sh /tmp/ocp-sidewalk-42 42
```

The first candidate exports 20 logical vertices / 36 triangles with hard-normal UV seams, two concrete material roles, and a continuous collision prism in metadata. The top material uses an original embedded 1 × 2400 RGB PNG, nearest sampling and clamped normalized TEXCOORD_1 along route metres; TEXCOORD_0 retains metre phase. Six dark texel rows (two per 5 mm band) represent the three internal boundaries, with no added vertices or collision changes. The 2 mm depth is appearance intent only, not implemented normal/displacement. This reversible diagnostic color treatment requires actual import and visual review. Independent decoded-artifact AV01–AV11 validation is still pending. No G2 pass, G3 import, visual acceptance or production publication is claimed. Preserve fixed dimensions; do not sample arbitrary variants. CI runs the Rust tests and identical-input staging comparison, uploads unaccepted candidate bytes and metadata. Actual execution remains pending until workflow results are inspected.
