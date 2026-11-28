# Storefront v1 — validated static prototype archive

Exact output from [run 46096708904](https://github.com/sguzman/open-city-project/actions/runs/46096708904). See [G2 review](../../../../spec/assets/families/A08/commercial/g2-review.md). Original GLB is encoded losslessly for Git storage; metadata preserves original staging status.

From this directory, restore and verify in a new location:

```sh
mkdir /tmp/ocp-storefront-v1
base64 -d storefront.glb.b64 > /tmp/ocp-storefront-v1/storefront.glb
cp manifest.json validation.json SHA256SUMS /tmp/ocp-storefront-v1/
(cd /tmp/ocp-storefront-v1 && sha256sum -c SHA256SUMS)
```

SHA-256: `9ba66a11af879a9d0067f2cddbc02dc20a03c31a913ce9cb75268a1ea661b980`. No G3 or final artistic acceptance. Do not reserialize archived JSON when checking digests.
