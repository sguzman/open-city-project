# First assembled street-block proposal — V0

Status: **owner-approved bounded test layout (2026-11-29)**, derived from the existing R01 planning draft. This is the next integration step after the M01 owner accepted the native asset gallery as a technical prototype. It is not approval of the full district, a production map, new asset manufacturing, or player-control policy.

![Dimensioned block plan](schematics/street-block-v0.svg)

[Machine-readable placement plan](street-block-v0.json) · [Analytical check](../../../../tests/r01-street-block-study.mjs)

## Scope and rationale

Use the middle 48 m of the existing RD01 edge (N01–N04), adjacent to P01 and the promenade. The bounded plan is x=78–112 m, y=90–138 m (34 × 48 m). Reserve the two 12 m end intervals for future intersection design; no crossing, turning or signal geometry is approved. Commercial shells face west toward the street; their 8 m depth lies inside P01. Existing region nodes, parcels, expansion ports and full extent are unchanged. No real addresses or copied map geometry.

The first assembled scene reuses immutable G2 assets at original scale, with stable instance IDs and cardinal heading. All five types can be reused without generating new family variants. Owner feedback: distinctive non-car prototypes are good starting points, the sedan is deliberately rough and will be refined through the later reference-based generic vehicle campaign. The first environment should retain expressive realism and distinctive character; final materials, palette, vehicle styling and production quality remain open.

| Component | Count |
| --- | ---: |
| 6 m sidewalk strip | 16 |
| Storefront | 4 |
| Palm | 4 |
| Bench | 2 |
| Parked sedan | 4 |
| Total | 30 |

The nominal 97,664 instanced logical triangles exclude new ground/road geometry; this is not a measured draw count or performance budget. Four identical storefront shells are a placement test, not four finished businesses. Flat bands stand in for asphalt, parking, frontage, verge and promenade buffers. No traffic, player interaction, interior, living population, weather or soundscape integration in this first static increment.

## Placement contract and verification

Local asset +Z heading is expressed in map coordinates (south=0°, east=90°, north=180°, west=270°). Apply the existing documented G3 import convention once, then derive placement rotations from the map heading. No second implicit half-turn, scaling or artistic geometry edits. Verify actual transformed visual/proxy footprints against the draft and compare native/browser. Crossfall is toward the road on both sidewalk strips. Grade, curb transitions, foundations, canopy overhead clearance, accessibility and full 3D seams require runtime work; a flat-plan pass is not evidence of road design compliance or collision-free traversal.

The analytical validator was executed in the agent JavaScript environment against the persisted plan and existing region draft, using the exact validator body with filesystem loading replaced by supplied data. Result: 30 instances, 435 footprint-pair checks, 14 sidewalk joins, 96 m total sidewalk coverage, 97,664 nominal asset triangles, five rejected negative cases (gap, car in travel strip, reversed storefront, duplicate ID and strip discontinuity). Node standalone/CI execution, actual GLB placement, rendering and human review are unverified. No production asset or region status changed.

Run locally or in CI:
```sh
node tests/r01-street-block-study.mjs
```

## Review and next increment

Proposed street cross-section: 7 m travel band, 2.4 m parking each side, 1.5 m furnishing strips, 1.8 m sidewalks and buffers. Exact dimensions, park/bench facing, parking policy and commercial frontage arrangement are provisional technical choices. The owner may approve this bounded test layout without approving the full R01 extent, canals or production street design.

Owner approved the bounded V0 layout on 2026-11-29. The full district remains unapproved.

Next: standalone validation in CI; implement one static assembly fixture reusing the archived assets and data, simple ground/road surfaces, explicit transforms, a neutral inspection camera and one scene view. Verify actual geometry bounds and clearance; measure native/browser separately. Do not adopt final game camera or controls, add a new renderer, or begin traffic/AI or permanent vehicle replacement. Batch the next owner QA around the assembled scene rather than requesting the old gallery again. Full M02 layout/scale gate remains open.

## Executed static assembly — 2026-11-29

