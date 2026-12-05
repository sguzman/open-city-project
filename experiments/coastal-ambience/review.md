# Original coastal ambience candidates — technical screening

Exact generator commit e0df4c19c5e7eb79b4cb7d343032fa6e477ca8d9; [CI 47528876851](https://github.com/sguzman/open-city-project/actions/runs/47528876851) passed one Rust repeatability test, two identical generation directories and six negative cases. [Artifact 15936940418](https://github.com/sguzman/open-city-project/actions/runs/47528876851/artifacts/15936940418) independently downloaded: ZIP SHA256 725a058913e7dd39ae91ea428e2faf94d5eb8789e7c82fd5c1afa916345e1318, CRC and all three SHA256SUMS entries verified. Original project-authored seeded synthesis only, no external samples or models. Project license applies to authored source; candidate not production-approved. Exact WAVs reproducible from pinned source and Nix runtime; hosted artifact expires.

| Clip | Seconds | SHA256 | Peak PCM | RMS L/R | Seam | Envelope ratio |
| --- | ---: | --- | ---: | --- | ---: | ---: |
| surf | 12 | 30cd7eae1d1ee225663eb68480ee997d95f12b5a594db10f3155dcbd5e00941d | 9000 | 1527/1531 | 349 | 5.318 |
| wind | 17 | 42152d9667f1bcde2eb5fec6a77f78cdfdae5567b01cc72969c75cf19ab8b925 | 9000 | 1329/1327 | 821 | 4.886 |
| old bed | 4 | 2f510439dd504ba712d2767251c84200660f998b281eb755ef64f45a35d778c0 | 5924 | 1964/1972 | 10 | 2.341 |

Candidate DC absolute <0.001 PCM, stereo correlation 0.914/0.772, aligned interclip correlation -0.004525. Adjacent sample maxima 5481/2636, seam below ordinary maximum; no proof of inaudibility. Peak 9000/32768 = -11.22 dBFS. Old bed step RMS 18.70 vs surf 1248.20 and wind 568.45. Independent spectral screening on actual decoded PCM via Welch 8192 samples, Hann window, default half overlap and constant detrend, averaged channel PSD; band percentages rounded:

| Hz | Surf | Wind |
| --- | ---: | ---: |
| 0–100 | 7.98 | 32.09 |
| 100–500 | 17.12 | 30.69 |
| 500–2000 | 26.03 | 22.55 |
| 2000–8000 | 27.49 | 8.81 |
| 8000–24001 | 21.39 | 5.86 |

Centroid 4747/1559 Hz. Different textures, substantial surf high-frequency energy may be hissy. No acoustic naturalness or listening claim; aligned correlation alone does not establish statistical independence. Owner audible QA deferred to consolidated M02, optional samples supplied. Preserve old bed and use two independent sinks with existing zone gains, aggregate monitoring cap and explicit mute/restore checks. Candidate WAV hashes must be checked in runtime staging; no production catalog promotion. Spectral analysis performed separately in inspection environment, not a repository CI gate.

## Owner listening feedback — 2026-12-05

Owner reports surf sounds like waves; wind sounds almost the same as surf. Spectral separation was insufficient perceptually. Preserve exact original candidates and metrics, retain surf provisionally and do not promote wind. Replacement via owner-local ComfyUI is the next candidate route; see [handoff](../../spec/audio/local-comfyui-handoff.md). No new audio has been generated.
