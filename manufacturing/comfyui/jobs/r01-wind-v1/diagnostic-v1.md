# Stable Audio 3 quality isolation (R01)

Owner rejected both EQ variants: low-quality speaker-like metallic tone grows over time. Owner explicitly wants continued ComfyUI iteration and cause investigation. The recorded alternatives were unsuitable (Gravity Sound is a song, Anya_Media has unrelated environmental sounds). Stop that source route for now. No production promotion.

## Evidence and competing hypotheses
- Repeated spectral peaks around multiples of 44100/256 Hz across seeds suggest shared periodic structure. This does not identify the decoder, sampler, hardware precision, or playback chain as cause.
- ComfyUI issue https://github.com/Comfy-Org/ComfyUI/issues/15701 (2026-08-18, open report) describes distorted/compressed audio with identical model/workflow after upgrade; reporter found v0.29.0 clean. Issue https://github.com/Comfy-Org/ComfyUI/issues/16087 describes encode/decode destroying audio with the identical Small SFX model hash on CPU/MPS, v0.34.0. Neither proves a CUDA regression on owner v0.43.0.
- Official model card https://huggingface.co/stabilityai/stable-audio-3-small-sfx uses eight steps, CFG1 and pingpong in stable-audio-tools. Current ComfyUI reference uses LCM/simple; do not assume exact numerical equivalence. Official post-trained model guidance https://github.com/Stability-AI/stable-audio-3/blob/main/docs/workflows/inference.md says CFG and negative prompts do not affect post-trained checkpoint in its reference implementation. Do not randomly raise CFG. More steps is an experimental perturbation, not guaranteed improvement.
- Upstream v0.43.0 nodes_audio.py blob 5cce09c65e5c388c5b6b177e3d67d4a5ec8f4826 exposes LoadAudio, VAEEncodeAudio, VAEDecodeAudio and SaveAudio; roundtrip bypasses text encoder and sampler. Decode scales unusually loud audio by std*5 floored at 1.0. VAE source blob 8be36d6eeff027953dc57f391ff3b64c0f9336d6 includes strided transformer stages; do not assert the 256-sample grid is a specific stage without evidence.

## Six-case diagnostic batch (same models, no downloads)
Baseline: exact first v1 prompt/seed/settings. 16 steps: only step count changes. Short 12s: duration and matching length token change. Neutral prompt: only positive text changes. I/O control: stationary synthetic original broadband noise plus two off-grid tones (997,2371 Hz) through LoadAudio -> SaveAudio. VAE roundtrip: same input through existing checkpoint VAE encode/decode -> SaveAudio, no sampling. Reference WAV included. The fixture is a diagnostic signal, not intended for listening as a wind asset. All six outputs and manifest stay local, no raw public ingestion. Uses local server upload for unique original WAV input; never overwrites existing input. Owner's existing version/settings unchanged. No GPU runs in CI. Actual server API upload/schema check pending.

Interpretation: compare I/O control to WAV to isolate save/load, compare roundtrip to I/O control using aligned decoded spectra, time-resolved comb prominence, envelope, reconstruction error and listening. If roundtrip reproduces shared metallic peaks while I/O is clean, local VAE path implicated (not automatically entire model). If clean, focus on sampling/conditioning or latent distribution; clean roundtrip does not exclude decoder behavior on generated latents. Baseline repeat checks persistence; compare steps and duration/prompt individually, not claim seed invariance across lengths. If unresolved, later test isolated earlier ComfyUI version and official inference, with same weights where compatible; do not change installed package or request extra model before evidence.

Run pinned repo app after specification CI verifies, from any directory, ComfyUI already running: `nix run github:sguzman/open-city-project#comfyui-wind -- --diagnostic --run`. Return reference.wav, six FLACs, manifest.json. No additional installation or model download. Existing runner progress logs apply. 

## CI and owner handoff

Exact diagnostic implementation c464f83bede1b502167d95b8e51b119c0a504101 passed [specification CI 47542496363](https://github.com/sguzman/open-city-project/actions/runs/47542496363) (job 145743684378): deterministic fixture and diagnostic graph assertions, ordinary three-job mock with progress checks. The six-case upload and local diagnostic execution are not end-to-end tested. Native/browser regression passed. Start existing ComfyUI, then from any directory:

```sh
nix run github:sguzman/open-city-project/c464f83bede1b502167d95b8e51b119c0a504101#comfyui-wind -- --diagnostic --run
```

Return the eight files from the printed private batch directory, or exact terminal error. No model downloads or package changes. Nix may fetch pinned source/runtime. Preserve original v1 batch.

## Returned diagnostic evidence

All six local cases completed with live progress and exact file hash verification. [Measured results and source-level investigation](diagnostic-v1-results.md) identify patch-synchronous artifacts introduced by the VAE-only path, while I/O is sample-exact. Next isolate execution precision/runtime implementation; no production acceptance.
