# Returned Stable Audio Open preflight — 2026-12-05

Owner ran a60d07ff1d6e6ae853ec72b2de41e81da230c6e0. ZIP inspected directly: exact single preflight.json member, CRC passed. ComfyUI 0.43.0, 25,348,210,688 VRAM bytes reported; all nine required native nodes present. Both checkpoint and encoder loader dropdowns available, zero matching aliases in either; no matching package-local files. Both not_discovered, unresolved empty, verified_local_bytes 0. Total not_discovered_bytes 5,745,535,406. No inference or download performed. Scope is checked locations, not entire filesystem. Actual graph execution and rights remain unverified.

Both file upload revisions rechecked against upstream commit pages:
- https://huggingface.co/Comfy-Org/stable-audio-open-1.0/commit/2a77f7198b3357e7db230a4848852bca890b265b
- https://huggingface.co/ComfyUI-Wiki/t5-base/commit/6cd5e6887a033dee7a1bad4e5ea9ed43d83681f4

Current file pages corroborate SHA256s; actual pinned weight transfers not attempted. Need explicit owner approval for ~5.75 GB and applicable model terms. License: https://huggingface.co/Comfy-Org/stable-audio-open-1.0/blob/main/LICENSE.md . No acceptance asserted. Prepared acquisition app requires both explicit flags, rechecks inventory, refuses unresolved candidates, preserves partials, uses HTTPS-only curl with resume and bounded stall timeout, verifies exact sizes/hashes before atomic no-overwrite publication. Nix wrapper uses flock to prevent concurrent invocations. No inference; automatic verified small receipt ZIP only. Complete but hash-invalid partial is retained and requires diagnosis rather than silently fetching again. CI mocked transfer and recovery pending; real curl resume and HF response behavior unverified. Generation workflow still pending; no owner command until approval and CI.

## Approved acquisition and verified handoff

Owner approved the proposed 5,745,535,406-byte acquisition under the linked Stability Community License on 2026-12-05. The owner must review applicable terms before invoking the explicit acknowledgment flag; no commercial registration or production clearance asserted. Exact implementation 5bb75535517dce5a86cb695d99365c3d8add7180 passed [specification CI 47575770057](https://github.com/sguzman/open-city-project/actions/runs/47575770057), job 145848618462, including mock interrupted-transfer resume, existing-file reuse, checksum mismatch rejection and ZIP helper tests. Native/browser passed. With existing ComfyUI running, execute from any directory:

```sh
nix run github:sguzman/open-city-project/5bb75535517dce5a86cb695d99365c3d8add7180#comfyui-open-acquire -- --download --accept-model-terms
```

On interruption rerun the identical command; partials retained. Hash-invalid completed partials require diagnosis, not automatic replacement. Upload the automatic acquisition receipt ZIP in ~/Downloads or return exact error. No manual packaging or inference. Actual pinned HF transfers, real resume behavior, and graph execution remain unverified. Generation workflow still pending.

## Returned acquisition receipt

Owner ran 5bb75535517dce5a86cb695d99365c3d8add7180 successfully; initial Nix archive fetch timeout recovered. Direct ZIP inspection: exactly acquisition.json, CRC pass. ComfyUI 0.43.0, checkpoint and T5 acquired with exact manifest lengths and expected SHA256s; total 5,745,535,406 bytes, both resumed_from=0, acknowledgment true, inference false. Actual weights remain local; hashes verified by owner-run downloader and checked against receipt, not independently computed on agent host. Real resume not exercised. No additional downloads needed. [First alternate generation study](open-wind-v1.md) prepared, CI pending.
