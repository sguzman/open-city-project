# R01 — Coastal frontage, increment A

Status: approved district scope, analytical placement study passed; actual scene implementation pending. Owner approved the 300 × 340 m footprint and delegated reversible layout choices on 2026-11-29. This increment extends the already executed V0 scene; no production asset families or gameplay are added.

[Placement data](coastal-frontage-a.json) · [Validator](../../../../tests/r01-coastal-frontage-study.mjs)

## Extent and reuse

Western slice x=0–112 m, y=66–312 m: 112 × 246 m. A visual-only ocean plane extends west to x=-96 m; the playable-footprint proposal is unchanged. Beach x=0–49 and promenade x=49–78 extend for the full slice. Three commercial street segments reuse the exact V0 cross-section and original archived assets at original scale:

| Segment | Road / parcel | Start y (m) | Length (m) |
| --- | --- | ---: | ---: |
| V0 | RD01 / P01 | 90 | 48 |
| V1 | RD02 / P03 | 162 | 54 |
| V2 | RD03 / P05 | 242 | 42 |

V0 records are preserved exactly except a section ID. Longer/shorter segments use complete 6 m sidewalk strips, not rescaled or clipped assets. Four 24 m intersection reservation intervals and two remainder buffers (2 m and 4 m) fill the gaps along the 246 m street reservation; they are flat diagnostic surfaces, not drivable intersections or continuous accessible paths. Remaining parcel depth, inland streets, residential and civic massing belong to increment B.

48 sidewalk strips (288 m total), 12 storefronts, 12 palms, 12 parked sedans and 6 benches: 90 instances and 292,992 nominal asset triangles, not a draw count or hardware budget. This intentionally repeats the same five original prototypes; storefronts are not finished businesses. Preserve expressive realism and the positive owner feedback. The placeholder sedan is not redesigned here.

## Analytical verification

The exact validator body was executed with the three fetched JSON inputs in the agent JavaScript environment, replacing filesystem loading only. Passed 4,005 footprint-pair comparisons, 42 sidewalk joins within segments, complete reservation span, parent road/parcel references, unchanged V0 placements, six negative cases. Standalone Node and hosted CI not yet executed; actual mesh bounds, 3D rendering, traversal and performance remain unverified. Palm footprint covers stem only, not canopy. Run `node tests/r01-coastal-frontage-study.mjs` from repo root.

## Runtime acceptance for next increment

Use separate staged scene or explicitly selected mode, retaining the verified V0 path and its default behavior. Reuse original GLBs and exact existing graphics lock, generate scene data from this plan, no new dependency or assets. Use local origin (x=0, z=66 map metres) and document translation of V0 relative to its original origin (78,90). Construct nonoverlapping simple ground/road/parcel strips, flat sand and promenade, visual-only sea plane with original provisional material. No physical water, waves, new production shader, coastline navigation or crossing semantics. Keep V0 relative positions and material identities unchanged. Assert actual loaded instance counts, all transformed vertices against cardinal formulas, bounded footprints, same-segment sidewalk joins and expected mesh primitive/triangle totals. Record full bounds including canopy without claiming canopy collision clearance. Capture a district overview, coastal/street view and overhead with resize-safe framing; measure native/browser update intervals without treating software rendering as a hardware target. Verify archive/manifest integrity; no deployment. Do not replace or re-run the gallery unnecessarily.

The flat coast and repeated placements are delegated reversible choices for this test, not final shoreline, visual identity or city scale. Defer remaining rights-cleared reference, family readiness, weather, soundscape and hardware approval to their existing gates.

## Staged runtime candidate

`experiments/coastal-frontage/run.sh` provides a separate native/browser staged binary with the same graphics lock and immutable restored GLBs. The V0 binary and default behavior are unchanged. The generator runs both district and coastal standalone validators before producing the TSV; source coordinates translate by z=y−66. Diagnostic ground and coastline surfaces follow the approved bounds, and camera presets cover the larger slice. Runtime verification checks all 90 mesh instances, 1,584 primitives, 292,992 triangles, 4,005 footprint pairs and 42 within-section seams; these are **expected** values until hosted CI passes. The browser capture harness is reused from V0. No physical water, accessibility, collision clearance, final colors or performance approval. Native and browser evidence pending.
