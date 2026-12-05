# Wind batch v1 returned-audio inspection

Owner returned three FLACs and the original manifest from local ComfyUI 0.43.0; all three SHA256s match exactly, decoded stereo PCM16 44100 Hz, 1056768 frames (23.962993 s). Model hashes match job.json. All generated assets remain private pending rights review. Owner reports mostly good but metallic tone. Preserve exact private originals; no public binary ingestion or raw prompt IDs/local paths.

| Seed | SHA256 | Peak linear | RMS linear | Stereo correlation | Energy below 100 Hz |
| --- | --- | ---: | ---: | ---: | ---: |
| 418201 | b1b6f8f6d9637ae66e80104290baefe23cf37250eeb95de1334004eb94c6a353 | .1582 | .02145 | .8125 | 1.02% |
| 418202 | bad283566c1d22f1a0c1351ccf4e86e64ac41dad1a15f418681a0a753bba654c | .1621 | .02107 | .6382 | 5.02% |
| 418203 | fbcacee438a60873b7159bfe2d9712758661471908bc0a9a2e09ceaec7f9b47b | .6211 | .06029 | .3723 | 92.62% |

Welch 16384 Hann segments, half overlap, per-channel PSD averaged. Recurrent narrow peaks across seeds align with multiples of 44100/256 Hz, particularly above 2 kHz. This is consistent with shared generation/decoder artifacts, not proof of causal source. Seed 418203 dominated by sub-100 Hz energy, reserve it; 201 and 202 selected provisionally for equal-level A/B comparison. No regeneration requested.

[Exact filter recipe](demetal-v1.json): FFmpeg 7.1.5 inspection environment; 70 Hz highpass, 6500 Hz lowpass, thirteen -6 dB parametric cuts 36 Hz width centered on selected common peaks; fixed gain from original/filtered RMS (+0.329 and +0.665 dB). Output FLAC 16-bit at native 44.1 kHz, no loop/crossfade or game integration. Before/after mean local spectral excess at target bins relative to 61-bin median-smoothed PSD: 201 5.559 -> 0.575 dB; 202 5.388 -> 0.383 dB. Filtered peak .1604/.1653 and RMS .02162/.02125. Exact inspection output hashes in recipe. Private filtered FLACs supplied to owner in chat; regeneration via repo app from matching originals, actual FFmpeg version recorded, cross-version byte identity not promised. Neither candidate perceptually accepted yet. No claim that EQ removes all metallic character. Owner listening selects whether to proceed or revise generation.

Logging change 2cb5bc2 had no specification run on push (only unrelated failed sedan workflow). This change touches flake.nix to exercise existing spec check; live websocket still unverified. Filter commands executed successfully in inspection container; repo wrapper not yet executed in Nix.

## Second owner listening review — 2026-12-05

Both filtered clips still exhibit a metallic, low-quality-speaker-like tone which starts low and grows in volume. Neither is accepted. A separate inspection of the original three clips used mono-average STFT, 8192-point Hann window, 6144 overlap, grouped by four-second intervals. Seed 418201 stereo RMS is approximately .0178, .0302, .0281, .0228, .0122, .0083; seed 418202 .0137, .0267, .0259, .0233, .0206, .0108. Recurrent peaks at 3962, 3618, 5168 and 5340 Hz become more prominent relative to the local spectral median toward the tail in some intervals. These observations are consistent with the report but do not establish the perceptual cause. No further blind EQ iteration or rerun of the same graph. Keep all exact private originals and derivatives as a rejected experiment; no promotion. Explore actual recorded wind under existing source policy. ComfyUI pipeline remains useful for other appropriate cues, with unchanged rights and quality gates.
