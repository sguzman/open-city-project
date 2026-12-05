# Local ComfyUI manufacturing

Owner starts existing ComfyUI normally. From updated Open City Project checkout run the repository app:

```sh
nix run .#comfyui-inventory
```

If local port is not 8188, the optional sole argument is the port number. The app uses read-only loopback HTTP GET requests to documented ComfyUI /system_stats, /object_info and optional /models/{folder} endpoints. See https://docs.comfy.org/development/comfyui-server/comms_routes . It writes a minimized report to `manufacturing/comfyui/inventory.local.json`: ComfyUI version, VRAM bytes, relevant audio node class names and input/output types, candidate model basenames. It excludes system argv, paths, device names, arbitrary dropdown strings and unrelated model lists. Filename and node names are still user-local information: review before sharing. Return that reviewed JSON to the agent as a chat attachment. The report and local staging directory are ignored by Git by default to avoid accidental publication. No workflow execution, package installation, model download, external connection or automatic Git changes.

The report is discovery only: no exact model hashes, license acceptance or graph compatibility inferred. Some model names may not be discovered if their loaders are generic, or optional routes are absent; record gaps, do not assume absence. Do not commit model weights or unreviewed outputs. Future job directories must contain their complete runnable graphs, pinned requirements, download/setup helper, prompts, seeds, batch runner, collection and validation; no manual fetching or script pasting. See [handoff](../../spec/audio/local-comfyui-handoff.md).

Local mock test: `node manufacturing/comfyui/inventory.test.mjs` in repo Nix shell. Included in specification check. Exact source commit 50a2d44387681be0f2cdc105db00637fa5b9afc1 passed [specification CI 47533568600](https://github.com/sguzman/open-city-project/actions/runs/47533568600), job 145715943359, with `OCP_COMFYUI_INVENTORY_TEST_PASSED`. This verifies the simulated HTTP API, not the actual installed ComfyUI or the Nix app invocation. No real server run until owner executes.

Owner execution instructions must identify the required checkout or use an explicit flake path. Do not assume the terminal is already in the project directory. Installed SFX checkpoint discovered in package-local ComfyUI model storage; do not download a duplicate. Actual server preflight and rights review still required before generation.