[PR #26](https://github.com/sguzman/open-city-project/pull/26) merged 3c90e38c057e237089296829b34dfe5750922851. Initial run 46278390893 passed standalone plan validation and then failed on the outdated DirectionalLight.shadows_enabled field. Exact corrected head 2d01e03aff53b3c575f6bdc42683433005844f66, [run 46280139000](https://github.com/sguzman/open-city-project/actions/runs/46280139000) native job 141400224002 and browser job 141400224285 passed. No dependency or archived asset changes. Separate staged binary experiments/street-block reuses the locked gallery dependency graph. Both standalone plan validations and five negative cases passed; two native Rust tests passed. Actual Bevy mesh instance transform, footprint and seam assertions verified 30 instances, 528 primitives, 97,664 asset triangles, 435 pairs and 14 seams on both targets. Full 3D collision, canopy clearance, curb/accessibility and traversability remain unverified.

| Artifact | Bytes | SHA256 |
| --- | ---: | --- |
| [Native evidence 15318255419](https://github.com/sguzman/open-city-project/actions/runs/46280139000/artifacts/15318255419) | 253045 | 0d51a912f797ff7d344345ff50aeda2580ee92d0906a28aaa50b03a0158fc321 |
| [Browser evidence 15318400159](https://github.com/sguzman/open-city-project/actions/runs/46280139000/artifacts/15318400159) | 672544 | 5bfbd2fdc27c5c176e7f231932bff5e7cf1cd46a1a082d6c01f1e807ad94fd0a |
| [Review-only package 15317527459](https://github.com/sguzman/open-city-project/actions/runs/46280139000/artifacts/15317527459) | 15249379 | d04d7385ec08174de4eba72ebd2e3d9de67439aed2611316bb0c6122f00fe0aa |

Independently downloaded all three, verified archive SHA256 and CRC, four capture hashes and 25 package file hashes; package has no unlisted files. WASM 76,424,960 bytes. Native overview 1280x720, browser overview/street/top 1024x625. All four captures opened and inspected: actual recognizable street, four storefronts and parked vehicles, four palms, benches and sidewalks, consistent with bounded plan. Presentation defects: unsupported caption glyphs, caption partially occludes scene, perspective top view crops tall palm crowns. Palette, flat diagnostic ground, repeated shells and rough cars are provisional, not final artistic quality. Browser package remains review-only and CI artifacts expire.

Native llvmpipe Vulkan (Mesa 26.1.8) 60 update intervals median/p95 46.9503495/475.507996 ms, browser SwiftShader 474.9/701.1 ms; independently recomputed from raw arrays. Native series is visibly nonstationary (early ~40 ms, later ~400–490 ms, one ~1321 ms spike); do not claim a steady benchmark or compare hardware performance from these data. Real owner hardware/scene measurements remain untested.

Native manual inspection, if requested later: from the updated checkout, `nix develop .#runtime --no-write-lock-file -c bash experiments/street-block/run.sh native`. Keys 1 overview, 2 street level, 3 top. No player navigation, traffic, AI, weather, soundscape or accessible interiors. The owner can review the captured arrangement first, avoiding an immediate duplicate local test. Full R01 layout remains draft; next review determines continuation into the broader coastal district. No public deployment.

### Owner review of rendered captures

2026-11-29: owner praised the assembled scene and said it is shaping up to look good; authorized continuation. Preserve its distinctive character and provisional geometry. This is positive direction feedback, not final art approval, hardware QA or full district approval. Correct the known caption and framing issues without changing the approved block layout or archived assets.

### Inspection refinement accepted

PR #27 merged 29a37f9e865f4f1ce33e9be02ae11d280220931c; exact head 14919978c5f18bc06c11280d11448f5b34ca794c, CI 46283959224 native141412208090/browser141412207793 passed unchanged geometry markers, two Rust tests, three browser views, help toggle both ways and return to overview. Independently checked all three archive SHA256/CRC, four screenshot hashes and all 25 package files (no unlisted files). Native evidence 15319456292 SHA256 20422989669b86c74a4bb0c90056f3bdf7eace6fac519cdc5a52bf7abe9ca4ec; browser evidence 15319057694 SHA256 d6f4d1eca11c3f7673dfa30de7a0bbb9d15485e9f8e4fa941e57a17188891beb; review-only package 15319187203 SHA256 cfae0f4fa8d2c93cb69c280d67142bd7755d736de527bf815ff4f24a474a52ce. Browser top and overview independently opened: all four crowns visible in orthographic overhead, no default caption occlusion. H toggles ASCII caption; optional caption appearance not independently captured. No new geometry/lock, production approval or release.
