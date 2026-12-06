# Stable Audio Open 1.0 — first wind comparison results (2026-12-05 local)

Exact owner implementation a3eb4c628d21a38c1fad8958ec0d36342e61530f. Owner log records all four sequential cases completed on ComfyUI 0.43.0, both exact installed weight SHA256s verified locally, live 50/50 steps for each generation. Total 179.5s. Actual returned archive directly opened and CRC checked; exact six unique members; all five payload SHA256s match manifest. Independently decoded stereo 44100 Hz PCM16, reference and I/O output bit-for-bit equal (2,116,800 samples). Reference SHA256 matches previous SA3 diagnostic fixture. No clipped samples. Reference/I/O 1,058,400 frames; other three 1,056,768 frames (23.962993s). Model files remain owner-local; reported weight hash verification is not independent possession of weights. No audio promoted/publicly committed.

| Payload | SHA256 | Frames |
|---|---|---:|
| reference.wav | 099f58898fb96396b4e54570b1940984ad0a65b150aa8bd313eb1ccfbcf14be9 | 1058400 |
| io-control.flac | 491b866cbc77f69a01a7398620e170ddfc5fde925eb08d678a3321d9af3b98e1 | 1058400 |
| vae-roundtrip.flac | 5cd7707f4adaa77fff3ca790f961945cca529553fa594226549672115d11057c | 1056768 |
| wind-418201.flac | 95c293143562b47fbed1c6d04a30350c25ff6de831c9a8b9a22451b1f1d91a79 | 1056768 |
| wind-418202.flac | ff24f976f0de62deb097cba892b86289973e30a67600375c907060a8b03739d8 | 1056768 |

Manifest SHA256 85905c1b6fd71bc8cfc1a4d42dd15280b3832c9a00f7dbf4a45071294a146c21. Elapsed case ms 1543,21044,81096,51050. Original graphs, sampler, scheduler, CFG and seeds recorded in returned manifest. Compared with archived prior SA3 reference/VAE/wind PCM, not speculative listening. Previous VAE SHA256 8a12769890e386275437c619a0eb99df0288e3696a6a8f2f90e62c2cf6f41cfb; prior seed201 b1b6f8f6d9637ae66e80104290baefe23cf37250eeb95de1334004eb94c6a353; seed202 bad283566c1d22f1a0c1351ccf4e86e64ac41dad1a15f418681a0a753bba654c. Prior seed201 baseline alternate container SHA256 709ec0da02f0f01ebda9a362be3fb3e2648d970c0a934740f6c5c282ba15c59b has identical measured PCM metrics.

## Quantitative comparison

Welch whole clip 16384 Hann half overlap, constant detrend, channel mean PSD, 61-bin median dB background, average max +/-1 bin at exact period-grid harmonic centers in 2–11 kHz. Grid prominence is a local spectral metric, not absolute artifact power or perceptual score. Period mean power = squared mean stereo phase waveform / total mean square on central samples after removing first/last 44100, trim to complete period blocks. Phase CV from block/channel mean square versus phase. RMS/peak measured whole decoded audio. Reproducer: [analyze-open-wind.py](analyze-open-wind.py), using the owner archive and optional previous upload directory with the exact reference, vae-roundtrip.flac and wind seeds. Reproducer is a parameterized version of the analysis executed against actual attachments, no owner rerun required.

| Case | RMS | Peak | 256 grid dB | 256 mean power % | 2048 grid dB | 2048 mean power % |
|---|---:|---:|---:|---:|---:|---:|
| Reference/I/O | .048719238 | .184479 | .137469 | .024182 | .233505 | .168643 |
| SA3 VAE | .047410917 | .227539 | 3.855081 | 4.774301 | 2.309648 | 5.508002 |
| Open VAE | .049337355 | .306885 | .618893 | .750580 | 1.080978 | 7.774654 |
| SA3 seed201 | .021451822 | .158203 | 4.498464 | .981579 | .945778 | 1.715426 |
| Open seed201 | .002213570 | .021057 | .858614 | .318642 | .930134 | 5.474012 |
| SA3 seed202 | .021065700 | .162109 | 4.189009 | 1.423426 | 1.076531 | 2.039441 |
| Open seed202 | .004011385 | .046967 | .568915 | .256832 | .786513 | 2.860436 |

