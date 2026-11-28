# Palm v1 — validated static prototype archive

Exact fuller crown output from [run 46098540769](https://github.com/sguzman/open-city-project/actions/runs/46098540769). See [G2 review](../../../../spec/assets/families/A06/palm/g2-review.md). The GLB is timestamp-free gzip encoded in 19 ordered Base64 text parts because of connector limits. Original manifest retains staging status.

Restore from this directory into a new local directory:

```sh
mkdir palm-v1-restored
cat palm.glb.gz.b64.part-* | base64 -d > palm-v1-restored/palm.glb.gz
gzip -dc palm-v1-restored/palm.glb.gz > palm-v1-restored/palm.glb
cp manifest.json validation.json SHA256SUMS palm-v1-restored/
(cd palm-v1-restored && sha256sum -c SHA256SUMS)
```

Original GLB 2005916 bytes; compressed 576683 bytes. Do not reserialize archived JSON. No G3 or final artistic acceptance.
