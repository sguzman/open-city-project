# C06 — Isolated synthetic audio feasibility

Status: isolated PCM and browser audio feasibility verified; experimental only, independent of the WebGL2/WebGPU renderer. The eight catalog cues remain planned, not production-approved. No model weights, samples, real recordings or ComfyUI-generated output introduced. The [audio specification](../../spec/audio/README.md) explicitly allows original synthetic test tones/noise for this case.

## First bounded experiment

A standard-library Rust generator writes three canonical PCM16 WAV fixtures at 48 kHz: four-second stereo wave/wind-like test bed (SND-001/002 placeholder), 250 ms mono step-like impulse (SND-005), and 350 ms mono chirp (SND-004). These are diagnostic signals, not realistic production sounds. Integer seeded synthesis, no external source material; versioned source, seed and processing recorded. Generate twice and compare bytes, validate header, sample counts, peak and loop seam, check distinct channels and exact zero endpoints on one-shots. Preserve checksums and measurements; no committed binary assets or catalog status promotion.

Browser fixture serves the exact WAVs through local static HTTP at nested path. OfflineAudioContext decodes all three at 48 kHz; renders a deterministic bounded mix, checks finite samples/nonzero energy/clipping, stereo panning, near/far gain and voice admission policy. Real AudioContext is initialized before user gesture and resumed by trusted CDP click, plays a short diagnostic cue and checks audio clock movement and ended event. Never bypass autoplay restrictions. Headless timing/decoding evidence is not proof of audible output. No backend, npm, new Rust dependency or change to production renderer.

Native first increment: deterministic generation and strict PCM parser/test coverage, not native sound-device playback. Native decode by actual selected engine, native output, integrated camera/listener, cooldown/spatial/voice policies in engine, ComfyUI model/output rights and audible owner QA remain separate. Follow-up increment after successful first test may exercise actual Bevy audio on native/browser with its own locked graph; do not assume device support. No deployment or production art/audio choice.

## Verified first increment

[PR #24](https://github.com/sguzman/open-city-project/pull/24) merged 0e4073e77a9622a026a766121ad3026c8649900c. Exact head ad55d8101fa1ed1774c4b00b3be5db89045fc2fc, checkout 2731623d669ae3e359c0bc286e80b1b3f734f83a, [CI 46214823934](https://github.com/sguzman/open-city-project/actions/runs/46214823934) job 141196404639 success. Four Rust tests passed, generation repeated byte-identical, all three WAVs decoded in Chrome 158.0.8127.36. Artifact 15292805938, 741703 bytes, SHA256 00f5dcb0e3f6492c26b438203ec1ced32a51951e4377d437e3ff5f90278733d1; independently downloaded, digest and CRC verified, all four manifest-listed files matched, PCM metadata and peak/seam independently parsed.

| Clip | Channels | Frames | Bytes | Peak PCM16 | Seam | SHA256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| bed.wav | 2 | 192000 | 768044 | 5924 | 10 | 2f510439dd504ba712d2767251c84200660f998b281eb755ef64f45a35d778c0 |
| step.wav | 1 | 12000 | 24044 | 7739 | 0 | 74529479985e2da9c19e2169543ee631b09c5a2e75ba887e38b80ae59e1840ba |
| chirp.wav | 1 | 16800 | 33644 | 6338 | 0 | 344b3c7694f6a4f9698e020231dbc9fd6e2882ed1625f6b6e421602fc0643d95 |

All 48 kHz, original generator seed 1329811505. Offline mixed peak 0.2243877649307251, energy 495.01948841168064, near/far energy ratio 16; left/right panning checks passed; 5 admitted, overlap-c rejected. Live context suspended at t=0 before trusted CDP click, resumed, completed cue with clock delta 0.2506666666666667 s, closed. This is functional WebAudio evidence, not native sound-device playback, actual audible verification, or engine audio. No cue promoted, no model rights assumed. Next bounded step: actual native/browser Bevy audio feasibility with independent dependency graph, gesture/device constraints and original fixture; preserve default runtime and existing renderer baseline. Do not publish.
