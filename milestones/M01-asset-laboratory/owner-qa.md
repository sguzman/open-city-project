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
