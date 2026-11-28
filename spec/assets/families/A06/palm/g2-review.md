# A06.palm.01 — Fuller fan palm G2 review

2026-11-28 UTC. Fixed trimmed fuller crown, seed 42. Manufacturing [run 46098540769](https://github.com/sguzman/open-city-project/actions/runs/46098540769), job 140835439391, PR head 9fd03d553a39f6d43961a0b23d856f5d5f91e4bc, checkout revision 5627ca0ba8eb739ac5b5569a2fb2ee7aecbdfaa1, specification revision 18. Independent decoded checks, same-seed repeat and eight negative tests passed. Earlier initial export run 46098312626 produced the identical GLB hash. Sidewalk and sedan restoration passed in same job; storefront 46098540798 and spec 46098540765 passed. Bench run 46098540808 failed during Nix installer TLS connection before any test ran; failed-job rerun requested successfully.

[Staging ZIP](https://github.com/sguzman/open-city-project/actions/runs/46098540769/artifacts/15244905168). Exact GLB 2005916 bytes, SHA-256 ef82321717b226175be4464597b671fa40ed5054727b9fc5dd631570133bf1cf. [Permanent archive](../../../../../assets/generated/A06.palm.01/palm-v1/README.md) contains 19 ordered Base64 gzip parts, exact original manifest and validation bytes. Independently verified compressed SHA-256 and metadata hashes; every part read back exactly. Original compression round trip passed in source CI; repository restoration/byte comparison pending promotion CI.

| Check | Result |
| --- | --- |
| Geometry | 65 named components; 12802 logical / 57408 render vertices, 19136 triangles; reference deviation <= 9.552372e-7 m |
| Topology | 33 closed solids; 32 open blades, each 196 boundary edges, vertex links and Euler checks passed |
| Materials and UV | 192 trunk / 4608 petiole / 14336 blade triangles; cylindrical and radial charts; single two-sided blade surface, diagnostic untextured colors |
| Crown contacts | 496 blade pairs, 992 foreign blade/tube pairs, 496 tube pairs; 6 narrow cross-component SAT tests, zero detected contacts |
| Self-contact | 3204096 projected blade pairs, 302592 nonincident tube pairs (18071 narrow tests), 26880 incident tube pairs tested using 0.0001 barycentric trim |
| Seating and clearance | 18432 station checks; minimum decoded root vertex margin 0.000852203369 m; conservative tube capsule gap 0.065770708664 m; own tip gap 0.055049687444 m; 992 foreign containment pairs covered under closed-tube model |
| Frames and proxy | 32 root/tip frame pairs, conservative crown bound, stem-only tapered 24-sided proxy descriptor; no canopy collision |
| Repeatability | Same-seed GLB and metadata identical; seed variation preserves decoded geometry, collision and attachment frames |
| Negative tests | Eight rejected: GLB length/index, reversed blade winding, radial UV phase, one-sided blade, detached root, reflected frame, canopy collision |

The incident tube test excludes a small neighbourhood of the allowed common simplex, so cannot rule out arbitrarily small excess contact. No exact arithmetic, botanical or arbitrary variant guarantee, general glTF certification, wind, dry skirt, final art or runtime physics/performance approval. Collision proxy is a parameter descriptor, not imported physics geometry. G3 native/browser import and consolidated visual inspection pending. Promotion CI [46098822718](https://github.com/sguzman/open-city-project/actions/runs/46098822718) (job 140836341519) passed permanent archive reconstruction, checksums and byte-identical regeneration. Bench 46098822754, storefront 46098822743 and specification 46098822729 passed. PR #6 merged at adcc0b6fa4e48c9eef2c64123bfeb7dbebe7ff92. Main readback confirmed prototype manifest/catalog/registry and archive checksums.
