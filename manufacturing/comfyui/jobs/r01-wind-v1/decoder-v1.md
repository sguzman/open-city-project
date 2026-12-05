# Decoder mechanism probe v1

Authorized follow-up to [official comparison](official-v1-results.md). Goal is causal localization, not an audio-quality candidate or model training. Retain ComfyUI and current checkpoint; alternatives are possible if decoder mitigation fails. One official AE load, exact previously successful 244/244 unmapped weight audit, bundled pinned MIT code, same existing venv, CUDA FP32, TF32 off. Shared loader extracted verbatim from owner-verified official probe, old case behavior preserved. No permanent change to model/package, no downloads except project revision.

Regenerate exact previous 258-frame latent from identical aligned reference, report comparison to prior full latent hash without falsely requiring identical numerical results across backends. Slice frames [96,160) (64 latent frames, 262144 samples, 5.9443 s, stereo 44100), aligned at latent and patch boundaries, to keep return small. Shortened context can affect boundary behavior, so only compare same-length cases; analyze central region excluding first/last 4096 samples or more and report sensitivity. Zero latent and time-constant per-channel mean of fixed latent are deliberately artificial mechanism probes, potentially OOD; no claim of quality. Decoder only, no diffusion sampler. Bottleneck noise regularization is 1e-3 in eval; disable solely on in-memory object and restore in finally. Model eval and FP32, no noise augmentation. No other edits. Use identical input tensor for on/off repeats and different RNG seeds. Save native float audio prior to any normalization and the three exact latent tensors, with hashes and per-case metadata.

| Case | Latent | Noise | Seed |
|---|---|---|---|
| fixed-on-a | fixed | on | 418201 |
| fixed-on-a-repeat | fixed | on | 418201 |
| fixed-on-b | fixed | on | 418202 |
| fixed-off-a | fixed | off | 418201 |
| fixed-off-b | fixed | off | 418202 |
| zero-off | zero | off | 418201 |
| constant-off | constant | off | 418201 |

Expected evidence: compare same-seed repeats first (determinism), cross-seed on/off differences second (noise effect), zero/constant off phase mean and phase-dependent energy third (bias independent of time variation versus input dependent). Assess absolute periodic power as well as relative and spectral grid; a near-silent output can make relative metrics misleading. Nonzero periodic output at zero latent indicates decoder generates phase-dependent waveform at that artificial input, not proof of universal additive bias. No exact training/repair claim; if result suggests noise-independent decoder bias, inspect decoder's learned token/mapping parameters and intermediate activations before modifying weights. If neither yields actionable repair after bounded study, evaluate alternative audio models in ComfyUI separately; no new weight download or model training authorized. 

Automatically export one verified ZIP to ~/Downloads, exactly 11 members (manifest, 3 latent arrays, 7 raw decoded arrays); reference retained privately and reproducible, no redundant WAV copies required. Approximately 14.9 MB uncompressed. Packaging-only recovery `--package BATCH_DIRECTORY`. New tests validate manifest, actual ZIP, idempotency and corruption rejection, Python syntax. Real GPU execution pending. No manual packaging or human listening yet. No production clearance.

## Verified CI and owner handoff

Exact implementation 3c2c2a2c40419df069cf2e44b7c51f22c52772a7 passed [specification CI 47569400361](https://github.com/sguzman/open-city-project/actions/runs/47569400361), job 145828502754, including decoder archive validation/idempotency/corruption rejection, bundled source fingerprints, strict mapping, and Python syntax. Native/browser regressions passed. Actual new decoder GPU cases have not yet run. With existing ComfyUI running, execute from any directory:

```sh
nix run github:sguzman/open-city-project/3c2c2a2c40419df069cf2e44b7c51f22c52772a7#comfyui-vae-decoder
```

Upload the automatically generated ZIP in ~/Downloads (11 members) or return exact terminal error. No listening, model downloads, separate source clone or manual file preparation. Owner delegates technical direction within bounded decoder study; no training or production promotion approved.

[Returned decoder results](decoder-v1-results.md): all seven GPU controls and automatic ZIP verified; stochastic noise ruled out as sufficient explanation, exact 8192-sample stationary-input repetition detected. Next bounded mapping/chunk-phase intervention study before alternate-model decision.
