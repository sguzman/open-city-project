# Bounded decoder intervention — returned results (2026-12-05)

Owner ran 695f8049a9bea4db132209bdb8a6ffffe918f799. All 12 CUDA cases completed; returned archive opened directly, exact 17 unique members, CRC pass, all 16 binary SHA256s and sizes verified against manifest, finite floats and RMS reproduced within 1e-7. Prior full/fixed latent and fixed baseline output hashes exact match. Reference from previous official archive matches expected SHA256. Reported before/after model-state hashes equal 1f36f1caedc42ffe4b390c6677d079716cf3ff392908c34236f3228d34512677. Mapping bias hash fd9543f4a46241c2890b993f89461dc64d07dce57857b0e830f85220dcdb8ae7. Audit 244/244 exact, no remapping; same RTX3090 Torch2.15.0+cu132 CUDA13.2, FP32 TF32 disabled. Noise off. No clipping. State fingerprint is owner-run evidence, not independently computed from private weights. No raw outputs published.

Central samples [16384,245760) of 262144-sample output, stereo. Welch16384 Hann half overlap constant detrend, channel-mean PSD; grid metric mean max +/-1 bin at harmonics12..63 of 172.265625Hz after subtracting median-filter61 dB background. Patch mean RMS = RMS of mean 256-sample stereo block; relative patch power = 100*patch RMS²/signal RMS². Average=(even+odd)/2 in float64 offline. Fixed reference exact cropped frames [96*4096,160*4096) from aligned prior WAV. Log spectral distance RMS of per-channel dB PSD difference across all bins with 1e-20 floor. Off-grid amplitudes from direct complex sinusoid projection at 997/2371 Hz for both channels on same central interval, signed amplitude error in dB. No alignment correction or normalization.

| Case | RMS | Patch RMS | Patch % | Grid dB | Fixed LSD dB |
|---|---:|---:|---:|---:|---:|
| fixed-base | .0473347 | .0100236 | 4.4842207 | 3.3502455 | 6.3564696 |
| fixed-bias-zero | .0473462 | .0100776 | 4.5304680 | 3.3968398 | 6.3558154 |
| fixed-even-guard | .0473347 | .0100236 | 4.4842206 | 3.3502467 | 6.3564743 |
| fixed-odd-guard | .0473776 | .0100015 | 4.4563891 | 3.4818733 | 6.2895595 |
| fixed-average | .0470271 | .0100115 | 4.5321205 | 3.4661141 | 6.4593082 |
| zero-base | .0329979 | .0074034 | 5.0337068 | 8.0602477 | — |
| zero-bias-zero | .0329854 | .0073476 | 4.9619580 | 7.9449830 | — |
| zero-even-guard | .0329980 | .0074033 | 5.0336146 | 8.0601463 | — |
| zero-odd-guard | .0329980 | .0074033 | 5.0336146 | 8.1635305 | — |
| zero-average | .0326269 | .0074033 | 5.1487816 | 8.1975073 | — |
| constant-base | .0264193 | .0209932 | 63.1416969 | 18.3148779 | — |
| constant-bias-zero | .0264373 | .0210160 | 63.1920808 | 18.3213739 | — |
| constant-even-guard | .0264193 | .0209933 | 63.1420684 | 18.3149961 | — |
| constant-odd-guard | .0264193 | .0209933 | 63.1420684 | 19.2103189 | — |
| constant-average | .0257955 | .0209933 | 66.2324448 | 19.7779993 | — |

Predeclared gates: grid delta <= -2dB, absolute patch-power change <= -50%, LSD increase <= .5dB, max absolute off-grid tone-error deterioration <=1dB, absolute RMS change <=10%. Compare bias-zero to base, odd and average to even guard.

| Intervention | Grid delta dB | Absolute patch power change % | LSD delta dB | Worst tone error delta dB | RMS change % | Gate |
|---|---:|---:|---:|---:|---:|---|
| bias zero | +.046594 | +1.080275 | -.000654 | -.000016 | +.024218 | fail both artifact gates |
| odd phase | +.131627 | -.440331 | -.066915 | +.037222 | +.090683 | fail both artifact gates |
| average | +.115867 | -.241269 | +.102834 | +.018595 | -.649921 | fail both artifact gates |

All three pass the provisional fidelity-change gates but not either artifact reduction gate. Wider [32768,229376) crop confirms: grid 3.332076 base, 3.377469 bias-zero, 3.332060 even, 3.469589 odd, 3.432705 average; no meaningful improvement.

Bias identity verified: base - bias-zero - tiled learned bias (reshape 2x256 then transpose) max residual 7.451e-9 fixed, 7.334e-9 zero, 3.609e-9 constant. Learned mapping bias is not the principal artifact source. Fixed even guard vs base central max difference 1.346e-5. Lag RMS at periods 256/4096/8192:
- fixed base .064750429/.070077608/.068200456; bias-zero same to displayed precision; even .064750399/.070077597/.068200450; odd .064826023/.070226954/.068212145; average .064358783/.069637017/.067813206.
- zero base .056216193/.009870047/0; bias-zero same; even .056216528/.009870275/0; odd .056211747/.009870275/0; average .055733017/0/0.
- constant base .023823235/.011413609/0; bias-zero same; even .023823098/.011413556/0; odd .023839900/.011413556/0; average .022442164/0/0.

Phase averaging cancels two-frame alternation in stationary artificial controls but leaves 256-phase mean essentially unchanged. This supports chunk parity as contributor to 8192 periodicity, not sufficient explanation/correction for actual varying-latent grid. No general claim that every Stable Audio 3 checkpoint/backend is defective. No candidate passed; close bounded repair campaign with negative result. Reject this tested Small SFX workflow for R01 wind, retain other manufacturing infrastructure and prior artifacts. No further GPU tests of this model unless new independent evidence and authorization. No audio promoted.

Next: alternate-model discovery/preflight, see [alternate model plan](alternate-model-v1.md). 
