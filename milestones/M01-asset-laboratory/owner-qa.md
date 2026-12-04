# M01 — Consolidated owner QA

Status: ready for owner review of the bounded laboratory, not final art approval or public release. All automated feasibility work listed below has passed. Hardware, visual and audible acceptance have not been performed by the owner. Do not start a new geometry family, new renderer campaign or additional licensing search to postpone this decision.

## Exact review baseline

| Evidence | Verified scope |
| --- | --- |
| [G1](../../spec/assets/g1-acceptance.md) / [G2](../../spec/assets/g2-acceptance.md) | Five nominal original static assets, not production families |
| [Native and WebGL2 source selection](../../.github/workflows/lut-free-selection.json) | Source 951e35d1ba661dce98e0569f3aa400e3d3922079; verified software native and DPR1/DPR2 browser captures |
| [Lua integration](lua-integration.md) | Nine transaction phases; no production interpreter/security approval |
| [Human placeholder](human-placeholder-integration.md) | Neutral diagnostic scale capsule only |
| [T09 measurement](t09-measurements.md) | Software rendering, build/edit/reload measurements; not hardware performance |
| [WebGPU](webgpu-feasibility.md) | Separate successful software backend, both densities; no default backend change |
| [Audio](audio-feasibility.md) / [Bevy audio](bevy-audio-feasibility.md) | Original diagnostic WAVs, actual engine sink lifecycle, reproducible independent package; not integrated production soundscape |
| [Release dispositions](../../experiments/browser-package/notices/final-dispositions.md) | Internal stage verified; public distribution still gated, no Pages deployment |

Use the current main source after merge 1487a4ebd7589bd92c0ae6419a48184c3da0ec1e. Main graphics source and lock remain unchanged from the reviewed baseline; the exact artifact selection is pinned above. Record actual checkout revision in any owner report. CI artifacts remain temporary and review-only; keep local tests on loopback, do not publish or redistribute them.

## Short owner test — native first

From the existing project checkout on the owner's Linux desktop (do not delete caches or switch drivers; review local changes before pulling):

```sh
git status --short
git pull --ff-only
nix develop .#runtime --no-write-lock-file -c bash -c '
  set -euo pipefail
  bash experiments/runtime-smoke/prepare-fixture.sh
  cd experiments/runtime-smoke
  cargo build --locked
  BEVY_ASSET_ROOT="$PWD" target/debug/open-city-runtime-smoke 2>&1 |
    tee "$HOME/ocp-m01-native.log"
'
```

The above manual launch procedure follows the existing fixture preparation and native build commands; it has not been executed on the owner's machine. No CI-only lavapipe or Xvfb override; record actual adapter. Wait for the startup inspection/measurement sequence to finish before judging input. Close the window normally.

| Controls | Function |
| --- | --- |
| 1–5 | Sidewalk, bench, storefront, sedan, palm |
| H | Human scale placeholder |
| F / B / R / L / T / O | Front, rear, right, left, top, orbit |
| Left / right arrows | Orbit rotation |
| I | Cycle normal, overlay and isolated modes |
| 6 / 7 / 8 | Explicit normal, overlay, isolated modes |

Review each prototype for obvious geometry/scale defects, material readability, framing and overlay coherence. The sedan has already been judged aesthetically poor but accepted as a diagnostic prototype. Do not interpret owner acceptance of the temporary model as production-car art approval. The eight original swatches are diagnostic values; exact expressive-realism palette remains open.

## Browser and audio follow-up

If the native inspection starts correctly, test the WebGL2 browser package locally using the existing pinned toolchain:

```sh
nix develop .#runtime --no-write-lock-file -c env OCP_BROWSER_PROFILE=size bash experiments/browser-package/package.sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory experiments/browser-package/dist
```

Open http://127.0.0.1:8765/ in the normal browser, click the canvas, try the same controls, resize the window. Stop the server with Ctrl+C. This loopback manual procedure has not been run on the owner's computer. Do not expose the server on the network. Record browser version, physical viewport, adapter and console errors. If the default browser fails, record the failure rather than silently switching; Chrome is the verified hosted comparison. Separate WebGPU package is a diagnostic backend; do not require it for default WebGL2 owner acceptance. Browser audio can be inspected separately from the exact review evidence in PR #25 or rebuilt using the documented fixture; no automatic playback before user click. Native audio CI was virtual ALSA and does not establish speaker output. Do not make an audio-quality decision based on the diagnostic chirp/impulse/bed.

