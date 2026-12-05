# Residential nominal G2 review

Bounded static exteriors only: bungalow .01 and apartment wing .03. G1 promotion 47463111926 passed; manufacturing and cumulative audit [47469272395](https://github.com/sguzman/open-city-project/actions/runs/47469272395), job 145513631642; archive restoration [47470641785](https://github.com/sguzman/open-city-project/actions/runs/47470641785), job 145518135491, exact archive commit 03bbb521b78c4d55755ba8e44d48b7a47975eb5b. Logs inspected. Native regression 47470641845 passed; this is not a residential runtime import. Browser regression was running at review time.

| Metric | Bungalow | Apartment |
| --- | ---: | ---: |
| Welded vertices | 1646 | 2508 |
| Render vertices | 2759 | 3884 |
| Triangles | 3296 | 5012 |
| Genus | 2 | 0 |
| GLB bytes | 115916 | 160340 |
| Material primitives | 8 | 6 |
| Attachments | 4 | 3 |
| Proxy boxes | 7 | 7 |

Archives: [bungalow](../../../../../assets/generated/A08.residential.01/bungalow-v1/README.md) and [apartment](../../../../../assets/generated/A08.residential.03/apartment-v1/README.md). Regenerated GLB SHA-256 matched CI; original staging manifest reconstructed from logged export and compared byte-for-byte during restoration. Validation record reconstructed from logged audit. Both archives restored with all checksums verified and exact binary comparison to fresh generation. 13 malformed fixtures per asset rejected with expected reasons. No external geometry.

AV01–04: bounded container/accessor validation, finite attributes, outward flat normals, welded oriented edge incidence, vertex links, connected surface, nominal genus, volume and envelope; not general glTF conformance or arbitrary variants. AV05: opaque original material roles, UV orientation and area, aggregate role areas; no texture maps or final palette. AV06–07: local named attachment metadata and seven conservative proxy descriptors per asset; world frames checked analytically, not imported or physically tested. AV08 N/A static unrigged. AV09 LOD0, byte/triangle/primitive caps met; no runtime performance claim. AV10–11 deterministic repeated output, provenance, pinned inputs, archive checksums and restore comparison. AV12 pending G3, including actual native/browser import and visual QA.

Prototype stage applies only to the selected nominal types. No interiors, doors that open, changes to B12 or expansion of R01. Next integrate B03/B04/B10/B11 using the established single directional adapter; validate actual instance transforms, proxies and views. Unrelated sedan manufacturing failure remains. Promotion metadata CI pending.

Update: [G3 bounded runtime review](g3-review.md) records subsequent integration and visual evidence; historical G2 review above retained.
