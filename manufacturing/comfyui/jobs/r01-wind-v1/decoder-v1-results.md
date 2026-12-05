# Decoder mechanism probe — returned evidence (2026-12-05)

Owner ran 3c2c2a2c40419df069cf2e44b7c51f22c52772a7 successfully. All 11 expected ZIP members present, all CRCs pass, all 10 declared binary SHA256s and byte lengths match, finite float32 values, manifest RMS values reproduced within 1e-7. Strict 244/244 tensor audit, no remapping; original full latent SHA256 exactly 58a6213843fb2e4078299a2743239f3b88b615bb9b275525884e5f330ec339e1. Same RTX3090, CUDA13.2, Torch2.15.0+cu132, FP32 TF32 off. Fixed latent slice offset96 length64. Zero latent exactly zero, constant latent exactly constant over time and agrees with per-channel fixed mean within 2.3841858e-7 (FP32 reduction). No clipping in any case. No owner-private paths or raw bytes published.

Metrics on central samples [16384,245760), exactly 896 patches of 256 samples. Welch16384 Hann half overlap constant detrend, channel mean PSD, 61-bin median subtraction in log domain, mean max +/-1 bin at k=12..63 (172.265625Hz multiples). Mean patch RMS = RMS of stereo mean patch across all blocks; patch power % = squared patch RMS / central signal mean square *100. Absolute RMS important for OOD controls.

| Case | Central RMS | Patch RMS | Patch power % | Grid dB | Phase MS CV |
|---|---:|---:|---:|---:|---:|
| fixed-on-a | .047334421 | .010025866 | 4.486314 | 3.351482 | .190919 |
| fixed-on-a-repeat | .047334421 | .010025866 | 4.486314 | 3.351482 | .190919 |
| fixed-on-b | .047337489 | .010023417 | 4.483541 | 3.349317 | .190920 |
| fixed-off-a | .047334713 | .010023589 | 4.484221 | 3.350245 | .190918 |
| fixed-off-b | .047334713 | .010023589 | 4.484221 | 3.350245 | .190918 |
| zero-off | .032997861 | .007403375 | 5.033707 | 8.060248 | .258368 |
| constant-off | .026419269 | .020993214 | 63.141697 | 18.314878 | .651060 |

Same seed noise-on repeat bit identical across all samples. Noise-off different seeds also bit identical. Noise-on seed A vs B difference RMS .000279482756, max .00180466194. On-A vs off-A RMS .000197736382, max .00113023818. Noise disabled changes grid prominence by .001236425 dB, patch power .002093385 percentage points. Stochastic bottleneck perturbation insufficient to explain artifact. Zero and constant latent output is not a valid reconstruction quality benchmark (OOD); it identifies deterministic decoder structure.

## New exact periodicity result

On the same central region, compare y[t+P] to y[t] directly, both channels. At P=8192 **every overlapping sample is bit-identical** in zero-off and constant-off (max and RMS difference exactly 0). At P=4096 differences are nonzero (zero RMS .00987004719, constant .01141360929); at P=256 zero RMS .0562161931, constant .0238232352. Fixed-off at P8192 RMS difference .0682004555. These are tested periods, not proof of minimal period. Mean-block power by period:

| Period samples | Fixed off % | Zero off % | Constant off % |
|---:|---:|---:|---:|
| 256 | 4.4842 | 5.0337 | 63.1417 |
| 512 | 4.6111 | 22.8648 | 64.8991 |
| 1024 | 4.9821 | 29.1261 | 70.4327 |
| 2048 | 5.7926 | 44.6666 | 80.0937 |
| 4096 | 7.0801 | 97.7633 | 95.3340 |
| 8192 | 8.1879 | 100 | 100 |

Zero-off central stereo DC .00180602/.00271630; constant-off .00339134/.00004996. 256-phase mean waveform correlation with fixed-off is only .04993 for zero and .78424 for constant, so a single universal zero-input bias subtraction is not supported. The actual artifact shape depends on latent values.

## Structural hypothesis and bounded next decision

Pinned official autoencoders.py blob b822af8ceda19296dc766471270db0e7c38b326e: TransformerResamplingBlock decoder learned new_tokens (16 output tokens per latent frame), stride16, chunk_size32, effective chunk_size34 (two latent frames, each 17 tokens), midpoint-shifted second half of transformer layers, then select output tokens, learned 3-tap weight-normalized mapping to 512 patch channels, PatchedPretransform rearranges 2*256 channels into waveform. 8192 samples is exactly two 4096-sample latent frames and 32*256 waveform patch samples; matches decoder's chunk geometry. Deterministic repeating output for stationary inputs is plausible for this architecture and not by itself proof of a software bug. The fixed varying-latent reconstruction's strong 256-phase bias is the relevant quality defect. Need distinguish learned output mapping bias vs learned token structure vs attention chunk phase, not assume one cause.

One bounded intervention study next: temporarily zero only final decoder mapping bias (if present), temporarily change chunk phase by adding one latent-frame guard on each side and cropping corresponding 4096 samples (same aligned center; compare interior only), and combine two chunk-phase decodes by averaging. Inspect source and tensor shape before edits, preserve original weights, noise disabled, original fixed latent and zero/constant controls, log no-change baseline. For mapping bias, algebraic identity predicts subtracting the same 512-vector repeated each 256 samples; check exact agreement up to FP32 rounding and test whether learned bias accounts for artifact. For chunk-phase shift, compare 8192 structure in OOD controls and 256 comb in fixed latent; guard lengths/padding may alter boundary context so exclude ample edges. Evaluate actual fidelity against matching cropped reference (spectral error and off-grid tone amplitude), not just lowered comb power. No unvalidated repair integrated into ComfyUI. If these interventions fail to give useful reductions without reconstruction damage, stop this decoder repair branch and evaluate alternate ComfyUI-compatible models using installed inventory/rights preflight, rather than indefinite tuning or retraining. This is a provisional technical choice under delegated direction. No automatic model download, training, or permanent mutation. Automatic small ZIP on any later owner run; no owner action now.

Binary hashes:
{
  "latent_sha256": {
    "fixed": "b9ecf9fd8fa4244b13073a4cee2cb3a933b26a07aa65b14ff09592a51444fa46",
    "zero": "de2f256064a0af797747c2b97505dc0b9f3df0de4f489eac731c23ae9ca9cc31",
    "constant": "7e0ae29c15c448d57327620cbe721a258c589098288e4bcea505c37c90741cf8"
  },
  "output_sha256": {
    "fixed-on-a": "4fb1f443e6de0a24b83961c5a5ae2f4d7dbe890c644a807362b94a76f7c65794",
    "fixed-on-a-repeat": "4fb1f443e6de0a24b83961c5a5ae2f4d7dbe890c644a807362b94a76f7c65794",
    "fixed-on-b": "02f69d3012b889e23ec368f0867bc4b538fc6ba836ff30e10fff06f0e9ad36fd",
    "fixed-off-a": "28305229b33a96a65d70a6579ef3da4b185d061aad6617c94cd753af35ed9d7c",
    "fixed-off-b": "28305229b33a96a65d70a6579ef3da4b185d061aad6617c94cd753af35ed9d7c",
    "zero-off": "9b1d7f57cdcf973abaabba4085ca5ff5e07d0322f301a824f57e7b5d43692a08",
    "constant-off": "710b28ddd12e628a0e3e5df13ac91fc741ed6a103ef047bebee3ef3b1f0b8819"
  }
}
