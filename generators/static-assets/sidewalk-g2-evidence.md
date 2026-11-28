# Sidewalk G2 technical evidence

2026-11-28 UTC. Manufacturing run [46095471179](https://github.com/sguzman/open-city-project/actions/runs/46095471179), job 140825686407, PR head 4dae080d06093f6a249f2d435c3775ef6d44ed99, checkout merge revision 9dc0a589433c3b8c92030e6396754a93de2fd92c. Three Rust tests and bounded independent decoder passed. Specification run 46095471182 also succeeded. Staging artifact [15243555806](https://github.com/sguzman/open-city-project/actions/runs/46095471179/artifacts/15243555806) verified present, expires 2027-02-26; not durable permanent storage. Earlier textured run 46095363168 failed due to unescaped Rust format braces, corrected in 4dae080. The original no-joint baseline remains in prior run 46095289606.

## Decoded artifact report

```json
{
  "logical_vertices": 20,
  "render_vertices": 48,
  "triangles": 36,
  "collision_triangles": 12,
  "volume_m3": 1.07999994724989,
  "dark_texel_rows": [
    599,
    600,
    1199,
    1200,
    1799,
    1800
  ],
  "material_roles": 2,
  "glb_bytes": 13892,
  "sha256": "87fc42a4ff7e184c606131ddfcc072f8721317c673c824c541cfbb659dc404b1",
  "repeatability": true,
  "material_geometry_independence": true,
  "negative_tests": [
    "bad GLB length",
    "index range",
    "reversed winding",
    "UV phase",
    "PNG corruption",
    "collision gap"
  ],
  "scope": "bounded decoded staging artifact; not general glTF conformance or runtime import"
}
```

AV01–AV07 and AV09–AV11 bounded checks passed in the independent decoder, including SHA-256 comparison, repeated output, and fixed geometry/collision/attachment invariance across root seeds. AV08 not applicable (no rig). AV12 native/browser import and visual QA pending G3. No general glTF conformance, runtime physics traversal or final artistic quality claimed. The depth is appearance intent only; material color is diagnostic. No real-world construction guidance.

Durable archival still pending: workflow step de71d31 emits the small original GLB, manifest and report in base64 for copying exact bytes into versioned repository storage and independently checking hashes. Do not promote main until the archive is verified. Actual accepted asset path and final stage promotion are not yet recorded.

Archival run 46095612273 passed; exact GLB, manifest and validation bytes now preserved in assets/generated/A09.road.04/sidewalk-v1, independently hash-verified and read back. See spec/assets/families/A09/road/g2-review.md. Earlier pending archival statement is historical. Stage promotion prepared, awaiting branch revalidation.
