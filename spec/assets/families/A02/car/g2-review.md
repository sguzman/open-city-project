# A02.car.01 — Sedan G2 review

2026-11-28 UTC. Fixed nominal rectangular wheelhouse sedan, seed 42. Manufacturing [run 46097693657](https://github.com/sguzman/open-city-project/actions/runs/46097693657), job 140832742605, PR head d0be4a7d7e1a14f37bef6094da75b04d35354ad7, checkout revision 2ccb71595184d7a261477408a7581fa29735ebd8, specification revision 15. All fourteen Rust tests and independent decoded GLB tests passed. Prior kernel-specific run 46097160666 passed the canonical clipping tests and independent analytical baseline. The connector omitted later sedan-specific workflow runs, so the existing static-assets workflow ran the sedan staging/validation steps explicitly. Sidewalk checks in the same job, bench 46097693652, storefront 46097693626 and specification 46097693620 passed.

Exact GLB 477520 bytes SHA-256 1fe125e55633f7b1e508e14f90c13abf5385bef9b06c5bd66b96231bdc983c44. [Staging ZIP](https://github.com/sguzman/open-city-project/actions/runs/46097693657/artifacts/15243658792). Permanent [sedan-v1 archive](../../../../../assets/generated/A02.car.01/sedan-v1/README.md) uses gzip and lossless split Base64 storage. Compressed payload (86266 bytes) and original metadata SHA-256 independently matched CI; exact repository text readback passed. CI verified original gzip decompression equals original GLB. Final repository restoration/byte comparison pending promotion CI.

| Check | Result |
| --- | --- |
| Body construction | Canonical support/active-plane keys, rank and barycentric checks; 72 tetrahedra, 594 fragments, 528 retained/66 discarded; coordinate bins only independent audit |
| Decoded geometry | 9 closed components; 2308 logical / 13788 render vertices, 4596 triangles, 10 primitives; body and wheel references matched |
| Topology | 357 body boundary keys; closed oriented edges, vertex links, Euler 2 for body and disks, Euler 0 for tires; decoded body volume 7.8279158346356565 m³ |
| Reference agreement | Maximum decoded position deviation 1.2165453987053455e-7 m; minimum distinct reference vertex separation 0.0008530055282847392 m |
| Materials/UV | Body paint 1112, wheelhouse 412, rubber 2304, rim metal 768 triangles; flat normals, dominant-axis body charts, angular and meridian wheel charts; diagnostic untextured colors only |
| Static clearance | Four wheels fit the four conservative cutouts, matched rim/bore angular phase and ground envelope; four wheel frames, one enclosing collision proxy |
| Reproducibility | Same-seed bytes and metadata identical; different root seed alters materials but not decoded geometry, collision or attachment frames |
| Negative tests | Eight rejected: bad GLB length/index, reversed winding, UV phase, wrong wheelhouse material, canonical identity, wheel intrusion, wheel frame |

This is bounded static G2 evidence, not general glTF certification, steering/suspension clearance, roadworthiness, actual physics, final artistic approval or target performance. The wheelhouse is intentionally rectangular, no lamps/glazing/door hardware/cabin detail. Flat-shaded render splits are conservative inspection geometry; no city-scale batching claim. G3 native/browser import, collision and visual QA pending. Prototype promotion prepared on PR #5.
