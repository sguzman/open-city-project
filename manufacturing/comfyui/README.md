# Local ComfyUI manufacturing

Owner starts existing ComfyUI normally. From updated Open City Project checkout run the repository app:

```sh
nix run .#comfyui-inventory
```

If local port is not 8188, the optional sole argument is the port number. The app uses read-only loopback HTTP GET requests to documented ComfyUI /system_stats, /object_info and optional /models/{folder} endpoints. See https://docs.comfy.org/development/comfyui-server/comms_routes . It writes a minimized report to `manufacturing/comfyui/inventory.local.json`: ComfyUI version, VRAM bytes, relevant audio node class names and input/output types, candidate model basenames. It excludes system argv, paths, device names, arbitrary dropdown strings and unrelated model lists. Filename and node names are still user-local information: review before sharing. Return that reviewed JSON to the agent as a chat attachment. The report and local staging directory are ignored by Git by default to avoid accidental publication. No workflow execution, package installation, model download, external connection or automatic Git changes.

The report is discovery only: no exact model hashes, license acceptance or graph compatibility inferred. Some model names may not be discovered if their loaders are generic, or optional routes are absent; record gaps, do not assume absence. Do not commit model weights or unreviewed outputs. Future job directories must contain their complete runnable graphs, pinned requirements, download/setup helper, prompts, seeds, batch runner, collection and validation; no manual fetching or script pasting. See [handoff](../../spec/audio/local-comfyui-handoff.md).

