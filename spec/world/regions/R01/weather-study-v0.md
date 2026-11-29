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

Use Bevy 0.19.1 distance fog API (https://docs.rs/bevy_pbr/0.19.1/bevy_pbr/struct.DistanceFog.html). Apply immutable snapshot elevation/azimuth to sun direction, cloud fraction to diagnostic light intensity and sky tint, and fog extinction directly to exponential distance fog. Preserve the B geometry/GLBs/lock and create a new staged executable. Clear state's light orientation now follows the explicit weather contract rather than B's arbitrary diagnostic vector; B unchanged. Rain state is a lighting/fog stress fixture only, not falling rain, wet materials or wind simulation. No final weather palette, production cloud method, physical scattering or transition animation claimed. Actual visual comparisons and API compatibility pending CI. Native smoke cycles 4/5/6 equivalents automatically before capture and timing; browser tests real key presses and captures three states from the same street camera. Browser screenshots should be inspected, byte inequality alone is insufficient. C07-02/03 in progress; further cloud comparison and transition runtime work remain. Corrected header for new fixture.
