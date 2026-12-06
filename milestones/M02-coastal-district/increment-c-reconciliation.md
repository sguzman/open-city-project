# Increment C remaining work — 2026-12-05

Bounded R01, no expansion. Residential G3 accepted in [review](../../spec/assets/families/A08/residential/g3-review.md); 94 imported instances, 40 district boxes, eight temporary building envelopes. Preserve historical V0/A/B/V2 fixtures and current combined lock.

| Obligation | Evidence / remaining |
| --- | --- |
| C1 regional identity | M02-02/03 complete in registry; no need to repeat source audit |
| C2 residential | Four replacements technically accepted; visual polish and final style deferred to consolidated QA |
| C2 other environment | Existing 90 frontage instances, ground partition, beach and visual ocean, eight remaining masses; assess gaps within existing parcel programs; no unbounded asset manufacturing |
| C3 weather | State, elapsed transition, cloud comparison and light/fog functional evidence; actual precipitation absent; no claim of wet-surface simulation |
| C3 audio | Original four-second combined bed and two logical gains, browser mixer signal/mute/restore and native null sink verified; owner disliked sound quality; distinct wave/wind clips still absent |
| C4 | Scene integrity checks established; exact release provenance and comparable hardware measurements / D13 decision remain |
| C5 | One consolidated native/browser package and owner QA pending |

## Next bounded task: separate coastal ambience clips

Select C3 audio ahead of more geometry because the owner explicitly reported poor audible quality and the existing charter calls for independent wave/wind cues. This is a delegated technical priority, not a new creative decision. Keep old bed byte-identical and available in the historical fixture. First create two original deterministic PCM16 stereo 48 kHz loop candidates in an isolated generator, with independent seeded noise and envelopes rather than pitch oscillators or copies of the same bed. Suggested nominal loop lengths 12 s surf, 17 s wind; vary surf swell/retreat and broadband wind gusts at different time scales; enforce circular boundary continuity and DC control. No external samples/models, no rights claim beyond project-authored source and generated clips. Record generator revision and exact hash, waveform statistics and provenance. Compare peak, RMS, seam and adjacent sample changes, spectral distribution, stereo balance, cross-correlation and windowed envelope dynamics against the old bed; metrics are screening tools, not proof of naturalness. Use bounded caps and deliberate corruptions; repeat generation byte-identically in CI. Produce reviewable WAVs before integration. Do not change existing audio generator or live playback until candidate evidence is available.

Then stage independently controlled wave/wind playback with the existing two zone gains and explicit listeners, cap aggregate gain, verify both sinks, mute/restore and actual browser mixer output; compare candidate and preserved old diagnostic, no automatic production promotion. Batch audible owner QA with M02. Actual precipitation is the next C07 gap after audio candidate/integration; retain cloud comparisons and distinguish visual rain from physical simulation. C4/D13 and final owner decisions remain required before M02 closure.

## Updated reconciliation — 2026-12-06

| Obligation | Disposition |
| --- | --- |
| C1 identity | Complete; preserve approved footprint and sources. |
| C2 environment | Residential G3 bounded accepted, 94 imported instances / 309608 asset triangles / 1612 primitives; eight temporary building envelopes remain. Before adding assets, audit specific visible gaps against six approved parcel programs and existing readiness gates. No production expansion implied. |
| C3 cloud comparison | C07-02 complete for bounded comparison: [four native/browser variant runs](../../experiments/cloud-shape-lab/runtime-comparison.md); retain V1 default; no final visual or performance selection. |
| C3 weather demo | C07-03 complete for bounded rendering: [rain V1](../../spec/world/regions/R01/precipitation-study-v0.md), [wetness and weather](../../spec/world/regions/R01/weather-study-v0.md), actual native/browser run 47689547998. Lighting, fog, clouds, transitions, rain and 24 paved surface responses verified. Final art, wet reflections, climate calibration, hydrology and hardware performance not accepted. |
| C3 sound | Explicit owner-directed indefinite park. Surf provisional, both generated wind alternatives rejected; C06-02/03 remain in-progress with unresolved quality and rights gates. Latest combined source uses original diagnostic bed, not approved separate production clips. No audio work unless explicitly reopened. |
| C4 integration | Prior geometry/interface/graph checks and exact combined runtime passed; release provenance, hardware benchmark and D13 decision outstanding. |
| C5 review | M02-05 pending consolidated owner QA. M02-04 remains in-progress; audio park does not waive charter acceptance conditions. |

Next bounded non-audio task: audit C2 remaining temporary building envelopes and visible environment gaps using current authored layout and asset readiness. Select only necessary, already authorized representatives or record explicit placeholder limitations; do not invent a new asset campaign. Then prepare reproducible D13 hardware measurement and batched native/browser visual QA handoff with automatic validated Downloads archive if returned files are required. Owner decision required for final D13 and any formal deferral of unresolved sound gate before M02 closure; do not prematurely mark M02 complete. No further cloud/rain tuning without a demonstrated requirement. Registry closes only C07-02 and C07-03 on existing evidence. Registry validation CI pending.

## C2 exact remaining envelope audit — 2026-12-06

Read current region.json, district-b-massing.json, residential parameters.json, commercial parameters.json, asset catalog, combined prepare-plan.mjs and family contract at f54137a. Current stage explicitly excludes B03/B04/B10/B11 from the twelve original masses, leaving:

