# Official implementation comparison — returned evidence (2026-12-05)

Owner ran bundled-source correction 5d2417602ba3812990bfd76c0d57815cb7e4a082 successfully. Both CUDA FP32 cases completed; bundled source verification and dependency preflight passed. Official AE loaded 244/244 checkpoint tensors, exact names, no remapping. Flash Attention absent, official fallback available; legacy weight_norm deprecation only. Both same installed Torch 2.15.0+cu132/CUDA13.2, RTX3090, seed418201, TF32 matmul and cuDNN false, exact aligned reference 1056768 frames (258*4096), stereo44100. No new weights or installed-package changes. Strict mapping supports the reconstructed architecture but does not prove every configuration value equals an independently verified original config.

Archive CRC and exact ten expected members verified; manifest and case JSON equal, all declared file hashes verified, raw float values finite, 2,113,536 PCM16 samples each equal round-to-nearest clipped raw audio. Latents finite, shape1x256x258, exactly equal all 66,048 float32 values and byte hashes. Original output files remain private; no raw audio/model weights published.

| Case | Float RMS | Peak | Grid dB | Patch power % | Phase mean-square CV |
|---|---:|---:|---:|---:|---:|
| Aligned reference PCM16 | .048755079 | .184478760 | .137469125 | .024236622 | .014782923 |
| ComfyUI | .047280319 | .245444730 | 3.281648406 | 4.399104531 | .194642399 |
| Official | .047280710 | .245456263 | 3.281663278 | 4.400015174 | .194621080 |

Decoded pair Pearson r=.9999825983492721; RMS difference .000278911915822513, max absolute .00210200622677803; difference RMS relative to Comfy signal -44.58427 dB. This is not exact decoder equality but both share the artifact to extremely close magnitude. Reference to reconstruction (unaligned direct waveform) Pearson ~.40045; do not label this as alignment-corrected fidelity. Both native outputs retain patch comb; switching to official implementation alone does not fix this tested checkpoint/config/runtime. Shared model/architecture or shared execution backend is favored over ComfyUI-specific port error. Full text-to-audio generation not compared; no proof all audible issues share one cause, no listening clearance.

Hashes:
- Checkpoint ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515
- Aligned reference 83c89474b155ff0e3efc4521bbe32ef5a20d024d243fb3ab392b4044f3fd2382
- Both latent 58a6213843fb2e4078299a2743239f3b88b615bb9b275525884e5f330ec339e1
- Comfy float 985799c921560f391570edf66989363256b4879a92debb845ebeab9d4cca8a35, WAV 8bc57bb064a9df57f506d5bf81c0d23abd1788d5c92990da3be1ea18bdf806ce
- Official float f920fd581d9ba3220e5faa5348a60032087f34215b266866ccb448d42b767a67, WAV 5ede05bd8eab705f8910644c17bb426c932a22662adb1d53fc7566e36620ff7f

Metrics identical to precision-v1-results.md: Welch16384, Hann half overlap, channel mean PSD, subtract median filter61 in log domain, average max ±1 bin for harmonics12..63; patch power uses first/last 44100 trimmed, remaining truncated to 256 blocks, mean patch squared divided by mean trimmed signal power.

## Additional offline localization: coherent patch bias

Use phase-aligned blocks from sample 44288 through floor((N-44100)/256)*256 exclusive. Split official reconstruction blocks into six nearly equal contiguous groups. Compute stereo mean patch per group. Patch RMS .00995764,.00979320,.01011792,.00994809,.00979379,.01017928; pairwise Pearson correlations .9895–.9954. First-half mean vs second-half mean r=.99595562. Subtract first-half mean patch from second half (analysis only, no exported listening candidate): held-out comb prominence 3.44961 -> -3.50055 dB; mean patch power 4.40565% -> .03736%; RMS .04742310 -> .04637535. This isolates a large phase-locked additive component on the stationary fixture. Negative prominence denotes local notch, not proof of perceptual restoration. Not proposed as a production filter.

Cross-file test: subtract each channel DC from first-half official template and each target mean patch; least-squares single scalar projection s=sum(template*targetMean)/sum(template^2); compute Welch prominence on phase-aligned cropped waveform before/after subtracting fitted s*template. Since scalar fitted on target itself, this is an exploratory attribution measurement, not held-out mitigation.

| Earlier file | Template r | Scale | Grid dB before | After |
|---|---:|---:|---:|---:|
| reference.wav | .06799 | .00516 | .1811 | .1812 |
| vae-roundtrip.flac | .98432 | 1.02952 | 3.9669 | -2.5144 |
| baseline.flac | .28755 | .06385 | 4.6178 | 3.9294 |
| steps16.flac | .30553 | .09078 | 4.8991 | 4.6050 |
| short12.flac | .46733 | .04414 | 7.6700 | 7.1114 |
| neutral24.flac | .54062 | .48781 | 4.1984 | 3.4941 |
| wind-418202.flac | .33347 | .08761 | 4.2886 | 3.5692 |
| wind-418203.flac | .42706 | .12084 | 5.5167 | 4.9079 |

Earlier files read from mounted private attachments, hash prefixes match recorded input identities. Template explains much of fixture roundtrip periodic component, but only part of generated-wind comb. Do not repeat rejected EQ approach or claim a universal fixed waveform can solve the problem. No new audio derivatives produced.

## Next bounded experiment

Inspect the pinned official decoder and bottleneck, then construct decoder-only probes reusing exact existing checkpoint: fixed encoded fixture latent, zero latent, constant latent (time mean across encoded reference), and same fixed latent with inference-time bottleneck noise enabled versus disabled, both repeated seed controls. Optional phase-shifted aligned fixture roundtrip if needed to distinguish input-following from patch-locked components. Preserve same FP32/TF32-off device/runtime and exact weight audit. Record latent and decoded hash, fixed patch mean and phase-dependent variance; compare across cases. Need distinguish decoder intrinsic bias (even without varying latent), latent-dependent patch texture, and stochastic bottleneck contribution. Silence/constant latents may be out-of-distribution: interpret as mechanism probes not audio quality. No training or permanent model mutation authorized; temporary changes only in isolated process, no new weights. If evidence warrants, propose reversible decoder-level correction validated on multiple real generated latents and unseen controls before owner listening. Keep all human handoffs automatic Downloads ZIP. No immediate owner task; actual root mechanism and remedy still unverified.
