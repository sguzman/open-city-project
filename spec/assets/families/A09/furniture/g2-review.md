# A09.furniture.02 — Lower-back bench G2 review

2026-11-28 UTC. Fixed nominal lower-back variant, seed 42. Manufacturing [run 46096154472](https://github.com/sguzman/open-city-project/actions/runs/46096154472), job 140827836482, PR head 948a0dc1e45ca4a6ba9a96cf888582f252b795ff, checkout revision 77f2c247c8d15ecffbf92ae001d354df9d675f83, specification revision 13. Six Rust tests, independent decoded GLB checks and eight negative tests passed. Sidewalk regression 46096154551 and specification CI 46096154548 passed. Exact GLB 29280 bytes SHA-256 69f6c38230869553057b2d8501688574f624a3a28113977e10bfad5bb0d0b46d also matches initial run 46096053354. [Staging ZIP](https://github.com/sguzman/open-city-project/actions/runs/46096154472/artifacts/15243477694). Permanent archive [bench-v1](../../../../../assets/generated/A09.furniture.02/bench-v1/README.md) retains exact GLB, manifest and validation bytes, independently SHA-256 checked against CI and read back. GLB uses lossless Base64 storage due to connector limitation.

| Check | Result |
| --- | --- |
| AV01–AV02 | Container/accessor checks, 18 named identity-transform nodes, dimensions, ground datum passed |
| AV03–AV04 | 18 closed solids, 144 logical/432 render vertices, 216 triangles, winding, edge pairing, vertex links, volume 0.06030001330803874 m³ passed |
| AV05 | Timber and coated-metal diagnostic color roles, metre UVs and correct material references passed; no actual wood grain or texture, final visual finish remains open |
| AV06 | 153 component pairs, 26 positive-area contacts (12 seat/rail, 8 back/upright, 4 rail/leg, 2 rail/upright), connected graph passed |
| AV07 | Ten-box proxy (120 equivalent triangles), proxy containment/nonoverlap, four feet and three anchors passed |
| AV08 | N/A static unrigged |
| AV09 | LOD0 and bounded triangle ceiling passed; 18 primitives, two materials; no runtime timing claimed |
| AV10–AV11 | Repeatability, material/geometry independence, provenance hashes and independent archival digest verification passed |
| AV12 | Native/browser imports, interaction/traversal and visual QA pending G3 |

The original staging manifest is retained unmodified. G2 review applies only to this exact static candidate; general glTF certification, arbitrary variants, final appearance, physics and hardware performance are not claimed. Promotion CI [46096333726](https://github.com/sguzman/open-city-project/actions/runs/46096333726) (job 140828395386) passed archive restoration, checksums and byte-identical regenerated GLB. Sidewalk regression 46096333680 and specification CI 46096333757 passed. PR #3 merged at 8863ce208b244600a3e5b486911502aa41eab7d5. Main readback confirmed prototype stage in manifest/catalog/registry and archive present.
