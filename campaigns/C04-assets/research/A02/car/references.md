# A02.car — Dimensional references

Accessed 2026-11-27. Published numerical specifications only; no manufacturer images, CAD, distinctive body design, logos or trademarks are reused in generated assets. Sources identify measurements, not game brands. Modern reference years do not decide game era.

| ID | Reference | Length m | Width m | Height m | Wheelbase m | Wheelbase/length |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| S01 | 2025 Honda Civic LX | 4.694 | 1.801 | 1.415 | 2.736 | 0.583 |
| S02 | 2025 Honda Accord LX | 4.971 | 1.862 | 1.450 | 2.830 | 0.569 |
| S03 | 2027 Hyundai Sonata Hybrid | 4.910 | 1.859 | 1.445 | 2.840 | 0.578 |

- S01: [2025 Honda Civic LX manufacturer specifications](https://hondanews.com/en-US/releases/release-c28e8d1efb94e520fef21ff3f800cb30-2025-honda-civic-sedan-specifications-features).
- S02: [2025 Honda Accord LX manufacturer specifications](https://hondanews.com/en-US/releases/release-008e554add341b8444085beaa2074089-2025-honda-accord-specifications-features).
- S03: [2027 Hyundai Sonata Hybrid manufacturer specifications](https://www.hyundaiusa.com/us/en/vehicles/sonata-hybrid/compare-specs).

S01 and S02 are base LX trims; track and tire dimensions are paired with that trim. S03 page currently identifies 2027, not 2025; track/tire values omitted. Width conventions should be confirmed before production; S03 explicitly excludes mirrors. Inch conversion is exactly 0.0254 m/in. [Normalized measurements](../../../../../spec/assets/families/A02/car/measurements.json) retain paired samples. Do not use independent minima/maxima as a statistical population. No evidence for separate front/rear overhang split, interior geometry, exact wheelhouse clearance, panel thickness or loaded rolling radius.

## Recheck — 2026-11-28 UTC

All three manufacturer pages opened directly. S01 LX exterior rows confirm 107.7 in wheelbase, 184.8 length, 70.9 width, 55.7 height, tracks 60.9/62.0 and 215/55R16 tire. S02 LX confirms 111.4 wheelbase, 195.7 length, 73.3 width, 57.1 height, 63.0/63.8 tracks, 225/50R17 and unladen clearance 5.3 in. S03 2027 page confirms 111.8 wheelbase, 193.3 length, 73.2 width without mirrors, 56.9 height and minimum clearance 5.3 in. Honda table does not explicitly state mirror convention. No proprietary geometry copied; tire size arithmetic is nominal, not loaded measurement. No local vehicle population survey.