Open VAE grid reduction 3.236 dB versus SA3; relative 256-phase power reduction 84.28%. Open seed201/202 original grid reduction 3.640/3.620 dB. However 2048-phase mean power rises in all three compared cases. Open VAE 2048 mean template first/second half correlation .9891785; four equal block groups power 7.806/8.309/7.547/7.983%. Open seed201/202 half template correlations .753857/.592140, four groups respectively 7.850/7.374/6.941/4.731% and 8.295/5.819/6.917/8.742%. Finite sample template power includes unrelated signal and possible tones; no claim that all mean power is an audible defect or that 2048 is the minimal period. Persistent phase template in the reference reconstruction is evidence of a different stride-related artifact. The model switch reduces the original spectral grid but does not eliminate periodic structure.

Reference reconstruction fidelity over common length trimmed 1s at both ends, no lag alignment correction: per-channel Welch RMS dB PSD difference Open 2.836783 vs SA3 6.152851 dB. Direct unaligned sample correlations -.126467 vs -.097871; RMS errors .0737710 vs .0714215, so neither is a faithful sample-level reconstruction and phase alignment is not established. 997Hz amplitude error left/right Open +2.073/-.660 dB vs SA3 +1.812/+1.618; 2371Hz amplitude error Open -27.542/-29.428 dB vs SA3 +1.687/+.772. Severe loss of the second test tone is a fidelity limitation, notwithstanding improved broad spectral distance. Native stochastic VAE encode, model-specific processing and SaveAudio normalization are confounds versus isolated FP32 studies. Do not infer precise causal mechanism or claim general model superiority.

Open wind band energy (% Welch power, <100/100–500/500–2000/2000–8000/8000+ Hz): seed201 6.760/49.047/33.702/8.149/2.341; seed202 1.103/5.970/13.322/63.509/16.096. Distinct spectral character; seed201 substantially lower-frequency than seed202. No claim that either sounds natural without listening. Both quiet: whole RMS approximately -53.10/-47.93 dBFS. No clipping.

## Listening gate

Private gain-only copies produced from returned original FLACs, preserving rate/channel/duration and multiplying each waveform by 10^(-26/20)/RMS before lossless PCM24 quantization. No EQ, compression, denoising, resampling, or artifact subtraction. Target -26 dBFS RMS, actual peaks .4767667/.5868058, no clipping. Gain +27.098135/+21.934114 dB; quantization error <6e-8. Private copies delivered directly to owner in chat, not published or persisted in repo. SHA256:
- stable-open-wind-418201-listening.flac ba1032fe21bd33e3ac0c4828ae5df06de6c7154440d9ba70a87a0cae2cfd0924
- stable-open-wind-418202-listening.flac f3ec626ea4bdeeb5b7e4e25416efa479118692d7688b3b3c975a61f170d2ac00

Owner listening is necessary: which, if either, sounds like natural wind rather than speaker-like metallic/rising drone, surf, or other unrelated sounds? Do not integrate merely from objective metric improvement. If one accepted, evaluate loop/seam and rights/provenance before integration, using chosen original and documented gain. If neither accepted, park this wind generation path and proceed with approved remaining environment work unless owner explicitly requests another bounded approach. No further model download or root-cause sweeps authorized by this result. No public audio or model distribution clearance.

## Owner perceptual rejection — 2026-12-06

Owner listened to both gain-matched previews and rejected both: the objection is the metallic digital interference-like texture / poor audio fidelity, not sustained droning or steady wind itself. The texture is less aggressive than on the previous model but remains audible. This is the controlling acceptance result; reduction in a harmonic-grid metric is not acceptance. Actual waveform evidence rechecked from the returned six-member ZIP: CRC and five payload SHA256s pass; reference and I/O 2048-phase power .1686428459%, VAE 7.7746540552%, generated seeds 5.4740118305% and 2.8604359742%; VAE half-template correlation .9891784961. This is consistent with decoder-related periodic structure, not proof that this particular structure accounts for the owner's exact perception. No independent perceptual audition by agent claimed. Reject both outputs. As predeclared, park this bounded wind-generation branch without further GPU work, filtering, or model downloads; preserve all infrastructure, weights and negative results. Do not promote either candidate. Resume remaining approved M02 atmosphere/runtime work on next continuation, retaining wind as a known unresolved quality gap. If owner explicitly reopens audio diagnosis, prioritize perceptual matching of the interference-like texture via controlled source/reconstruction listening and playback-chain checks, not drone suppression or isolated frequency metrics. No new diagnosis campaign authorized by this rejection.
