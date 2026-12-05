# Bounded decoder intervention v1

Goal: test whether the learned output convolution bias or two-latent-frame chunk phase accounts for the periodic artifact, and whether either is a viable correction. Based on [decoder results](decoder-v1-results.md). One official model load, exact prior checkpoint and pinned source, 244/244 tensor audit, FP32 CUDA, TF32 off, inference noise off. Preserve the previous fixed latent slice [96,160), zero, and constant latent; verify full latent and compare fixed input/output hashes to prior run. No changes to installed package or checkpoint. Fail closed unless final decoder mapping is Conv1d 512 output channels, kernel 3, bias shape 512, stride16/chunk32/midpoint shift confirmed. Hash all model state before/after temporary interventions. Restore bias and noise flags in finally blocks.

Twelve raw outputs (three latent types x four cases):
- base: same 64-frame unguarded decoder call, no changes.
- bias-zero: same unguarded call with only the 512-element final mapping bias set to zero, then restore.
- even-guard: 2 latent frames of left and right context, decode 68 frames, crop exact 64-frame center.
- odd-guard: 1 latent frame left, 3 right, same total length, crop exact center. Changes chunk parity while controlling overall context length. Real adjoining reference latents for fixed case; identical constant/zero extensions for controls.

Phase-average candidate computed offline as (even+odd)/2; no redundant upload. The even-guard vs unguarded control estimates edge/context effects. Bias-zero should equal base minus the exact learned stereo 256-phase bias vector tiled across time (FP32 rounding tolerance); check identity before attributing any improvement. Export bias vector, fixed/zero/constant latent tensors, all outputs and manifest (17 files, about 25.4 MB uncompressed; no WAV duplicates). Automatic validated Downloads ZIP and packaging-only recovery. No new weights/training/public assets.

## Predeclared analysis and decision

Use central [16384,245760) frames of each crop, also report sensitivity to wider edge exclusion. Same mean spectral grid and absolute/relative phase power as previous study; report exact periodic lag residuals at 256/4096/8192. For fixed input compare central audio to exact matching input crop from original aligned reference. Report log-spectral distance, off-grid 997/2371 Hz tone amplitude error (measure on same central interval), and relative RMS change. Compare even/odd and average to even control, and bias removal to unguarded control. For screening, useful reduction means >=2 dB mean grid reduction and >=50% reduction in absolute patch-mean power, with no increase >0.5 dB log-spectral distance, no off-grid tone error deterioration >1 dB and no >10% RMS change versus the corresponding control. These are provisional engineering screens, not perceptual acceptance. Artificial zero/constant controls cannot establish audio fidelity. No output selected merely for OOD improvements. If no candidate passes fixed-reference screen, park this repair branch and move to alternate ComfyUI audio models (inventory and license review, no downloads without authorization). A passing candidate only permits further bounded generated-audio validation, not integration. 

## Verified CI and owner handoff

Exact implementation 695f8049a9bea4db132209bdb8a6ffffe918f799 passed [specification CI 47571832954](https://github.com/sguzman/open-city-project/actions/runs/47571832954), job 145836198113, including intervention manifest/ZIP tests, state-restoration metadata rejection, existing decoder archive checks and pinned vendor integrity. Native and browser regression checks passed. Actual model-state restoration and GPU interventions have not been executed in CI. With existing ComfyUI running, execute from any directory:

```sh
nix run github:sguzman/open-city-project/695f8049a9bea4db132209bdb8a6ffffe918f799#comfyui-vae-intervention
```

Upload the automatically generated ZIP in ~/Downloads (17 members) or return the exact terminal error. No manual file collection, listening, new weights, training or installed-package changes. Evaluate all predeclared fidelity gates before selecting any correction.

[Returned intervention results](intervention-v1-results.md): all twelve controls passed execution and archive validation, no correction passed artifact gates. Repair branch parked; [alternative model plan](alternate-model-v1.md). No rerun requested.