## One consolidated feedback batch

Record one of pass / defect / not tested for each item. No need to manufacture test results.

1. Native window, controls and framing: working or describe issue.
2. Five static assets and human scale: acceptable as technical placeholders, or specify blocking defect(s).
3. Browser startup, controls and resize: working or describe issue.
4. Audio: trusted activation and diagnostic audibility, or not tested. Separate production sound quality.
5. Color direction: keep approved expressive realism, identify material/lighting issues; exact palette may stay open for production.
6. D13: capture actual target-hardware baseline before agreeing final budgets. Provisional recommendation: developer desktop first, hardware-accelerated browser as a separate target, record current adapter/power limit, viewport, median/p95 update intervals and package load time. The existing three-case T09 protocol measures update cadence, not GPU-only frame cost. Do not use hosted software-render numbers to impose a production FPS target or invent a minimum supported GPU.

Attach native log, relevant browser log or screenshots only for defects and measured baselines. Owner may return a short summary; no need to manually retest every automated assertion. If hardware browser or audio is not tested, leave the respective acceptance open.

## Exit conditions

Technical feasibility is complete for the bounded tests listed above. M01 owner QA, actual target measurements and D13 decision remain open; no final artistic acceptance. Public release remains gated by documented attribution/compatibility dispositions, durable exact package availability and a release-specific review. Production ComfyUI audio requires the exact model/weights license and output terms; do not assume access to the owner's local workflow or choose a model on their behalf. Keep all eight production cues planned. Do not promote M01 or R01 production work automatically; R01 exact layout requires separate approval.

## Owner native QA — 2026-11-29

Owner reports gallery visible and working, numeric selection 1–5, scale reference cube, recognizable sidewalk/bench/storefront/palm; sedan looks hideous but recognizable as diagnostic geometry. Native visual inspection accepted for temporary prototypes only. No final art approval. Owner asked what the gallery was meant to test; clarify this is an asset/engine inspection tool, not a city scene. Preserve car replacement/design work for reference-based generic vehicles, not a blocking technical defect in M01.

Owner-supplied native log (clipboard-20261129-090744.txt): EndeavourOS Linux 6.18.60-1-lts, Ryzen 9 7950X, 62.0 GiB RAM, native debug build 2m59s after dependency fetch. Vulkan loader could not open libGLX_nvidia.so.0 and ignored the NVIDIA ICD; selected AMD integrated GPU RADV RAPHAEL_MENDOCINO, Mesa 26.1.8, Vulkan. Hardware accelerated integrated GPU execution verified; NVIDIA remains untested. No driver change requested. 5 imports verified in 470.287 ms; interfaces, static box/convex queries, 30 asset + 6 human automatic presets, 9 Lua phases and reload checks passed. User input log shows all five selections, normal and overlay selection, several sedan views, and normal window exit. Human manual visual review not explicitly reported.

T09 physical viewport 946x511, 60 intervals per case after 12 warmup: sidewalk median/p95 16.655762/17.348739 ms; palm 16.671937/17.190814; palm overlay 16.655196/17.319615. Approximately 60 Hz update cadence, possibly presentation-limited, not uncapped GPU throughput or city-scale budget. All three measurements completed. Exact checkout hash not emitted by owner log; git pull reported already up to date, no claim of exact owner commit. Source log not committed wholesale (local filesystem paths unnecessary).

Native QA accepted within reported scope. Browser owner QA, audible hardware QA, D13 target/budget and publication gates remain open. Recommend moving toward first assembled street-block design while keeping these explicit outstanding checks, rather than repeating the native gallery. M02 production layout still needs approval; do not infer that exact layout is approved.

### Follow-up owner feedback

