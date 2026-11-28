# Bench v1 — validated static prototype archive

Exact output from [run 46096154472](https://github.com/sguzman/open-city-project/actions/runs/46096154472). See [G2 review](../../../../spec/assets/families/A09/furniture/g2-review.md). Original GLB is encoded losslessly for Git storage; metadata preserves the original staging status.

From this directory, restore and verify in a new location:

```sh
mkdir /tmp/ocp-bench-v1
base64 -d bench.glb.b64 > /tmp/ocp-bench-v1/bench.glb
cp manifest.json validation.json SHA256SUMS /tmp/ocp-bench-v1/
(cd /tmp/ocp-bench-v1 && sha256sum -c SHA256SUMS)
```

SHA-256: `69f6c38230869553057b2d8501688574f624a3a28113977e10bfad5bb0d0b46d`. No G3 or final artistic acceptance. Do not reserialize the archived JSON when checking digests.
