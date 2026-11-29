# C06 — R01 diagnostic zone mix V0

Status: reversible isolated audio policy study, not a production soundscape or engine integration. No external samples, ComfyUI weights, new dependencies or catalog cue promotion.

[Policy](audio-zone-study-v0.json) · [Validator](../../../../tests/r01-audio-zone-study-v0.mjs)

## Existing evidence and integration path

The repository already has [original deterministic PCM/WebAudio feasibility](../../../../milestones/M01-asset-laboratory/audio-feasibility.md) and [locked native/browser Bevy audio feasibility](../../../../milestones/M01-asset-laboratory/bevy-audio-feasibility.md), including tested trusted browser activation, actual decoder and sink lifecycle, native null PCM and byte-identical package repeat. Do not rerun those isolated checks without reason or infer physical audible playback. The main graphics graph deliberately has no audio feature.

This study binds the planned SND-001 wave and SND-002 wind cues to approved beach Z01 and promenade Z02 rectangles, using distance to rectangle rather than a point source. Linear bounded attenuation is continuous across the zone boundary and fade cutoff. Wind gain scales with magnitude of explicit east/south weather wind, with an ambient floor; no feedback to weather, movement or gameplay. Use region metres (renderer z=y−66). The upper combined linear gain is 0.26; this is a diagnostic scalar, not a calibrated sound-pressure level. Original combined bed cannot represent distinct independent wave and wind recordings; until distinct original/rights-cleared clips exist, map the combined gain to one original diagnostic bed, do not duplicate correlated signals. Preserve the planned cue catalog.

## Analytical evidence

Exact validator body executed with the fetched source data in agent JS: 15 listener/weather combinations, 2709 grid checks, continuity, monotone falloff and wind response, 6 invalid policies rejected. Standalone Nix CI subsequently passed. Run `node tests/r01-audio-zone-study-v0.mjs`. No measured stereo mix or physical sound output.

## Next bounded integration

After weather-C gate passes, select the smallest integration experiment. Browser can use the existing original PCM and WebAudio after trusted user activation as a separate diagnostic layer; native can use the already locked isolated audio fixture. For actual integrated Bevy audio, establish a separate candidate graph with existing exact graphics and audio versions; inspect lock diff, run native/browser and trusted initialization tests before promotion. Do not silently change the graphics lock or assume an independent audio app proves combined runtime behavior. Rights review of any exact ComfyUI model, weights and output terms remains required. If unavailable, keep original synthetic signals in feasibility only. Audible QA and D13 remain open. No deployment.

Restart: independent of weather PR #31; finish its exact CI and capture verification before combining.

## Executed policy evidence — 2026-11-29

[PR #32](https://github.com/sguzman/open-city-project/pull/32) merged c5628786144d99dfe5d99750c51c60e62fa97911; exact head a8ccb3adfb8442a419971e1de923b77201a2eaa2. [Nix specification run 46292228863](https://github.com/sguzman/open-city-project/actions/runs/46292228863), job 141438174728 passed. Readback of the job log explicitly confirms OCP_AUDIO_ZONE_STUDY: grid_checks=2709, fixture_checks=15, continuous=true, negative=6. This completes analytical diagnostic policy, not C06-03 integrated soundscape or C06-02 external rights review. Original planned cue catalog and graphics/audio dependency graphs remain unchanged. No audible verification or human action at this gate.
