# Diagnostic batch v1 — returned evidence (2026-12-05)

Owner ran pinned c464f83bede1b502167d95b8e51b119c0a504101 on ComfyUI 0.43.0. Both published model SHA256s verified in returned preflight. All six graph executions completed; real reference upload, VAE-only execution, per-node WebSocket progress and collection succeeded, batch 27.7 s including preflight. Returned manifest and all seven files independently read from attachments; SHA256 matched every declared file, complete PCM16 decode, stereo 44100 Hz. No local absolute paths, prompt IDs or private audio bytes published.

| File | SHA256 | Frames | RMS (full scale) | Peak (full scale) | Mean grid excess dB |
| --- | --- | ---: | ---: | ---: | ---: |
| reference.wav | 099f58898fb96396b4e54570b1940984ad0a65b150aa8bd313eb1ccfbcf14be9 | 1058400 | .048719 | .184479 | .14 |
| io-control.flac | 42acf7c2cb8cd98f804258eb062cf54201607df690ebb36badad74c65a0b5a49 | 1058400 | .048719 | .184479 | .14 |
| vae-roundtrip.flac | 8a12769890e386275437c619a0eb99df0288e3696a6a8f2f90e62c2cf6f41cfb | 1056768 | .047411 | .227539 | 3.86 |
| baseline.flac | 709ec0da02f0f01ebda9a362be3fb3e2648d970c0a934740f6c5c282ba15c59b | 1056768 | .021452 | .158203 | 4.50 |
| steps16.flac | 321d8131ddbd2d92b6da68fa2dd3f4d144438925c1d47f0500dcae5a0015f035 | 1056768 | .029962 | .322266 | 4.70 |
| short12.flac | f2cc7d0eee7fa0cc25a035bb6a11773126856d724bd2239ce7e74a03adcd2240 | 532480 | .024593 | .302734 | 7.64 |
| neutral24.flac | 7d4c4912b27691ec534e0e57bea6c583cd7604e1d7593f9fac2fe6acaf35b5ad | 1056768 | .041685 | .523438 | 4.06 |

Exact sample comparisons: reference WAV vs I/O FLAC 2,116,800/2,116,800 int16 values identical; baseline vs prior wind-418201 FLAC 2,113,536/2,113,536 values identical (container metadata SHA256 differs). Roundtrip bypasses sampler and text encoder; 1632 fewer frames than reference, length quantized to 4096 samples. Not aligned reconstruction error claim; unaligned waveforms unsuitable for direct SNR.

## Reproducible measurement

Decode all stereo PCM16, divide by 32768. Welch per-channel PSD using scipy.signal.welch, fs=44100, nperseg=16384, default Hann, half overlap, constant detrend, mean across channels. Compute d=10*log10(PSD+1e-20); subtract scipy.ndimage.median_filter(d,size=61). At each integer multiple k*44100/256 in 2000–11000 Hz inclusive, round to nearest FFT bin and take maximum excess over center +/- one bin. Average those 52 values. Metric is a local comb-prominence indicator, not a perceptual quality score or proof of all metallic sound. Baseline, steps16, short12 and neutral24 respectively have 1.02%, .14%, 95.68%, .03% total PSD energy below 100 Hz; short12 is mainly bass rumble, neutral24 predominantly high-frequency (94.73% above 2 kHz). None establishes improvement.

Independent phase-locked check: discard first/last 44100 frames, truncate remaining length to multiple of 256; reshape into (patch count,256,2); mean across patch count and compute RMS of mean patch. Compare coefficient of variation of per-phase mean square pooled over patches/channels.

| File | Mean patch RMS | Phase mean-square CV |
| --- | ---: | ---: |
| reference / IO | .000760 | .01469 |
| VAE only | .010386 | .19661 |
| baseline | .002202 | .14724 |
| steps16 | .002947 | .19622 |
| short12 | .001121 | .03331 |
| neutral24 | .008946 | .25867 |

Thus VAE adds a deterministic-looking patch-period component and phase-dependent energy even to stationary input; no proof of deterministic repeat of VAE-only path yet. Four-second contiguous patch windows (689 patches each) of VAE output: periodic mean-patch power / total power 5.05,4.89,4.51,4.76,4.91,4.90%; reference .11,.15,.13,.11,.13,.12%. Baseline absolute periodic RMS .00189,.00373,.00322,.00255,.00119,.00064 (not monotonically growing); earlier owner perception of swelling speaker-like quality is not fully explained by this measure. No additional owner listening approval or production promotion.

## Source-level match and next controlled intervention

Verified ComfyUI v0.43.0 source `comfy/ldm/audio/vae_sa3.py` Git blob 8be36d6eeff027953dc57f391ff3b64c0f9336d6: SA3AudioVAE uses PatchedPretransform(channels=2,patch_size=256), reshapes stereo samples to 512 channels per patch and inversely rearranges decoder output to waveform. Encoder/decoder stride 16 -> 4096 waveform samples per latent frame. Patch rate exactly 172.265625 Hz at 44100. This strongly links recurring comb to patch-synchronous reconstruction artifacts, not proof the reshape operation itself is erroneous. The pretransform source at v0.29.0 is identical blob, so a regression if present could be elsewhere in runtime/precision/weight loading. `comfy/sd.py` v0.43.0 blob 53172683d3593b427ef988a22d8c87aca90d55db selects bfloat16/float16/float32 working dtypes and logs actual VAE load dtype. Exact owner dtype unrecorded. Some output peaks lie on a coarse numeric grid but that alone does not establish precision as root cause.

Upstream issue #15701 is open; reporter says reverting to 0.29.0 resolves audio quality regression. #16087 is open; reporter with same checkpoint SHA reports VAE failure on CPU/MPS in v0.34.0, force-fp32 and fp32-vae did not help in that environment, official stable-audio-3 package did. Neither independently verifies CUDA behavior here. See https://github.com/Comfy-Org/ComfyUI/issues/15701 and https://github.com/Comfy-Org/ComfyUI/issues/16087 .

Next: prepare a repository-contained isolated same-source VAE precision/control experiment (record actual device/dtype; compare existing default with explicit fp32 VAE, same reference, same checkpoint). Avoid modifying installed Stability Matrix or downloading model duplicates. If no improvement, isolate known earlier release vs installed runtime and official implementation using existing weights where technically compatible, pin source/dependencies, avoid automatic invasive changes; verify actual support before owner run. Prefer bounded batch with reference, default/FP32 roundtrip and generated wind only when promising. Do not merely change sampler/seed or blindly EQ. No new generation requested until complete repo runner and tests. Root cause within autoencoder path implicated, exact component and remedy unverified. No public upstream issue filed or raw audio published.

Follow-up implementation: [isolated VAE precision v1](precision-v1.md). Same reference, explicit fp32 versus isolated default, common disabled dynamic VRAM; no claim that isolated default exactly matches server allocator path. Actual dtype and source fingerprints recorded.
