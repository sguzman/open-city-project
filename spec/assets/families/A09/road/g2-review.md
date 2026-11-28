# A09.road.04 — G2 artifact review

2026-11-28 UTC. Scope: fixed nominal four-module sidewalk, seed 42, original diagnostic material and continuous static collision prism. Independent bounded decoded-artifact tests passed in [run 46095471179](https://github.com/sguzman/open-city-project/actions/runs/46095471179) and archival rerun [46095612273](https://github.com/sguzman/open-city-project/actions/runs/46095612273), job 140826134439. Exact GLB bytes reproduced across both runs (13892 bytes, SHA-256 87fc42a4ff7e184c606131ddfcc072f8721317c673c824c541cfbb659dc404b1). Archived manifest source revision 37aeb875925cb7a126c98a4e9f5caa80d9cba4bf (PR checkout merge revision), spec revision 11, Rust 1.95.0 and Nix lock digest as recorded. Archive is [sidewalk-v1](../../../../../assets/generated/A09.road.04/sidewalk-v1/README.md). All three file hashes independently matched CI SHA256SUMS and byte-preserving repository readback succeeded. The GLB is stored losslessly in Base64 because the available connector's ordinary contents writes are text-only and it does not expose the current root tree SHA for safe binary-tree mutation.

| Acceptance item | Evidence / status |
| --- | --- |
| AV01 | Bounded GLB header, JSON/BIN, buffer/accessor range and index checks passed |
| AV02 | Fixed metre dimensions, route-surface datum, analytical bounds passed |
| AV03 | Decoded winding, normals, positive area, 36 triangles passed |
| AV04 | Welded topology 20 vertices, paired edges, vertex links, no duplicate faces and volume 1.079999947 m³ passed |
| AV05 | Two original material roles, metre-phase UVs, embedded PNG and six dark rows forming three 5 mm bands passed |
| AV06 | Near/far attachment frames passed |
| AV07 | Static continuous-prism proxy (8 vertices, 12 triangles) and bounds passed; physics traversal remains G3 |
| AV08 | Not applicable: static unrigged slab |
| AV09 | LOD0, 48 render vertices, 36 visual triangles, two materials, 13892 GLB bytes; bounded ceilings met |
| AV10 | Repeated outputs identical; changed root seed changes material without changing geometry, collision or attachments |
| AV11 | Source/parameter/lock/asset hashes and seed derivation checked; archive verified |
| AV12 | Pending native/browser import and visual inspection (G3) |

Six malformed-artifact negatives rejected. The [validation report](../../../../../assets/generated/A09.road.04/sidewalk-v1/validation.json) is the exact CI output, not a full Khronos conformance claim. The manifest retains original staging status and provenance rather than retroactively editing the tested bytes. This review records G2 acceptance of the named static prototype only; no G3, citywide performance or final visual approval. The 2 mm joint depth is appearance intent only; the diagnostic texture does not displace geometry. Promotion CI [46095790593](https://github.com/sguzman/open-city-project/actions/runs/46095790593) (job 140826705936) passed archive restore, checksums and regenerated GLB byte comparison; specification CI [46095790607](https://github.com/sguzman/open-city-project/actions/runs/46095790607) passed. PR #2 merged at c06857ce464e2561b21e8558a33997588e07603a. Main readback confirmed prototype stage in manifest/catalog/registry and archived bytes present.
