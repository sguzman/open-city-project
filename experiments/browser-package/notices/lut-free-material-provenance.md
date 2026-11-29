# LUT-free candidate — material-specific notice provenance

This is a candidate-specific supplement, not a legal opinion. It applies only to the exact artifact and source revision pinned in `.github/workflows/lut-free-selection.json` once that selection is created and verified. The original LUT-bearing artifact remains a distinct baseline.

## Confirmed retained binary materials

The original artifact contained the following six exact byte sequences. The LUT-free candidate binary comparison passed with all five lookup textures absent and the Fira Mono font retained byte-for-byte. This exact check cannot exclude transformed, recompressed or fragmented equivalents; the source feature graph and Bevy v0.19.1 conditional compilation are additional evidence.

- Fira Mono subset font: OFL 1.1 or later. Original Bevy v0.19.1 upstream notice preserved unchanged in `lut-free-material-texts/FiraMono-LICENSE.txt`; digitized data copyright 2012–2015 Mozilla Foundation and Telefonica S.A.
- AMD FidelityFX RCAS shader header: preserved in `RCAS-header.txt`.
- Bruneton / INRIA atmospheric-scattering shader notices: preserved in `Bruneton-INRIA-header.txt`; retain both copyright and BSD-3-Clause conditions.
- Raymarch shader header: preserved in `Raymarch-header.txt`; upstream dual-license notice.
- SMAA shader header: preserved conservatively in `SMAA-header.txt`; its upstream header states binary distributions need not include a notice, but retaining it is safer.

## Five removed lookup textures

The exact original binary slices for SMAA area/search, Blender Filmic, AgX default contrast and Tony McMapface were absent from the candidate WASM. The locked Bevy v0.19.1 feature graph also excludes `smaa_luts` and `tonemapping_luts`; the diagnostic camera explicitly selects ReinhardLuminance. Therefore the material-specific LUT notice texts for those five absent resources are intentionally not copied into this candidate's material directory. The source inventory still contains resource candidates from package sources; presence in source is not presence in the binary.

This does not establish that every transitive dependency or source file is linked. It does not clear any independent package-license obligations.

## Remaining obligations

- Candidate-specific dependency inventory, missing-root-text list, exact upstream provenance, nested legal-file audit and full package hash verification must all be regenerated against the pinned artifact before bundle assembly.
- Preserve all original package declarations and conjunctive license expressions; do not normalize AND/OR obligations into a preferred license.
- `constgebra` attribution/source text and `hexf-parse` canonical CC0 evidence remain to be resolved if those packages remain in the candidate graph. A canonical SPDX license text is a reference, not an upstream-authored notice.
- Verify all remaining vendored code/data, generated assets, Unicode data obligations and nested legal texts against the candidate's resolved graph.
- No public deployment or claim of redistribution clearance until all remaining issues have an evidence-based disposition. The project PCL does not replace upstream third-party terms.