Owner confirms all non-car prototypes look pretty good and distinctive; the rough car is accepted as a technical placeholder, with improvements expected in later asset campaigns. Preserve the distinctive visual character while improving proportions, material detail and reference-based vehicle design. Do not interpret this as final art sign-off or a request to remodel the sedan now. Owner authorized continuation toward the first assembled environment.


## Consolidated acceptance review — 2026-12-04

M00 is complete. For M01, the bounded automated native/browser smoke, five inspectable prototypes, automated static validation/import/interface/proxy/inspection checks and placeholder gates are supported by the existing G1/G2/G3 evidence and prior owner QA above. Registry technical tasks M01-01/02/04 marked complete for this bounded lab only; M01-05 remains in progress. This is five of six task labels, **not** 83% of development effort or milestone acceptance. Do not confuse M01 with M02 or full game readiness. Public release dispositions still open; M01 README explicitly includes release evidence, so do not mark M01 fully accepted without resolving that gate or explicit owner approval of a separate internal-only milestone/release boundary. D13 hardware/budget decision remains open. Prior native gallery review is accepted for prototypes; no redundant full rerun required. The owner explicitly wishes to perform QA after the progress review.

### Single owner QA batch

1. Browser gallery: run the existing loopback browser package instructions above; check all five assets, human scale, keyboard/resize and overlays. Record pass/defect/not tested, browser and relevant errors. No need to recheck every automated assertion.
2. Combined district browser: download the exact review-only artifact 15850259330 from [CI](https://github.com/sguzman/open-city-project/actions/runs/47354984360/artifacts/15850259330). Extract it privately, serve its combined-site directory on loopback (python3 -m http.server 8768 --bind 127.0.0.1 --directory combined-site), open http://127.0.0.1:8768/combined/. Click Start diagnostic audio; focus canvas. 1/2/3 overview/street/top; 4/5/6 clear/overcast/rain; C cloud toggle; T transition; N cycle listener; M mute/restore; H help. Listen for change and report audible pass/defect/not tested, not aesthetic sound quality. No public hosting or forwarding.
3. Native combined optional physical-audio comparison, after checking git status and pulling main: from repo root use nix develop .#runtime --no-write-lock-file -c bash -c 'export OCP_ALSA_DEV="$(nix build --no-link --print-out-paths --inputs-from . nixpkgs#alsa-lib.dev)"; export OCP_ALSA_OUT="$(nix build --no-link --print-out-paths --inputs-from . nixpkgs#alsa-lib.out)"; bash experiments/combined-runtime/run.sh native'. Use actual desktop output, not CI null ALSA or forced software Vulkan; no --smoke-exit. This owner launch is untested on physical hardware. Close normally. If not tested, retain native audibility open.
4. D13: existing desktop integrated GPU baseline is a valid starting measurement (946x511, ~60 Hz update cadence, not GPU throughput). Record actual browser adapter/viewport and responsiveness; agree initial desktop/browser target and measured budgets before formal closure. No arbitrary target imposed. Report any blocking technical appearance issues; final rendering fidelity/style deliberately undecided, so only judge diagnostic fitness.

Return one short feedback batch: browser gallery, district controls/visuals, browser audio, native audio, actual hardware/budget decision, defects. Release exceptions (constgebra attribution, hexf-parse absent original text, compatibility/durable package and review) separately tracked; do not publish. See [integrated audio evidence](../../spec/world/regions/R01/audio-zone-study-v0.md). No new research campaign until this owner review is processed unless separately authorized.


## Owner QA delivery correction — 2026-12-04

Owner explicitly prefers local native Rust/Cargo/Nix execution and browser testing through GitHub Pages, not locally hosted WASM. This supersedes the local browser-hosting instructions above for owner QA; CI may still use loopback. Native combined diagnostic is the immediate owner test (step 3 above, normal physical audio, no CI-only overrides). Browser owner QA remains pending until a Pages diagnostic can be published after the documented redistribution gates are resolved. Prior review-only archives are not approved for public publication. Next technical work: bounded review of actual package redistribution obligations, exact combined build notices, outstanding exceptions and reproducible Pages staging; no waiver of license obligations or publication approval inferred. No repeat native gallery required absent a defect. Retain final M01 QA and D13 open.


## Milestone delivery preparation — 2026-12-04

Owner explicitly corrected the earlier premature QA request: finish technical milestone preparation first; do not ask for intermediate testing. Native owner route is Rust/Cargo/Nix, browser route is public GitHub Pages, no local WASM hosting. Bounded diagnostic publication workflow added; exact manifest-pinned release asset, dashboard link and direct diagnostic route are pending hosted verification. See [combined review](../../experiments/browser-package/notices/combined-review.md). Do not request owner QA or mark final milestone acceptance until deployment is independently verified and native launch instructions are ready. The original gallery native prototype review remains valid; outstanding browser district and physical-audio QA and D13 remain open. No production release or final art approval.


## Current handoff — supersedes earlier instructions (2026-12-04)

Technical preparation complete for bounded M01/R01 diagnostic. Public deployment 47391871240 and live byte verification 47393199401 succeeded. Exact combined browser software execution previously passed 47354984360; actual hosted rendering and physical sound remain owner QA, not claimed verified. [Browser diagnostic](https://sguzman.github.io/open-city-project/demo/) and [durable release](https://github.com/sguzman/open-city-project/releases/tag/m01-r01-diagnostic-v1). Use Pages directly; no local browser hosting. The published diagnostic is R01, not the standalone five-asset gallery; prior native gallery acceptance stands, separate browser gallery remains untested. Native combined launch below uses normal physical audio; not yet tested on owner hardware. From existing repository root:

```sh
git pull --ff-only
nix develop .#runtime --no-write-lock-file -c bash -c 'set -euo pipefail; export OCP_ALSA_DEV="$(nix build --no-link --print-out-paths --inputs-from . nixpkgs#alsa-lib.dev)"; export OCP_ALSA_OUT="$(nix build --no-link --print-out-paths --inputs-from . nixpkgs#alsa-lib.out)"; bash experiments/combined-runtime/run.sh native' 2>&1 | tee ~/ocp-m01-combined.log
```

Controls 1/2/3 views, 4/5/6 weather, C clouds, T transition, N listener, M mute, H help. Browser: click launch then Start diagnostic audio and focus canvas. Record startup, controls, visuals, audible change/mute, responsiveness and defects in both routes. Send native log and browser observations; no driver changes, no cache clearing, no need to repeat gallery. If native fails stop and send log. D13 target/budget and separate gallery browser acceptance remain explicit outstanding decisions; no final art or game acceptance. M01-05 in progress awaiting owner feedback.


## Owner browser QA — 2026-12-04, 18:20 UTC

Owner supplied five screenshots showing public landing page, WASM loading, running overview, street perspective and top-down views. Startup and three view presets accepted as functioning. Visual/terrain direction accepted as a prototype, but owner underwhelmed by static experience and expected orbit or free camera navigation. No final art/style acceptance. Audio failed on actual owner browser: initial strange popping then silence; N produced no perceptible effect. T purpose not apparent. Browser identity, exact timing, performance, weather control acceptance, native combined run and physical native audio unreported; do not mark them passed. Prior native gallery acceptance stands. M01-05 remains in progress; D13 remains open.

### Bounded corrective plan before repeat QA

1. Investigate actual browser signal path and silence. The current source generates a deterministic 4 s loop, 48 kHz stereo PCM; independent arithmetic reproduction of generator yields peak 5924/32768 and RMS -24.43 dBFS before gain. At existing clear beach gain 0.182830, predicted RMS is -39.19 dBFS; at inland 0.003984 it is -72.42 dBFS, with far listener zero. These are source-sample calculations, not captured speaker or browser output. Low gain plausibly contributes but is not established as sole cause of popping/silence. Existing sink lifecycle checks do not verify audible output. Add a bounded audible reference probe and post-gain output measurement where feasible; separate unlock/context/decoder/device issues from mixing gain, verify continuity across loop and mute transitions, make listener and mute/gain state visible. Keep diagnostic level safe and bounded; preserve original baseline.
2. Improve diagnostic interaction without implementing player movement, collisions or gameplay: retain 1/2/3 presets, add continuous inspection camera orbit/pan/zoom or bounded free-fly, explicit reset, clear controls, visible current view/weather/transition state. T currently executes clear -> overcast -> rain policy over 20 + 30 s, ending at rain preset; it is mainly lighting/fog/cloud changes rather than production precipitation rendering. Clouds currently visible only in street preset. Make those limitations explicit; do not claim full rain simulation. N changes virtual listener among five points, not camera position. Keep visual style undecided and preserve accepted terrain layout. Treat this as bounded diagnostic improvement, not a new world/gameplay campaign.
3. Run focused native/browser automated regression; publish a new versioned release with unchanged dependency lock and targeted notice delta/asset provenance, not a repeat of broad license investigation. Preserve v1 as rollback. Verify live new version before batching owner retest. Do not close M01 until unresolved owner acceptance or explicitly agreed deferrals and D13 are recorded.


## V2 corrective handoff — 2026-12-04, 23:08 UTC (supersedes v1 handoff)

PR #41 merged at 618778d4ae063eb16809aa93666546bc8d67c0ae; tested exact runtime 9ed7fc68f954ef99f15b0129b5e1f80d2db5190f, CI 47419971535 native and browser success. Browser trusted keyboard movement and PCM monitor measurements: active RMS 0.043571677, muted RMS 0, restored RMS 0.044606214, active/restored peak 0.128051758. This proves virtual browser output, not physical audibility or absence of transient pops; no separate reference tone or loop discontinuity capture was implemented. Monitor gain 4x capped at unity; original spatial policy and assets preserved. F enables keyboard free camera; WASD move, Q/E down/up, arrows look, Shift fast; 1/2/3 reset to presets. F toggles movement mode, not a preset reset. H toggles visible diagnostic feedback. N cycles virtual listener (independent of camera); M mutes; T starts 50-second clear-to-rain lighting/fog transition; C clouds; 4/5/6 select weather. No production rain or player gameplay. 

PR #42 merged 438cd32453d5008ef97afe6d8d00ad081c8eb0a2. Staging CI 47425162233 and 47426616651 confirmed unchanged assets and dependency lock, retained v1 notices, exact artifact and reproducible 714-entry manifest SHA256 61cf499c268aa455ff7baa73a1bc5d0dab0184c870870c000f637efd4177c38c. Durable release m01-r01-diagnostic-v2; v1 retained. Pages retry artifact name conflict corrected in ac791bc61739d5a20e24e072746f7815c42c6ec8. Successful Pages CI 47440221127 job 145415710552 verified public manifest, entry pages, notices README and WASM bytes. Separate sedan manufacturing push workflow failed; not investigated within this correction scope.

Owner retest now due: https://sguzman.github.io/open-city-project/demo/ (confirm v2 heading, click launch and Start diagnostic audio, focus canvas). Test free camera movement/rotation and presets, visible listener/gain/mute feedback, audible coastal sound and mute/restore, weather transition feedback. Native combined route as above remains unreported; same new controls. No repeat of native gallery. D13 remains open; separate browser gallery untested; no M01 final acceptance. If any defect remains, capture owner observations and target that defect, not another publication or licensing loop.


## Owner V2 browser retest — 2026-12-04 23:29 UTC

Owner reports V2 working and otherwise looking good, with audible crunchy, droning sound. Four screenshots show overview, free camera at different street positions, clear and overcast atmospheric states, diagnostic overlay, far listener gain 0.000 and beach listener gain 0.814. Browser rendering, interactive inspection, visible weather state and physical audible playback accepted at prototype level. Prior district layout acceptance stands. Sound aesthetic is poor; synthetic diagnostic bed is not production ambience. No recording available to distinguish source timbre from playback distortion; no claim that pops or continuity issues are fully resolved. Owner did not explicitly report mute restoration, full T transition, native combined runtime, performance or separate browser gallery; these remain unverified on owner hardware. Prior native gallery acceptance remains valid.

Next: preserve V2 as verified technical baseline. Review remaining M01 acceptance crosswalk, record bounded outstanding items and propose closure/deferrals rather than automatically opening another publication loop or expanding into production audio. D13 remains open. Audio quality belongs to subsequent soundscape development unless a technical distortion is established. No final art approval.
