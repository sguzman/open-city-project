# R01 — District increment B: massing study

Status: executed bounded static district within owner-approved V1 footprint. A is executed and preserved. This study defines temporary envelopes, not production assets, architectural design, accessible interiors or new creative commitments.

[Machine-readable massing study](district-b-massing.json) · [Analytical validator](../../../../tests/r01-district-b-massing-study.mjs)

The proposed 12 simple volumes support six parcel programs: additional inland commercial depth in P01/P03/P05, two courtyard apartment wings in P02, a small public restroom in P04 and bungalow/apartment envelopes in P06. P04 remains primarily open park. All original A storefronts remain untouched. Volumes use explicit metre dimensions and heights and leave at least 4 m beyond A's x=112 limit for new commercial placeholders. Height and arrangement are provisional. No new production family or real businesses.

The massing validator body ran in agent JS using fetched source data: 12 envelopes across 6 parcels, 66 non-overlap pairs, 6 negative cases rejected. Standalone Node/CI subsequently passed. Reproduce with `node tests/r01-district-b-massing-study.mjs`.

## Next implementation gate

Generate a nonoverlapping ground partition from the frozen approved region/layout and executed A records. Extend zones to the full 300×340 m rectangle; preserve A coverage and add surfaces only outside it (lower foundations explicitly allowed). Reserve the union of 17 internal road corridors, 12 intersection squares and 3 expansion connectors; avoid duplicated overlap faces at junctions. Use six parcel envelopes and original provisional ground colors; retain the full A asset population and add these labeled diagnostic masses as simple cuboids. The full 24 m road reservation is not a drivable lane design. Preserve the A binary; verify ground coverage, surface overlaps, road/parcel references, port boundaries, all preserved A instances and 12 masses, then native/browser captures. Fix overview framing for the expanded district. Defer weather/sound and production refinements to C and their existing gates.

## Ground partition and runtime candidate

[Ground data](district-b-ground.json) · [Reproducible partition study](../../../../tests/r01-district-b-ground-study.mjs). The deterministic cut-grid classifies each atomic rectangle by precedence: executed A coverage, approved coast zones, union of road/intersection/port reservations, parcel, remaining open ground. Adjacent same-class rectangles coalesce; no A surface changes. Integer metre coordinates permit exact area and overlap tests. 195 atomic cells; 30 new tiles, 435 disjoint tile pair checks, 26736 m² preserved and 75264 m² added = 102000 m² total. 6 deliberate corruptions rejected in agent JS; standalone CI subsequently passed. All 17 roads, 12 intersection reservations and three boundary ports represented. The 24 m asphalt-colored reservation is not a final road profile. Extend the visual ocean with two nonplayable strips. Use simple green park ground and color-coded opaque massing boxes. No new production assets or interiors.

Separate staged executable in `experiments/district-b`, same A coordinates (z=y−66), lock, archive and original asset instances. Adds 30 ground boxes, two ocean extensions and 12 temporary masses; actual mesh bounds and mass-vs-A full bounds checked at runtime. Wide orthographic angled overview and top view, original coastal street view. Native/browser CI and screenshot inspection passed; see evidence below. Reversible diagnostic color choices only; no player movement, accessibility, road topology, water, weather, sound or production art.

## Executed evidence — 2026-11-29

[PR #29](https://github.com/sguzman/open-city-project/pull/29) merged at a3f8a9e94678f028562ad3fcb4b373680a0286b0; exact head 4e6d4b7c8884c4f5f2f139b0e3ab4e084c059b6f. [Runtime CI 46289253651](https://github.com/sguzman/open-city-project/actions/runs/46289253651) and specification CI 46289253640 passed. Native job 141428842637/browser 141428842407: standalone partition and massing checks, native Rust 2/2 tests, 44 district boxes (30 ground, 2 ocean extensions, 12 masses), inherited 90 assets/1584 primitives/292992 asset triangles/4005 footprint pairs/42 seams, actual mass-vs-A bounds verified. Both logs contain 90 instance records. Browser exercised overview/street/top and help controls.

| Archive | Bytes | SHA256 |
| --- | ---: | --- |
| [Native](https://github.com/sguzman/open-city-project/actions/runs/46289253651/artifacts/15321343842) | 115351 | 3bd569e0159b72e30e120346055bc9cf6c01de8bb8f44ce249cd8e75ee1a1893 |
| [Browser](https://github.com/sguzman/open-city-project/actions/runs/46289253651/artifacts/15321955060) | 605064 | b09d74839d3f6a86ec1963106ba5d7822f92febdb6d26817aa8191b8df72878c |
| [Review-only package](https://github.com/sguzman/open-city-project/actions/runs/46289253651/artifacts/15321497901) | 15256449 | cae91323fd2359ecc26694c80919db809fa98e38c8b76aecb6d7e8ce35f144d9 |

All three downloaded ZIP hashes/CRC, four screenshot hashes and all 25 package hashes verified independently; no unlisted package files. All four images opened: full coast, road reservations, six parcels, twelve inland placeholder boxes and three inherited commercial frontage sections visible. The ocean-corner crop is resolved. Angled overview is conservative/small on screen; street view remains sparse, nearest tall palm crowns crop, ground and horizon abrupt; browser heading erroneously reads 'R01 district B A fixture'. Correct the heading in the next C fixture. No final artistic acceptance. Native 60 software update intervals median/p95 reported 1714.037873/1846.138525 ms, browser 725.35/794 ms; native nonstationary with early ~70 ms, later ~1700–1800 ms and 4122 ms spike. No hardware performance claim. No navigation, lane topology, actual crossings, full collision or public deployment.

Inspection command: `nix develop .#runtime --no-write-lock-file -c bash experiments/district-b/run.sh native`. Preserve the verified fixture; proceed to C with separate staged environmental diagnostic and later family-gated refinement. Batch owner QA.
