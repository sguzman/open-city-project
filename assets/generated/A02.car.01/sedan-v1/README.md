# Sedan v1 — validated static prototype archive

Exact output from [run 46097693657](https://github.com/sguzman/open-city-project/actions/runs/46097693657). See [G2 review](../../../../spec/assets/families/A02/car/g2-review.md). The GLB is gzip-compressed without a timestamp and encoded losslessly in three ordered Base64 text parts to fit connector limits. Metadata retains original staging status.

From this directory restore into a new location of your choice:

```sh
mkdir sedan-v1-restored
cat sedan.glb.gz.b64.part-* | base64 -d > sedan-v1-restored/sedan.glb.gz
gzip -dc sedan-v1-restored/sedan.glb.gz > sedan-v1-restored/sedan.glb
cp manifest.json validation.json SHA256SUMS sedan-v1-restored/
(cd sedan-v1-restored && sha256sum -c SHA256SUMS)
```

Original GLB 477520 bytes, SHA-256 `1fe125e55633f7b1e508e14f90c13abf5385bef9b06c5bd66b96231bdc983c44`. Do not reserialize archived JSON when checking hashes. No G3 or final artistic acceptance.
