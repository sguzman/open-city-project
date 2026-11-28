# Sidewalk v1 — validated static prototype archive

Exact output from [run 46095612273](https://github.com/sguzman/open-city-project/actions/runs/46095612273). Original GLB, manifest and validation bytes preserved; the GLB is text-encoded losslessly for Git storage. The manifest is the original staging report; see [G2 review](../../../../spec/assets/families/A09/road/g2-review.md) for the later technical decision. No G3 or final art approval.

Restore in a new directory (do not overwrite any existing artifact):

```sh
mkdir /tmp/ocp-sidewalk-v1
base64 -d sidewalk.glb.b64 > /tmp/ocp-sidewalk-v1/sidewalk.glb
cp manifest.json validation.json SHA256SUMS /tmp/ocp-sidewalk-v1/
(cd /tmp/ocp-sidewalk-v1 && sha256sum -c SHA256SUMS)
```

GLB SHA-256: `87fc42a4ff7e184c606131ddfcc072f8721317c673c824c541cfbb659dc404b1`. Regenerate using the pinned generator inputs and compare with the stored bytes. Do not re-serialize the original manifest or validation report when verifying digests.
