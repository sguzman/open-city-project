# Stable Audio Open 1.0 — first wind comparison

Owner acquisition succeeded; see [receipt](alternate-model-v1-preflight-results.md#returned-acquisition-receipt). Reuse exact installed files and rehash before queueing. No new models, custom nodes, package modifications or remote inference. Owner-local ComfyUI 0.43.0. License acknowledgment recorded; output distribution rights and perceptual approval remain separate. Private candidates only.

Native template blob 2452ecde47d32d0efd8109b393e7aa336ff0357e, sampler dpmpp_3m_sde_gpu, exponential, 50 steps, CFG4.98, T5-base stable_audio/default. Use previous wind prompt/negative exactly, duration 24 seconds, batch 1, two seeds 418201/418202. StableAudio1 model_base.py at v0.43.0 blob 0461db1fe591e4fd3e639169dee3327cf1adfe75 derives default seconds_total from latent length and seconds_start=0; follows template without additional conditioning node. AudioOobleckVAE in comfy/ldm/audio/autoencoder.py blob 3c7b419063bfa6178347540e49d3dea5e3e81ac2, strides [2,4,4,8,8], convolutional decoder; comfy/latent_formats.py blob 0e7fba91230f63c9d6f019ed85de3a156312da2c declares StableAudio1 64 channels and temporal ratio2048. Actual model loading still needs local execution. Unlike SA3 SAME-S, no 256-sample unpatching architecture expected. Native stochastic VAE encode and SaveAudio normalization mean not exact isolated FP32 comparison.

Four sequential cases: lossless reference I/O, VAE encode/decode reference, two wind candidates. Same deterministic 24s reference as prior diagnosis. Graph and job configuration committed; shared proven batch runner extended via explicit alternate profile rather than duplicating network/queue handling. Full graph validation before submitting; refresh LoadAudio options after unique local fixture upload. Exact checkpoint and encoder files at acquired package-local names; fail closed if paths/hash or graph options mismatch. Original FLACs (stereo 44100 Hz, 23–25s allowed) and reference WAV, manifest with actual graphs, seeds, hashes and timings; automatic verified six-member ZIP to Downloads, packaging recovery via --package. Mock FLAC header tests do not exercise actual FLAC encoding. No blind retry after queue failure. No public audio publication.

Analysis: verify archive, decoded PCM versus reference for I/O control; compare roundtrip on common aligned length, spectral and periodic phase power at 256/2048 samples and harmonics, inspect 997/2371 Hz tones, clipping, signal variance and spectral balance. Compare both generated outputs with prior rejected wind, not assume model switch fixes perceptual defect. Owner listening gate for promising candidates before integration. If no useful candidate, decide whether to park wind rather than start unbounded model acquisition. No production clearance. CI and actual GPU execution pending.

## Verified CI and owner handoff

Exact implementation a3eb4c628d21a38c1fad8958ec0d36342e61530f passed [specification CI 47588192824](https://github.com/sguzman/open-city-project/actions/runs/47588192824), job 145888096763, including OCP_OPEN_WIND_BATCH_PASSED, existing wind regression and ZIP validation. Native/browser builds passed. Actual GPU inference is untested. Start existing ComfyUI and run from any directory:

```sh
nix run github:sguzman/open-city-project/a3eb4c628d21a38c1fad8958ec0d36342e61530f#comfyui-open-wind -- --run
```

Upload the automatically generated six-member ZIP in ~/Downloads or return the exact terminal error. No additional model downloads, installation changes, or manual packaging. Four sequential cases; no listening required until returned audio has been analyzed. Packaging-only recovery supported by the same pinned app with `-- --package BATCH_DIRECTORY`. No production rights or quality clearance yet.

[Returned results](open-wind-v1-results.md): actual four-case batch and PCM I/O validated; original grid substantially reduced, different 2048-period structure and test-tone fidelity limitation remain. Two gain-only, matched-RMS private previews supplied for owner listening. No additional inference required; no promotion before approval.

Owner rejected both gain-matched previews on 2026-12-06 because the digital metallic interference-like texture persists, not because wind drones. See [perceptual rejection](open-wind-v1-results.md#owner-perceptual-rejection--2026-12-06). Bounded alternate model branch parked, no production audio or additional downloads.
