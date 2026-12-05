# Local ComfyUI manufacturing

Owner starts existing ComfyUI normally. From updated Open City Project checkout run the repository app:

```sh
nix run .#comfyui-inventory
```

If local port is not 8188, the optional sole argument is the port number. The app uses read-only loopback HTTP GET requests to documented ComfyUI /system_stats, /object_info and optional /models/{folder} endpoints. See https://docs.comfy.org/development/comfyui-server/comms_routes . It writes a minimized report to `manufacturing/comfyui/inventory.local.json`: ComfyUI version, VRAM bytes, relevant audio node class names and input/output types, candidate model basenames. It excludes system argv, paths, device names, arbitrary dropdown strings and unrelated model lists. Filename and node names are still user-local information: review before sharing. Return that JSON to the agent (attachment or reviewed repository commit). No workflow execution, package installation, model download, external connection or automatic Git changes.

The report is discovery only: no exact model hashes, license acceptance or graph compatibility inferred. Some model names may not be discovered if their loaders are generic, or optional routes are absent; record gaps, do not assume absence. Do not commit model weights or unreviewed outputs. Future job directories must contain their complete runnable graphs, pinned requirements, download/setup helper, prompts, seeds, batch runner, collection and validation; no manual fetching or script pasting. See [handoff](../../spec/audio/local-comfyui-handoff.md).

Local mock test: `node manufacturing/comfyui/inventory.test.mjs` in repo Nix shell. Included in specification check. No real server run until owner executes.
