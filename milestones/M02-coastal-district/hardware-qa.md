# M02 target hardware QA candidate

Opt-in four cases: overview clear, street clear, street rain (384 streaks and wet paved surfaces), apartment clear. 30 warm-up updates then 120 real-time update intervals per case, restart sampling on physical viewport change. Median and nearest-rank p95; these are update cadence, not GPU execution or uncapped throughput. Native uses debug and browser uses size-optimized WASM as existing fixtures; neither equivalence nor 1080p is assumed. Record actual viewport, native adapter log, browser GPU diagnostics and package bytes, local browser resource timings. Native and browser final captures supplement prior automated visuals; owner consolidated visual review remains separate. Do not force software GPU or change settings; keep windows visible and avoid input during benchmark. Existing audio behavior unchanged, no audible acceptance required.

Candidate Nix app `nix run github:sguzman/open-city-project/<verified-revision>#r01-hardware-qa` builds in private persistent cache, uses a fresh Chromium profile and loopback-only server. Explicit `OCP_QA_CHROME` may select compatible local Chromium. No npm, system installation, automatic upload or cache deletion. Automatically creates verified ZIP under literal Downloads with explicit selected evidence files, not browser profile or web package. Results remain private; logs may contain local paths and hardware details, review before sharing. Packaging recovery: same pinned app with `-- --package <printed-result-directory>`. CI and owner run pending; no release, D13 budget or final art acceptance. No audio changes.

## Regression and benchmark execution gates

Initial candidate b80d76a8e5c7c0695d3b11721b92c18216eb1a39: specification 47700603618, combined runtime 47700603590 and six other applicable workflows passed; unrelated sedan manufacturing failure persists. Existing regression does not exercise opt-in benchmark. Add native and browser QA execution on hosted software adapters using the exact existing compiled runtime and parser; separate final job downloads both evidence sets, runs the actual Nix app packaging recovery path and checks the resulting ZIP. Hosted measurements are implementation tests, not D13 target evidence. Add native C compiler wrapper explicitly to Nix app environment. Full owner-local run still unverified. No new audio or rendering work.

### Hosted test duration correction

Run 47701937575 browser job 146247718060 failed at the five-minute workload deadline. Downloaded artifact 16009249232, ZIP CRC passed, directly inspected combined-browser/qa/browser.log: benchmark started, overview completed at 1024×576, median 1463.4 ms / p95 1509.5 ms (software adapter), next case selected. This is a duration mismatch, not a renderer crash. Hosted smoke now explicitly selects 3 warmup / 8 samples per case via native --hardware-qa-ci and browser KeyJ, parser and packaging require --ci for short evidence. Target protocol unchanged: B / --hardware-qa, 30/120. Reject mixed sample counts. CI short timings are not comparable target measurements. Native full benchmark was still running at initial check. No rendering or audio changes.

## Hosted execution verified; owner handoff (2026-12-06 UTC)

Pinned implementation ed9dba97548694bddb29e71f71458d420307f6ee; [run 47703425428](https://github.com/sguzman/open-city-project/actions/runs/47703425428) succeeded. Verified job and step conclusions: native 146252400898, browser 146252401382, Nix packaging/ZIP integrity 146254452827. Artifacts listed and unexpired at check: native 16010566552, browser 16010761063, final software-evidence ZIP 16010627181. Artifact contents not independently downloaded in this handoff. Hosted tests exercise 64 intervals across eight cases, not target performance. Unrelated sedan workflow 47703423822 failed. No registry status changes or D13 approval.

Owner command (cwd-independent):

```sh
nix run github:sguzman/open-city-project/ed9dba97548694bddb29e71f71458d420307f6ee#r01-hardware-qa
```

Keep each diagnostic window visible without input during sampling. Builds reuse private persistent cache; native then browser runs; no driver/power changes. Review printed validated ZIP under ~/Downloads before uploading to conversation. Full 960-interval local protocol and invocation remain unverified. If packaging alone fails after both measurements, rerun pinned command with `-- --package <printed-result-directory>`. Do not use `--ci` locally. No audible QA required. After return, validate evidence and propose D13, then reconcile remaining M02 gates; no scope expansion.

## Owner-local hardware QA — returned and validated 2026-12-06 UTC

Full pinned invocation at ed9dba97548694bddb29e71f71458d420307f6ee succeeded, including automated Downloads ZIP. Private archive SHA-256: 9df541660e33d64e40d24cc5434a9f5e1fd62ce2df0ce05b03fac75c608153fe. Raw archive, logs, screenshots and local identifiers are not committed. Independently verified all 12 expected archive members, ZIP CRC, exact revision, four cases per runtime in order, 120 finite positive raw intervals each, equality of log and JSON raw arrays and viewport, recomputed median and nearest-rank p95, completion markers, scene-ready markers, and decoded/inspected both PNGs. Native capture marker present; browser screenshot via DevTools. All 960 intervals reconciled. No repeat requested.

| Workload | Native median ms | Native p95 ms | Browser median ms | Browser p95 ms |
| --- | ---: | ---: | ---: | ---: |
| overview | 16.644466 | 17.991843 | 16.6 | 17.4 |
| street-clear | 17.295284 | 19.345076 | 16.9 | 18.6 |
| street-rain | 17.344563 | 19.465591 | 16.7 | 18.8 |
| apartment-clear | 16.618052 | 17.469696 | 16.6 | 17.4 |

Native Vulkan RADV integrated AMD graphics, debug profile, 946 x 1036 physical viewport. Browser Chromium 158, ANGLE OpenGL AMD integrated renderer, size-optimized WASM, 946 x 900 measured viewport, DPR1. NVIDIA Vulkan ICD library failed to load; discrete GPU not measured. Browser advanced features (SSAO, OIT, atmosphere compute and background motion vectors) unavailable on this path. Native ALSA plugin warnings do not establish audible success or failure. Browser package 57,432,190 bytes uncompressed; WASM resource 53,184,869 encoded body bytes on local HTTP. Not compressed WAN transfer evidence. Both screenshots show final apartment diagnostic with differing aspect/framing, prototype materials, no whole-district art acceptance. Update cadence near 60 Hz, not GPU execution time, uncapped throughput, or fixed 1080p equivalence. No performance headroom, production scaling, memory budget, visual parity, or final D13 approval inferred. Audio stays parked. M02-04 remains in progress and M02-05 pending. Next prepare provisional D13 recommendation and consolidated visual review; no new scope.
