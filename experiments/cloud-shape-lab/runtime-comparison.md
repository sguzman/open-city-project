# R01 controlled cloud texture comparison

Compare the existing V1 masks and the independently verified cellular research masks, with the same renderer, district geometry, weather presets, camera and capture harness. Default remains V1. The cellular variant is opt-in via OCP_CLOUD_TEXTURE_VARIANT=cellular. The two variants use the existing locked native and browser builds and identical capture acceptance checks. Compare cloud-on/off and clear/overcast captures within each backend; record mask hashes and visual differences. No production promotion or rendering-style decision is implied. Preserve V1 as fallback. ## Verification — 2026-12-04 UTC

Exact head 5056671e844e98308b8c3259535efc4327d46ab4: [four matrix jobs passed](https://github.com/sguzman/open-city-project/actions/runs/47259977725); cloud generator repeat 47259977760 passed. Downloaded all four evidence ZIPs; compared SHA256 against GitHub digests, ZIP CRC and every internal SHA256SUMS entry. All passed.

| Backend / variant | Artifact ID | Clear on/off RGB MAE | Overcast on/off RGB MAE | Clear pixels changed >3 (%) | Overcast pixels changed >3 (%) |
| --- | --- | ---: | ---: | ---: | ---: |
| Native V1 | 15806720682 | 6.2742 | 2.1347 | 36.066 | 35.809 |
| Native cellular | 15806745527 | 0.9602 | 1.0966 | 7.931 | 22.226 |
| Browser V1 | 15806218810 | 5.9198 | 2.0112 | 34.207 | 34.051 |
| Browser cellular | 15806865669 | 0.8855 | 1.0268 | 7.425 | 21.205 |

MAE is mean absolute difference over all RGB channels and full frame. Changed pixels use maximum absolute channel difference >3. Cross-variant cloud-off RGB MAE: native clear/overcast exactly 0; browser clear 0.00034 and overcast 0.00014. Cross-variant cloud-on MAE native clear/overcast 5.69221/1.15875, browser 5.40248/1.10185. Actual screenshots inspected side by side: clear cellular removes broad gray veil and reveals distinct separated wisps, but flat horizontal silhouettes and artificial spacing remain; overcast subtle. Accept experimental comparison, retain V1 default, no final art or style approval. No physical hardware performance claim.

