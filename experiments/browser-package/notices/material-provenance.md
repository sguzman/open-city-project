# Material notice provenance and outstanding release gates

Exact original artifact 15275251848, WASM 78248841 bytes. Source candidate scan 46178115880 and direct byte inspection of the downloaded original artifact, not a rebuilt package.

## Shader notices

The WASM contains the following exact copyright string matches (zero-based file offsets), and source scan identifies corresponding inclusion sites. This corroborates presence of shader material, not complete linkage analysis. Preserve the full original legal headers, unmodified.

| Shader | WASM offset | Upstream Bevy v0.19.1 source | Header file |
| --- | ---: | --- | --- |
| RCAS | 44493389 | crates/bevy_anti_alias/src/contrast_adaptive_sharpening/robust_contrast_adaptive_sharpening.wgsl (blob 03b29976e7ed7df4a9a5ff1bac15a58b9e491058) | RCAS-header.txt |
| Atmospheric scattering, Bruneton | 43589752 | crates/bevy_pbr/src/atmosphere/bruneton_functions.wgsl (blob b1dc2aad0617cc97860e6dac7e27425200e1d7c6) | Bruneton-INRIA-header.txt |
| Atmospheric scattering, INRIA | 43591364 | same | Bruneton-INRIA-header.txt |
| Raymarch | 44321814 | crates/bevy_pbr/src/ssr/raymarch.wgsl (blob 20a76afa032023be1ddcf8c6d55b3a8d759a93e3) | Raymarch-header.txt |
| SMAA | 44508057 | crates/bevy_anti_alias/src/smaa/smaa.wgsl (blob 7facd0f9637164d41a2f08e8fab1c3cff7b662fd) | SMAA-header.txt |

RCAS MIT-style permission; Bruneton and INRIA each BSD-3-Clause-style header, explicitly requiring notices for binary distribution; raymarch dual MIT/Apache declaration; SMAA header explicitly exempts binary distributions from notice inclusion, preserved conservatively. See material-texts and integrated-review.md for font and LUT evidence. Retain all applicable upstream license texts and attribution, not PCL alone.

## Outstanding questions

- constgebra 0.1.4 exact manifest eae8e094e5779f42f1db2a7adf9036aa33744bc8 declares MIT OR Apache-2.0. Exact README points to const_soft_float and its compiler_builtins/libm ancestry. No conventional original legal text, no holder invented. Versioned canonical Apache text (SPDX v3.26.0 blob 137069b823873b8bcf42979bcf8e9371052d26a2) retained as a reference for the declared alternative, not attributed upstream text or a legal determination.
- hexf-parse exact CC0 declaration and named author plus canonical reference retained; source text absence remains documented.
- AgXc exact source 898198e0490b0551ed81412a0c22e0b72fffb7cd OBS README and OCIO README inspected: no explicit grant located; no LICENSE in checked root/OBS/obs-script paths. No conclusion that absent file implies no license. Moving-head upstream AgX/filmic-blender README checks did not supply relevant original grant and cannot establish exact LUT provenance. Blender Filmic conversion documented by Bevy but source config revision not established.
- Bevy v0.19.1 root Cargo.toml blob 2138ee3ade23a89d2b9949c28c11b2008e6f0ed8 confirms broad 3d enables 3d_api which includes tonemapping_luts and smaa_luts. Core pipeline tonemapping/mod.rs blob d1fa63b83016208cabda1ed99f8809498fa08703 confirms all three color LUTs embedded only with tonemapping_luts feature; otherwise placeholder images and non-LUT tone mappings available. This identifies a possible independently verified minimal-feature release candidate (explicit non-LUT camera transform and omit those optional features, rerun native/browser/visual QA, re-audit exact new binary). No feature change made here; no regression or art-direction claim. Preserve old artifact. Do not remove notices merely because string search fails.
- Review remaining vendor/data and nested text applicability; preserve Unicode-3.0 obligations including unicode-ident conjunction, all other conjunctions and original declarations. Candidate bundle conservatively includes collected texts even for potentially unused/build-only graph members. Original third-party terms independent of PCL. No public release until outstanding issues addressed or avoided and exact candidate reviewed.

Candidate generator is deliberately review-only, checks all collected root and exception hashes and exact pinned inventory, copies original texts, nested/upstream provenance, shader/asset references and package evidence, then hashes and uploads the bundle. No staging selection change, no redistribution clearance. CI execution pending.
