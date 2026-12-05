# Official SAME-S implementation comparison v1

Two isolated CUDA FP32 processes in existing ComfyUI venv, same SHA-verified checkpoint, same reference cropped to exactly 258*4096 frames, same seed, TF32 disabled in both. Compare unnormalized native float waveform and latent, WAV for listening. No new model weights or installation. Source-only shallow Git fetch of Stability-AI/stable-audio-3 commit 4007b6f2987bcb760626c2b4ae3e3541753984e9; eight exact Git blob checks. Official package's eager top-level import bypassed to load only AE modules; no upstream module edits. Existing dependencies imported before running, fail closed if missing. Both runs share installed Torch, not upstream pinned Torch 2.7.1. Direct official config was not accessible on fresh retrieval; architecture explicitly reconstructed from ComfyUI small VAE detection and inspected official class signatures. Strict bidirectional mapping of every pretransform.model.* checkpoint tensor to every official AE state_dict key/shape; exact name preferred, single wrapper removal and weight norm aliases only. No skipping or random initialization allowed. Audit mismatch stops; may need narrower validated alias or config correction before comparison. Both cases save raw before output normalization (no guard applied; comparison with previous results should account for that). No actual official import, mapping or CUDA test performed by CI. No claim of fix. Automatic ZIP to Downloads includes only ten expected outputs; packaging-only recovery; source checkout excluded. Source code fetch may be needed, no model weights fetched. Existing server may retain VRAM. No automatic restart, pip or package modifications.

Next: verify CI markers OCP_AE_COMPARE_VALIDATION_PASSED and OCP_AE_STRICT_MAPPING_PASSED, then pinned owner invocation. Analyze output hashes, paired latent difference, comb prominence and phase power; if architecture audit fails, fix based on error rather than guessing. If both clean/dirty, interpret only for these implementations, config and runtime.

## CI and owner handoff

Exact implementation f5ad79134e4c263e67caef566caaabe01d8d0f10 passed [specification CI 47553180232](https://github.com/sguzman/open-city-project/actions/runs/47553180232), job 145777272967: official comparison validation, strict mapping unit tests, ZIP validation, existing precision and wind mock tests. Native/browser regression passed. No actual official import, real checkpoint mapping, or CUDA inference exercised in CI. Start existing ComfyUI; from any directory run:

```sh
nix run github:sguzman/open-city-project/f5ad79134e4c263e67caef566caaabe01d8d0f10#comfyui-vae-official
```

The app acquires pinned official source (not model weights), runs both cases and automatically verifies and writes a single ZIP in ~/Downloads; upload that file, or return exact error. No manual packaging, model download or package changes. Existing checkpoint reused. This compares implementations; not training a new autoencoder. If the reconstructed architecture fails strict tensor audit, stop and inspect error before proceeding.

## Acquisition timeout correction

Owner attempt verified checkpoint but separate shallow Git fetch hit 120 s timeout; neither GPU case ran. Replace separate network fetch with exact selected upstream MIT source files bundled under manufacturing/comfyui/vendor/stable-audio-3, including original copyright/license. All eight Python blobs plus license checked locally at runtime and in CI. No changes to either inference case. No runtime Git dependency or separate source download; Nix still needs the updated project revision. CI pending; first official GPU run still unverified. The previous fetch-based command is superseded.

## Bundled-source verification and replacement invocation

Exact correction 5d2417602ba3812990bfd76c0d57815cb7e4a082 passed [specification CI 47565284687](https://github.com/sguzman/open-city-project/actions/runs/47565284687), job 145815527459, including all nine upstream blob checks, mapping, result validation and ZIP tests. Native/browser regressions passed. With existing ComfyUI running, execute from any directory:

```sh
nix run github:sguzman/open-city-project/5d2417602ba3812990bfd76c0d57815cb7e4a082#comfyui-vae-official
```

Upload the automatically generated ZIP in ~/Downloads or return exact terminal error. This replaces the prior Git-fetch command. Nix still fetches the updated project revision, but there is no separate source clone or model download. Actual official imports, strict checkpoint coverage and GPU execution remain pending. No manual packaging or installation changes.

[Returned official comparison results](official-v1-results.md): actual dependency imports, strict 244/244 mapping, both CUDA cases and automatic ZIP succeeded. Identical latents and almost identical waveforms retain shared patch-rate artifact; next isolate decoder mechanism. No further owner run until prepared.
