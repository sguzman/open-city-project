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

## Combined runtime preflight — 2026-11-29

Read exact existing graphics Cargo.toml/Cargo.lock and isolated audio Cargo.toml/Cargo.lock. Graphics lock blob d44daf836299e8631255e369069dc6c5316cd7d8 (518 package records across targets), audio lock blob 0b1c00bb7de07404e19b1c8534fcbcdf89427875 (235 records). Both pin Bevy =0.19.1; audio also pins wasm-bindgen =0.2.130. Exact package-name/version/source inventory comparison in agent JS found 19 audio-only names (18 external, one local audio fixture); 10 additional versions for names also present in graphics (jni 0.21.1, windows-sys 0.45.0, windows-targets 0.42.2 and seven corresponding Windows target packages). Audio-only external packages: alsa 0.11.0, alsa-sys 0.4.0, bevy_audio 0.19.1, cesu8 1.1.0, coreaudio-rs 0.14.2, cpal 0.17.3, dasp_sample 0.11.0, hound 3.5.1, mach2 0.5.0, num-bigint 0.4.8, num-derive 0.4.2, num-integer 0.1.47, num-rational 0.4.2, objc2-audio-toolbox/avf-audio/core-audio/core-audio-types 0.3.2, rodio 0.22.2. This is an inventory, not a resolved combined dependency graph or redistribution audit. No manifest or lock changed.

### Proposed minimal integrated diagnostic

- Preserve all prior graphics and audio fixtures. Use a separate candidate crate with graphics feature set plus bevy_audio and wav; preserve the existing graphics lock as a seed, resolve only in the isolated workspace. Review package/feature/target diff against both verified graphs; pin the resolved candidate only after evidence, then repeat locked. Do not assume the two existing lockfiles can be concatenated or that all target-only packages enter Linux/WASM builds.
- Generate only the existing original 48 kHz stereo bed with recorded SHA256 2f510439dd504ba712d2767251c84200660f998b281eb755ef64f45a35d778c0; one looping nonspatial AudioPlayer, no duplicate of correlated wave/wind cues. Reuse isolated decode/sink lifecycle, native null ALSA and trusted browser activation evidence. Browser must load WASM before a deliberate Start button; open the audio engine synchronously on trusted click, not via unattended autoplay. Verify combined graphics still renders and remains interactive after activation. If simultaneous Bevy initialization cannot be proven, keep this as a separate experiment; do not promote a fallback as full integration.
- Provide explicit diagnostic listener locations matching the five approved policy fixtures rather than using overhead inspection camera as a physical listener. Consume the current weather snapshot; convert renderer z to region y by +66 only when using actual world coordinates. Test exact logical gains for all 15 fixture/weather combinations against the existing validator, mute and restore, cap and finite values, bounded smoothing at state/zone changes. A muted or unavailable sink must not change weather or simulation. Verify actual sink gain/position and loop lifecycle; distinguish native null-output and browser trusted activation from human audible quality. Preserve both source archives, no production sound catalog promotion, new external samples or cloud renderer changes.
- Acceptance: separate exact native/browser CI; actual integrated engine screenshot/geometry markers and audio sink lifecycle, archive/lock/hash checks, review-only artifact, no deployment. Rights-reviewed distinct production wave/wind clips and actual audible/hardware QA remain later gates. This is a planning preflight only. Wait for exact PR #33 runtime acceptance before implementation on its verified base.
