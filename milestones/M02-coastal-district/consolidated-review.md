# Consolidated R01 review — bounded M02

Status: review preparation; no owner acceptance inferred. Use exact combined build ed9dba97548694bddb29e71f71458d420307f6ee, with [successful native/browser CI](https://github.com/sguzman/open-city-project/actions/runs/47703425428), [owner hardware evidence](hardware-qa.md), and [D13 recommendation](d13-recommendation.md). No repeat hardware run merely for this review.

## Evidence and review checklist

| Area | Evidence already established | Remaining owner review |
| --- | --- | --- |
| District overview/top | Approved 300×340 m layout; six parcels, 17 road edges, three ports; technical scene and partition checks | Coastal identity, readability, road/shore transitions |
| Street | 90 frontage assets; browser inspection and native runtime checks | Scale, repetition, street furniture, colors and materials |
| Residential | Five replacements, exact placement checks; courtyard/bungalows/apartment captures | Facade and surroundings; not final production art |
| Weather | Clear/overcast/rain diagnostics, rain and wetness on/off verified | Visual legibility and atmosphere; no hydrology claim |
| Camera | Six diagnostic presets and free inspection movement | Usability and framing; no player-control approval |
| Performance | Full owner benchmark verified | D13 provisional targets; see separate recommendation |
| Sound | Existing diagnostic bed, technical mixer tests | Explicitly parked; unresolved quality gate requires formal deferral to close M02 |
| Provenance/release | Existing exact sources and archive restoration evidence | Review integrated package notices and disposition before release; no public deployment |

The [browser evidence artifact](https://github.com/sguzman/open-city-project/actions/runs/47703425428/artifacts/16010761063) contains the exact run's combined-browser captures and built package; the [native evidence artifact](https://github.com/sguzman/open-city-project/actions/runs/47703425428/artifacts/16010566552) contains native scene and QA captures. Workflow success and artifact availability were previously checked; this preparation does not claim new visual inspection of these archives. Next inspect the exact archived captures and package provenance, then assemble one owner-facing review instead of asking for a further build now. Use owner-local apartment captures as private corroboration; do not publish raw owner evidence.

## Explicit limitations to present together

Seven non-residential envelopes B01/B02/B05/B06/B07/B08/B09 remain intentional diagnostic placeholders, not approved finished commercial/civic assets. Five residential instances plus 90 frontage instances, 39 district boxes including seven masses; 314620 imported asset triangles, not full rendered-scene triangle count. Prior B12 inspection identified incomplete HUD legend and missing glyphs; verify current legend and correct only demonstrated review impediments. Native/browser visual parity, final expressive-realism palette/grading (D04), cultural representation (D09), D13, and release readiness remain open. No interiors, traffic, living city, narrative or expansion.

## Owner decision batch (not yet requested)

Present visual evidence and concrete remaining gaps. Ask for bounded prototype visual acceptance or specific corrections, D13 provisional approval, D04/D09 disposition within existing scope, and explicit deferral of the parked sound quality obligation if closing M02. Do not treat a generic continuation as creative approval. M02-04 remains in progress; M02-05 pending until the consolidated review is ready. No new asset family campaign inferred.

## Exact archive inspection — 2026-12-06

Downloaded [browser artifact 16010761063](https://github.com/sguzman/open-city-project/actions/runs/47703425428/artifacts/16010761063), SHA256 fc37a8ed9d862373ab72f8846ec3444808ca9961eb3befbb61fdbe004d92b0e2, and [native artifact 16010566552](https://github.com/sguzman/open-city-project/actions/runs/47703425428/artifacts/16010566552), SHA256 a0e92bf0a7f7fa122501b4b244a93abb44e47a15281242ce3f681c47e4bf2637. Both ZIP CRC checks passed. All 34 inner browser package checksum entries matched; no extra file except checksum manifest. Browser artifact includes ten diagnostic PNGs at 1024×625; native two at 1280×720. All twelve decoded and viewed in a contact sheet. Street clear versus rain/fog distinctly visible, rain streaks subtle, wetness not visually conclusive from stills; prior log checks remain separate. Residential shapes legible; flat materials, sparse surroundings, repeated frontage and oversized empty ground remain visible prototype limitations. No obvious gross B12 placement defect. Current HUD does list key 9 (supersedes older omission); unsupported separator glyphs and lower overlay remain. Overview/top-down images are missing from this exact archive, so add those two existing presets to automated browser evidence collection; no geometry/rendering or audio change. CI and inspection of added images pending. No owner rerun.

## Exact package provenance delta

Current CI browser package WASM SHA256 438f6a104be4e5cf65b8ed557bc9df86396d73c4329a9d770774124ba50ec9f3, 77971942 bytes; 82219265 bytes across all 35 package files including checksum manifest. This differs from the owner-local optimized package and older notice-reviewed combined candidate; do not conflate them. Compare exact repo blobs with prior reviewed source a92f880e78dfb4f635110856317c4cc1f19576e4: combined Cargo.lock b9241b2c396fe0dc1f746d2c3add049a82713393, Cargo.toml 9650d9474a164eb8fd43a16b13366e8893c9a6b2, and flake.lock 0ffb2a07ae8ad4a987792a2bc49a56a22f0f5210 unchanged. Staging script changed. Existing [combined notice review](../../experiments/browser-package/notices/combined-review.md) supplies a bounded prior dependency/legal inventory, not clearance for new bytes. Current 34-entry package includes 7 project GLBs, original bed, two cloud images and manifests/plans/runtime; no accompanying third-party notice bundle in current CI ZIP. No publication authorized; carry previous inventory forward only after exact package delta/material and notice assembly checks. Avoid repeating identical upstream license searches. No new external models identified from this archive inventory; rights remain governed by exact source records. Current browser CI WASM differs in size from local measurement; no assumption of identical compiler outputs or runtime performance.

### Capture test correction

Run [47709021682](https://github.com/sguzman/open-city-project/actions/runs/47709021682): native passed, browser job 146270099149 failed at trusted activation regression with exact log error `fresh view marker missing overview`; packaging skipped. The polling helper previously matched an existing overview marker before the new input was processed. Correct helper to poll only log suffix after the pre-input offset for each capture, retaining the existing timeout and key-down until the fresh marker. No renderer or audio changes; CI pending. Sedan workflow remains independently failed.

### District-wide capture verification

Corrected source 640d5a811a8917da9c4fb7b27f5ae15ac2b016f0, [run 47710069509](https://github.com/sguzman/open-city-project/actions/runs/47710069509): native and browser jobs passed. Downloaded [browser artifact 16011889924](https://github.com/sguzman/open-city-project/actions/runs/47710069509/artifacts/16011889924), independently matched SHA256 b3dbcc7cf03bcf8473dce27d0f9c9dc48dd7d9e3cf008dab8d741bf65002c73f; ZIP CRC passed. Decoded and visually inspected result-overview.png and result-top.png (both 1024×625 source). HUD correctly identifies each preset. Overview shows coherent bounded street grid, beach, parcel blocks and sea with sparse placeholder geometry; top view shows the planned coastal strip and block structure, but lower parcels are partly obscured by HUD. Missing glyphs remain. This completes the missing capture evidence, not artistic acceptance or proof of exact geometry from pixels. No further capture rerun solely for HUD overlap. Final packaging job last observed {"name":"qa-bundle","conclusion":"success","status":"completed"}. Next exact package provenance delta, then owner decision batch; no geometry, audio, or hardware retest.

### Review-only notice carry-forward implementation

Prior reviewed stage artifact 15864511558 and source inventory 15857136864 remain available; current capture-corrected browser artifact 16011889924 remains available. Added independent `.github/workflows/r01-notice-delta.yml` and `experiments/browser-package/r01-notice-delta.py` to hash-pin all three archives, verify ZIP CRC and inner/outer manifests, compare exact demo member hashes, preserve previous notice texts and provenance, and stage current bytes with a new outer checksum manifest and explicit REVIEW-ONLY marker. No repeated upstream retrieval or release mutation. CI not yet verified; binary material comparison and changed asset lineage review still outstanding. Previous notice workflow and selection stay unchanged. Python is a small CI-only verification helper, not a new runtime dependency. No owner local action.
