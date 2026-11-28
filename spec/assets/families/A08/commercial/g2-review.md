# A08.commercial.01 — Storefront G2 review

2026-11-28 UTC. Fixed nominal closed exterior, seed 42. Manufacturing [run 46096708904](https://github.com/sguzman/open-city-project/actions/runs/46096708904), job 140829612210, PR head 87d2a4bd226ab2a99270e8a176285e39b7adc762, checkout revision 89a808b97d87d506a03cb691d90a8430fa1c748d, specification revision 11. Nine Rust tests, independent decoded GLB checks and eight negative tests passed. Sidewalk 46096708866, bench 46096708995 and specification 46096708882 regressions passed. Exact GLB 61028 bytes SHA-256 9ba66a11af879a9d0067f2cddbc02dc20a03c31a913ce9cb75268a1ea661b980 matches initial run 46096625929. [Staging ZIP](https://github.com/sguzman/open-city-project/actions/runs/46096708904/artifacts/15243721374). Permanent archive [storefront-v1](../../../../../assets/generated/A08.commercial.01/storefront-v1/README.md) retains exact GLB, manifest and validation bytes, independently SHA-256 verified against CI and read back. GLB uses lossless Base64 storage due to connector limitation.

| Check | Result |
| --- | --- |
| AV01–AV02 | Container/accessor checks, 32 named identity-transform nodes, canonical box bounds and frontage datum passed |
| AV03–AV04 | 32 closed solids, six perimeter cuts, 280 logical/864 render vertices, 432 triangles, edge pairing, vertex links, winding and exact rectangle coverage passed |
| AV05 | Seven original opaque material roles, metre UVs, 3.300001144 m² sign and 1.800000060 m² base assignments; no duplicate overlay; provisional untextured colors only |
| AV06 | 496 component pairs, 86 positive-area contacts, total mating area 25.439799862 m², connected assembly; single-depth facade section 130 cells and 25.92 m² passed |
| AV07 | Two proxy boxes and five attachment frames passed |
| AV08 | N/A static unrigged |
| AV09 | LOD0, 40 primitives, seven materials; bounded triangle ceiling passed, no runtime timing |
| AV10–AV11 | Repeatability, material/geometry independence, provenance and independent archive digest verification passed |
| AV12 | Native/browser imports, placement/physics and consolidated visual QA pending G3 |

Original staging manifest retained unmodified. This is bounded G2 evidence, not general glTF certification, global watertight shell proof, construction compliance, final art or runtime performance approval. Door and glazing remain closed opaque inserts, with no interior access. Promotion CI [46096898689](https://github.com/sguzman/open-city-project/actions/runs/46096898689) (job 140830217291) passed archive restoration, checksums and byte-identical regenerated GLB. Sidewalk regression 46096898680, bench regression 46096898715 and specification CI 46096898717 passed. PR #4 merged at 90d15b1d48f11d0883391b8593ce5b37a5b846d5. Main readback confirmed prototype stage in manifest/catalog/registry and archive present.
