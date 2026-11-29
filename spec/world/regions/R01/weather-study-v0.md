# C07 — R01 diagnostic weather state contract V0

Status: reversible technical study; no production weather preset, climate calibration, cloud renderer or new creative decision approved. Independent of the now verified district B build; preserve its baseline.

[State data](weather-study-v0.json) · [Validator](../../../../tests/r01-weather-study-v0.mjs)

## State and consumers

One immutable snapshot describes sun elevation/azimuth, cloud fraction, east/south wind, fog extinction, precipitation rate and explicit surface wetness. Units and finite bounded laboratory inputs are in the JSON. Azimuth clockwise from north, east +X, south +Z, up +Y. Sun direction, lighting, sky/fog, material wetness and audio gain consume this snapshot; no renderer, audio mixer or skipped cue can mutate simulation. Weather transitions use explicit simulation elapsed seconds, clamp to endpoints, interpolate continuous parameters linearly and use shortest-arc interpolation for azimuth. Avoid inferring rain accumulation from visual intensity: wetness is a separate diagnostic input. No physical cloud, hydrology, wind interaction or exact cross-platform float determinism promised.

Three synthetic fixtures (clear, overcast, rain) and two transitions are for exercising controls and continuity only; not measured coastal climate, final palette, weather probabilities, day/night cycle, or approved rain implementation. Original clear district default remains unchanged until a distinct C fixture is verified.

## Analytical evidence

Exact validator body executed in agent JavaScript using the authored data: 3 states, 8 fields, 2 transitions, 202 sampled snapshots, wrap/clamp checks and 8 invalid cases rejected. Standalone Node subsequently passed in Nix specification CI; Rust/WASM and visual checks pending. Run `node tests/r01-weather-study-v0.mjs`.

## C integration sequence

1. Close B using exact native/browser CI, capture and archive verification. Preserve V0/A/B binaries and existing assets.
2. Compare original procedural sky/background, simple layered clouds and more costly volumetric clouds against native/browser budgets; keep final cloud method open. Begin with reversible lighting/fog parameter binding and separate inspection presets. Validate actual rendered differences, state transitions and unchanged asset transforms. No production art implied.
3. C06 sound ontology already exists. Review exact rights before using any ComfyUI model/output; if no approved external workflow, use clearly labeled original deterministic wave/wind diagnostic synthesis for isolated feasibility only, not production promotion. Record provenance, loop checks, gain, browser user gesture and audible QA separately. Do not assume owner-local access.
4. Batch human review of assembled district; rights, family readiness, final colors, hardware/D13 and actual audible testing remain open.

PR #29 district B gate passed (run 46289253651). This document is the independent C preparation checkpoint, not evidence of C07 runtime completion.

## Standalone verification