| Parcel | Remaining IDs | Envelope width × depth × height (m; world X/Z/Y) | Disposition |
| --- | --- | --- | --- |
| P01 cafe/corner shop | B01, B02 | 18×14×5; 20×16×5 | Existing 6×8×4.2 storefront prototype not a whole-building replacement; preserve 12 already placed frontage storefronts. |
| P02 court | none | — | Preserve accepted pair. |
| P03 restaurant/bicycle rental | B05, B06 | 20×16×5 each | Restaurant type unscoped; keep labeled massing, no arbitrary new shops. |
| P04 park/toilets | B07 | 10×9×3.2 | Public restroom type unscoped; park already diagnostic green ground. |
| P05 market/small shops | B08, B09 | 24×18×5.5; 17×15×4.5 | Market unscoped; no storefront stretching. |
| P06 bungalows/apartments | B12 | 17×32×8 | Existing courtyard wing prototype 30 local width ×15 depth ×7.2 height fits at ±90° (world 15×30×7.2), margins 1 m each horizontal edge and 0.8 m height. Existing parameters explicitly defer B12 pending separate placement review. Candidate centered (243.5,264), facade west toward existing bungalows/open parcel interior; front direction is provisional technical proposal, not owner design approval. |

Existing frontage counts 48 sidewalk, 12 storefront, 6 bench, 12 palm, 12 sedan. No new source assets researched or ingested. Seven non-residential envelopes are explicit placeholder limitations, not a claim of completed commercial/civic families. Commercial/civic work must pass readiness if later necessary; current bounded milestone charter permits temporary envelopes and does not require completion of every asset type. Recommend one minimal B12 review and reuse candidate, then consolidated integration/hardware QA rather than expanding architectural production. Before implementation inspect exact validators and placement/report assumptions; document B12 placement clearance, orientation and compatibility with approved P06 program, preserve prior four residential placements and all frontage data. Update expected counts only from actual verification. No audio or weather work. Final artistic and D13 acceptance still pending.

### B12 bounded integration candidate

Combined-scene staging adds B12 as an unscaled west-facing existing apartment wing at (243.5,264), conditional on exact unchanged P06 reservation. Historical four-instance family parameters and GLB bytes remain unchanged. Runtime exact mesh-transform, reservation, nonoverlap with all 90 frontage and other residential instances, attachment bases and proxy corners retained for five instances. Expected counts: 95 imported assets, 39 district boxes (7 masses), 34 residential primitives, 21628 residential triangles, 17 anchors, 35 proxy boxes, 280 corners; total 1618 imported primitives and 314620 imported triangles. Browser/native markers updated. Candidate orientation is reversible and provisional. CI and capture review pending. No new production assets, sound, weather or layout changes.

### B12 runtime verification and dedicated inspection view

Exact candidate ebde936cf64c220ce573dcf2ae5a7688d84783f1 passed [combined CI 47694286831](https://github.com/sguzman/open-city-project/actions/runs/47694286831), native job 146223608175 and browser job 146223607815. Native logs confirm 5 residential instances, 34 primitives, 21628 triangles, 17 attachment points, 35 proxy descriptors, 280 corners, 39 district boxes including 7 masses. Browser completion marker includes existing weather and diagnostic audio regression. Native artifact 16006397212 SHA256 reported by CI 81fd05cad0f9cd39e1ba9c48de310e2cddf91d83b727139c5b4952158d232beb; browser 16006128214 SHA256 reported bf46c9589e058003c8e6638ba0c3b39f416f5da5eb90cd9f67aed2de913ccdc9. Existing P06 bungalow camera does not clearly show B12 facade. Add independent Digit9 apartment inspection camera, west/north of B12, aimed at its facade, retaining other presets; capture in existing browser residential sequence. No scene geometry or asset change. Camera composition provisional; exact CI and capture inspection pending. Sedan workflow unrelated failure remains.

### B12 bounded visual inspection complete

Exact 2141ce33fd47b20e47248f091787172a96d1667c passed [47696959924](https://github.com/sguzman/open-city-project/actions/runs/47696959924), native 146232022928 and browser 146232023187. Native confirms five residential instances and 21628 residential triangles. Browser captured courtyard, bungalows and apartment, and passed existing rain/wetness and diagnostic audio regressions. Browser archive [16008035414](https://github.com/sguzman/open-city-project/actions/runs/47696959924/artifacts/16008035414) downloaded, independently SHA256 c7efe338e9130a7c9cf1f39406b51b22b2291c96b625991ec1734a769581c832 matched, ZIP CRC passed. Opened actual result-apartment.png: recognizable two-story facade, roof/parapet, windows and doors, no obvious gross placement defect; lower portion obscured by HUD, surroundings sparse, flat diagnostic materials. HUD preset list omits 9 and has missing glyphs; note for consolidated QA, not reason for another geometry iteration. Native artifact 16007068947 reported, not independently inspected here. B12 bounded technical integration accepted, not final art approval. Seven commercial/civic envelopes remain placeholders. Proceed to C4 reproducible target-hardware measurements and combined QA preparation; no new audio or geometry work. D13 and M02 acceptance remain open.

## C4 pilot benchmark and C5 preparation — 2026-12-06

[Owner hardware QA](hardware-qa.md) completed; both runtimes validated across four workloads, no repeat requested. [D13 recommendation](d13-recommendation.md) provides reversible pilot regression thresholds and future 1080p aspirations; approval pending, WAN/memory/scaling unmeasured. [Consolidated review plan](consolidated-review.md) selects exact current captures and remaining provenance review before batched owner decisions. Seven commercial/civic masses retained as explicit placeholders; no new assets required for the bounded review. Audio remains parked and formal closure deferral is not implied. M02-04 in progress, M02-05 pending. No registry status change.
