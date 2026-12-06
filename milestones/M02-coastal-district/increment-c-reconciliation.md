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