Local mock test: `node manufacturing/comfyui/inventory.test.mjs` in repo Nix shell. Included in specification check. Exact source commit 50a2d44387681be0f2cdc105db00637fa5b9afc1 passed [specification CI 47533568600](https://github.com/sguzman/open-city-project/actions/runs/47533568600), job 145715943359, with `OCP_COMFYUI_INVENTORY_TEST_PASSED`. This verifies the simulated HTTP API, not the actual installed ComfyUI or the Nix app invocation. No real server run until owner executes.

Owner execution instructions must identify the required checkout or use an explicit flake path. Do not assume the terminal is already in the project directory. Installed SFX checkpoint discovered in package-local ComfyUI model storage; do not download a duplicate. Actual server preflight and rights review still required before generation.

## R01 wind batch (private candidates)

[Job and graph](jobs/r01-wind-v1/) are fully stored here. Start existing ComfyUI in Stability Matrix. From any directory, `nix run github:sguzman/open-city-project#comfyui-wind` runs a read-only preflight; add ` -- --run` to generate three private 24-second FLAC candidates, only after reviewing applicable model terms. The runner discovers the running package via Linux /proc, checks exact file hashes and API input/node availability, then submits sequential local jobs and collects original FLACs and manifest into `$HOME/.local/state/open-city-project/comfyui/r01-wind-v1/<batch-id>/`. Optional `--port` and `--comfy-root` override defaults. No manual downloads, no remote inference, no automatic Git publication. Existing encoder may be elsewhere; if missing or hash mismatch, stop rather than download or overwrite. Nix may fetch repository/runtime dependencies. Use the exact verified revision in owner handoff. Mock CI pending; real server has not been tested.

### Verified owner invocation

Exact specification CI [47536691668](https://github.com/sguzman/open-city-project/actions/runs/47536691668), job 145725596593, passed the inventory and wind mock batch tests (three simulated collections, preflight-only submits no jobs). Native/browser regression also passed. Actual local inference and model checks remain untested. Start ComfyUI normally; after reviewing applicable model terms, run from any directory:

```sh
nix run github:sguzman/open-city-project/721fea92f4d0468fd92039f5dc1811159c7fa8f7#comfyui-wind -- --run
```

The command automatically preflights the existing installation before submitting work. It prints the private output directory containing the three FLACs and manifest. Return those four files as attachments, or the exact error if preflight fails; do not commit unreviewed audio. No manual downloads or changing directories required; Nix can fetch the pinned repository and runtime dependencies. Omit `-- --run` for preflight only.

### Local success and progress logging

Owner run of 721fea92 completed on ComfyUI 0.43.0: both published model checksums matched and all three FLAC collection markers were reported. Raw audio and manifest still await return and review. No rerun needed. Subsequent runner reports connection and graph checks, model hashing, batch/seed submission, elapsed time, periodic queue/running status, collection and completion. Optional local WebSocket events report exact attributable node and sampling progress if the installed server emits prompt-specific events; otherwise history polling remains authoritative. No prompts or jobs from other sessions logged. Mock logging CI pending; live event stream not yet verified on owner installation.

### Returned wind batch / offline refinement

See [returned audio review](jobs/r01-wind-v1/returned-review.md) and [exact filter recipe](jobs/r01-wind-v1/demetal-v1.json). Three source hashes verified. Two private EQ candidates supplied for listening; original files retained. The repo Nix app `comfyui-wind-demetal` accepts the absolute private batch directory containing original manifest and FLACs, checks exact source hashes, refuses existing destination and produces the two filtered FLACs plus derivative manifest. No GPU/model download or public upload. Inspection filters tested directly with FFmpeg; Nix wrapper and repeat output across FFmpeg versions unverified. No rerun needed for supplied samples.

Second listening review rejected both demetal-v1 derivatives. Do not integrate or rerun the same wind graph by default. See [recorded-wind source study](../../experiments/coastal-ambience/recorded-wind/README.md). The successful owner-local manufacturing infrastructure is retained independently of candidate quality.

### ComfyUI quality diagnosis

Owner rejected both source leads and requested controlled ComfyUI iteration. [Diagnostic study](jobs/r01-wind-v1/diagnostic-v1.md) and [six-case matrix](jobs/r01-wind-v1/diagnostic-v1.json). Run the existing app with `--diagnostic --run` after CI; same weights, no package modifications, local unique fixture upload and six collected outputs. No generation on ordinary preflight. Exact local upload/diagnostic graph remains untested.

Diagnostic implementation CI passed; exact pinned invocation and remaining test limitations are in [diagnostic study](jobs/r01-wind-v1/diagnostic-v1.md#ci-and-owner-handoff). Return eight files from the printed private directory. No separate installation or checkout required.

The six-case diagnostic run succeeded locally, including actual prompt-scoped live progress. [Returned results](jobs/r01-wind-v1/diagnostic-v1-results.md) document exact hashes, lossless I/O, baseline repeatability and VAE patch-grid evidence. No extra owner run until isolated follow-up is ready.

### Isolated VAE precision test

[Experiment design](jobs/r01-wind-v1/precision-v1.md). New `comfyui-vae-precision` Nix app reuses running package and existing Python environment, no server restart or extra models. Two private CUDA VAE-only processes compare default and explicit fp32 dtype with same original reference and common disabled dynamic VRAM. CI pending; actual imports/GPU unverified. Wait for exact pinned owner invocation.

Precision probe CI verified at 1da51c34. Exact owner command and return requirements: [precision handoff](jobs/r01-wind-v1/precision-v1.md#verified-ci-and-owner-handoff). Actual local VAE import and CUDA execution remain pending.

## Automatic upload bundles (owner directive)

All current audio manufacturing CLI entrypoints now generate a validated ZIP in ~/Downloads, preserving private originals and printing the upload path. Only expected files included; no network upload. Wind and precision runners accept `--package BATCH_DIRECTORY` to recover already completed output without GPU or server. Inventory writes to private state and exports one ZIP instead of relying on cwd. Existing handoffs asking for manual file collection or zipping are superseded. Actual packaging tests pending CI.

Returned precision archive passed all eight member/CRC and hash checks. Default BF16 and explicit FP32 both retain patch-rate artifact in native floats. [Precision results and official comparison plan](jobs/r01-wind-v1/precision-v1-results.md). No further owner task until official comparison is ready. ZIP recovery verified on actual owner run; CI pending.

Official AE comparison prepared: [protocol](jobs/r01-wind-v1/official-v1.md). Pinned source-only fetch, strict tensor coverage, same CUDA FP32/TF32-off aligned fixture, automatic Downloads ZIP. No extra model weights or installed-package modifications. Wait for CI before local run.

Official comparison specification and automatic ZIP tests passed on f5ad791. [Exact owner invocation](jobs/r01-wind-v1/official-v1.md#ci-and-owner-handoff). Actual official dependency import, weight coverage and CUDA inference still need local verification.

Owner Git fetch timed out. Official probe now bundles exact MIT upstream autoencoder sources plus original LICENSE; runtime validates all nine Git blob fingerprints, no separate Git fetch. CI verification pending. Previous fetch-based invocation superseded.

Bundled-source CI passed on 5d24176, including source fingerprints and ZIP tests. [Replacement invocation](jobs/r01-wind-v1/official-v1.md#bundled-source-verification-and-replacement-invocation). Upload only the automatically created ZIP in ~/Downloads; actual CUDA comparison remains pending.

Official implementation comparison completed locally: [returned evidence](jobs/r01-wind-v1/official-v1-results.md). Switching implementation alone does not remove measured artifact; identical encoders and nearly identical decoded waveforms. Decoder-only mechanism study next; no custom training or production asset promotion.

[Decoder mechanism probe](jobs/r01-wind-v1/decoder-v1.md) implements seven short fixed/zero/constant latent and bottleneck noise controls using the already successful official loader, no new weights, no training, automatic Downloads ZIP. CI and actual GPU verification pending. ComfyUI remains the manufacturing platform; model-level correction is experimental.

Decoder mechanism probe CI passed on 3c2c2a2. [Exact owner invocation](jobs/r01-wind-v1/decoder-v1.md#verified-ci-and-owner-handoff). Upload the automatic Downloads ZIP; actual GPU results remain pending.

[Decoder mechanism results](jobs/r01-wind-v1/decoder-v1-results.md): noise-independent phase bias, exactly repeated 8192-sample stationary latent output; one bounded reversible decoder intervention study next, then alternate models if no useful improvement. No production clearance.

[Bounded decoder intervention](jobs/r01-wind-v1/intervention-v1.md): final mapping bias and parity-controlled chunk shift, unchanged baselines, offline phase average, exact state restoration and fixed-reference fidelity gates. Automatic verified ZIP; CI and GPU pending. No production repair claim.

Bounded decoder intervention CI passed on 695f804. [Exact owner invocation](jobs/r01-wind-v1/intervention-v1.md#verified-ci-and-owner-handoff). Upload the automatic Downloads ZIP; actual GPU intervention results remain pending.

[Bounded intervention results](jobs/r01-wind-v1/intervention-v1-results.md): none of the corrections passed predeclared artifact gates. Reject tested Stable Audio 3 Small SFX wind, retain ComfyUI infrastructure. [Alternate model lead](jobs/r01-wind-v1/alternate-model-v1.md): native Stable Audio Open 1.0, inventory and exact rights/requirements preflight before any download. No new weights authorized.

Stable Audio Open 1.0 [targeted discovery](jobs/r01-wind-v1/alternate-model-v1.md): exact model identity and bytes pinned, targeted alias/hash preflight and automatic ZIP. Old generic inventory may miss T5-base. No downloads/inference, CI pending.

Stable Audio Open targeted discovery CI passed on a60d07f. [Exact read-only invocation](jobs/r01-wind-v1/alternate-model-v1.md#verified-preflight-handoff). Upload the automatic Downloads ZIP; no model download or inference authorized yet.

[Returned Stable Audio Open preflight](jobs/r01-wind-v1/alternate-model-v1-preflight-results.md): nine native nodes present, both files not discovered, 5,745,535,406 bytes. Resumable acquisition app prepared, awaiting CI and owner explicit transfer/terms approval. No inference or weights downloaded.

Stable Audio Open acquisition approved; CI passed on 5bb7553. [Exact resumable acquisition command](jobs/r01-wind-v1/alternate-model-v1-preflight-results.md#approved-acquisition-and-verified-handoff). Upload automatic Downloads receipt ZIP. Real transfer and inference pending; no production clearance.

Acquisition receipt verified: both exact Stable Audio Open files successfully downloaded. [First alternate wind comparison](jobs/r01-wind-v1/open-wind-v1.md) prepared: two controls and two 24s candidates, existing weights only, automatic validated ZIP. CI and GPU pending; no production clearance.

First Stable Audio Open comparison CI passed on a3eb4c6. [Exact owner invocation](jobs/r01-wind-v1/open-wind-v1.md#verified-ci-and-owner-handoff). Actual GPU and audio quality pending; no new downloads.

[Open 1.0 wind results](jobs/r01-wind-v1/open-wind-v1-results.md): actual GPU batch passed, original 256-grid defect substantially weaker, 2048-period pattern and reconstruction limitation remain. Two private gain-matched candidates await listening; no public asset approved.

Owner listening rejected both Open 1.0 candidates despite improved 256-grid scores. The persistent digital metallic texture, not sustained drone, is the defect. [Perceptual gate](jobs/r01-wind-v1/open-wind-v1-results.md#owner-perceptual-rejection--2026-12-06). Bounded wind generation parked; no further audio sweeps or asset promotion. Other approved environment work may proceed.