[PR #30](https://github.com/sguzman/open-city-project/pull/30) merged b4c9e740f7fe719b7708c99341785fa8609493e5. Exact head 4909c0fb76a3f5d262e1cb3d4b458dd66d131056, [specification CI 46289678365](https://github.com/sguzman/open-city-project/actions/runs/46289678365), job 141430190163 passed. Job log explicitly records OCP_WEATHER_STUDY: states=3, transitions=2, samples=202, fields=8, angle_wrap=true, negative=8. C07-01 bounded model complete; C07-02 cloud-method comparison and C07-03 actual rendered demo remain. No production weather or climate calibration.

## First renderer comparison and staged candidate

Three approaches (engineering assessment, not measured comparative benchmarks):

| Method | Expected cost / compatibility | Scope |
| --- | --- | --- |
| Background tint + directional/ambient light + exponential distance fog | No cloud meshes or ray marching, existing PBR path; native/WebGL2 compatibility to verify | Selected first diagnostic baseline. Does not depict actual clouds. |
| Layered textured sky or procedural 2D cloud dome | Additional texture/shader and transparency cost; parallax limited | Next bounded cloud comparison if baseline passes. Original textures only. |
| Volumetric ray-marched clouds | Many samples per covered pixel, additional noise, temporal stability and backend constraints | Defer until D13 budgets and suitable backend evidence. Not selected for production. |

Use Bevy 0.19.1 distance fog API (https://docs.rs/bevy_pbr/0.19.1/bevy_pbr/struct.DistanceFog.html). Apply immutable snapshot elevation/azimuth to sun direction, cloud fraction to diagnostic light intensity and sky tint, and fog extinction directly to exponential distance fog. Preserve the B geometry/GLBs/lock and create a new staged executable. Clear state's light orientation now follows the explicit weather contract rather than B's arbitrary diagnostic vector; B unchanged. Rain state is a lighting/fog stress fixture only, not falling rain, wet materials or wind simulation. No final weather palette, production cloud method, physical scattering or transition animation claimed. Actual visual comparisons and API compatibility subsequently passed; see executed evidence. Native smoke cycles 4/5/6 equivalents automatically before capture and timing; browser tests real key presses and captures three states from the same street camera. Browser screenshots should be inspected, byte inequality alone is insufficient. C07-02/03 in progress; further cloud comparison and transition runtime work remain. Corrected header for new fixture.

## Executed lighting/fog baseline — 2026-11-29

[PR #31](https://github.com/sguzman/open-city-project/pull/31) merged e5eb78eb5f685b19890150d5cfb28c5b534b3a23; exact tested head 8fc5408451565d49bbdcdfa806e726d093451062. [Runtime CI 46291910224](https://github.com/sguzman/open-city-project/actions/runs/46291910224), native job 141437175997 and browser job 141437176309 passed; specification run 46291910142 passed. Native 3/3 Rust tests. Both engines reported 90 asset instances, 1584 primitives, 292992 triangles, 4005 pair checks, 42 sidewalk seams, 44 district boxes. Native exercised clear→overcast→rain→clear; browser actual keys 4/5/6 and camera controls. Native/browser measured binding logs: clear 18000 lux/fog 0, overcast 5142.045 lux/fog 0.003, rain 2500 lux/fog 0.008; ambient 450/599.3182/630.

| Archive | SHA256 |
| --- | --- |
| [Native 15322378412](https://github.com/sguzman/open-city-project/actions/runs/46291910224/artifacts/15322378412) | 9eaf3d78282084231885a73d1ef0d6ab1ad047372144074364f316e92e92e5a5 |
| [Browser 15322866698](https://github.com/sguzman/open-city-project/actions/runs/46291910224/artifacts/15322866698) | b044f587e63a11932d69a81138d0aa5202a7b50d55f4152288c508053f42915c |
| [Review-only 15322956293](https://github.com/sguzman/open-city-project/actions/runs/46291910224/artifacts/15322956293) | 5ab06427de1c7026ea8964f4fe24c98aac9a081b44c97dcdc552285a76737081 |

All three archives independently SHA256/CRC checked, seven capture hashes and 26 package entries verified, no unlisted package files. Compared against B review package: all 19 asset files plus plan.tsv byte-identical. Four browser captures visually inspected (three same-camera weather states and overview). Clear bright blue, overcast subdued grey, rain diagnostic denser distance fog and darker surfaces; consistent geometry, visibly distinct weather. Mean absolute RGB channel differences excluding header: clear/overcast 34.68/29.69/31.99; clear/rain 48.69/41.25/41.58; overcast/rain 14.28/11.71/9.79. No actual cloud silhouettes, droplets, wetness or wind animation yet. Browser header corrected. Raw 60 software frame intervals recomputed: native median/p95 1894.41/2267.89 ms, browser 1399.15/1495.50 ms. Not a controlled performance comparison or D13 claim. WASM 76,490,884 bytes. No new production art, release or user QA. Next compare a bounded original procedural layered cloud technique with baseline, then implement state transitions; avoid changes to verified B/C baseline, keep cloud method provisional. C07-02/03 remain in progress.

## Layered cloud candidate and elapsed-time transition

[Cloud data](cloud-layer-study-v0.json), original procedural generation in `experiments/cloud-c/generate-clouds.mjs`. Two deterministic 256² RGBA alpha masks from seeded periodic multi-octave value noise with smooth interpolation and thresholds; no external artwork. Agent JS executed mask generation: layer mean alpha 0.20822 / 0.73261, nonzero pixel counts 24008 / 60669, opaque counts 6464 / 31852. PNG encoding/actual repeat generation pending CI. Two unlit alpha-blended horizontal planes at 72/105 m, 1500/1800 m extents, no shadows, visible from street camera only to preserve overhead inspection. Fixed original texture shapes, state-driven opacity and tint; cloud-cover scalar is not measured sky solid-angle fraction. No moving clouds, ray marching, volumetric scattering or cloud shadows. C toggles same-camera cloud-only comparison; native smoke cycles presets then runs the exact 20+30 s weather sequence; T starts elapsed-real-time interpolation with clamping and shortest-arc azimuth; 4/5/6 cancel and select exact states. Native and browser log midpoint, stage 2 and end; browser captures cloud-on/off and three presets. Native screenshot at end is rain diagnostic overview; prior B/weather-c preserved. Timing and captures pending; no hardware claim. Distinct C fixture `experiments/cloud-c`, same GLB archive and graphics lock. No new production art, rain particles or wetness/wind simulation. C07-02/03 remain in progress pending actual comparison.

### First candidate CI — compile failure and correction

Exact head 71585f327d22a4bf6ff774f70a1ac9ce44dbc723, [run 46293863960](https://github.com/sguzman/open-city-project/actions/runs/46293863960), native job 141443303456 and browser job 141443303163 failed with identical E0308 errors at both sun_vector call sites after switching to owned interpolated Weather snapshots. Corrected both to borrow the snapshot. Specification run 46293864044 passed. Both jobs independently generated identical PNG hashes (layer 0 `825b9c1d9a59f1f951a0ab0b1050a661444de64547236055e7e881ba475bc259`, layer 1 `1a106446fe7dcdbe9b51e87eb55e9ba4fe914d162f0cfb3d3a4d8447781d147b`), confirming standalone encoder/generation and cross-job repeatability; no rendered cloud evidence yet. Rerun corrected head; do not merge until runtime and captures are verified.

Second exact run [46295143561](https://github.com/sguzman/open-city-project/actions/runs/46295143561), head d558e3e01044b3b89cfa68f54696aab5bbe4f0c5, native job 141447302557/browser 141447302337 failed E0596: Bevy Assets::get_mut returns a mutable guard requiring mutable binding when assigning base_color. Both earlier borrow errors resolved. Corrected guard and avoid rewriting materials/visibility when unchanged; added explicit browser build pipefail and addressed wasm-only unused resource warning. Spec 46295143666 passed. No runtime evidence yet; new exact CI required.

Third exact run [46295722317](https://github.com/sguzman/open-city-project/actions/runs/46295722317) head dd909e8a238ba4d046e9d6b0b9c8f8e80909509c: native compiled, 4/4 tests passed, preset binding and real-time transition midpoint 10.558s, stage2 20.477s, end 50.529s passed; native final rain overhead screenshot rejected by unchanged >32 unique sampled colors gate (blank screenshot). Browser build and capture/transition steps passed; downloaded browser evidence 15324172659 SHA256 e54bd09e85d0d6692c20e502b176be17daa03cb40223879f903f9c63b694e401 verified CRC and eight screenshot hashes, inspected cloud-on and overcast images: clouds show visible pale layer and broad flat horizon edge, not convincing natural silhouettes. Cloud-on/off RGB mean absolute differences 5.287/0.261/2.789 across full captures. No production visual acceptance. Spec 46295722322 passed. Fix native capture protocol: after transition completes, switch to street and exact clear preset, allow five update frames before capture; retain blank-image check, require visible cloud and street markers. No changes to cloud geometry or weather physics in this correction. Native and browser exact rerun pending. Unrelated push-trigger sedan-manufacturing run 46295715285 reported failure with no jobs returned; not an observed sedan execution failure and not part of this fixture.
