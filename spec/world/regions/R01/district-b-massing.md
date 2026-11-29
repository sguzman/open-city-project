# R01 — District increment B: massing study

Status: reversible technical proposal within owner-approved V1 footprint. A is executed and preserved. This study defines temporary envelopes, not production assets, architectural design, accessible interiors or new creative commitments.

[Machine-readable massing study](district-b-massing.json) · [Analytical validator](../../../../tests/r01-district-b-massing-study.mjs)

The proposed 12 simple volumes support six parcel programs: additional inland commercial depth in P01/P03/P05, two courtyard apartment wings in P02, a small public restroom in P04 and bungalow/apartment envelopes in P06. P04 remains primarily open park. All original A storefronts remain untouched. Volumes use explicit metre dimensions and heights and leave at least 4 m beyond A's x=112 limit for new commercial placeholders. Height and arrangement are provisional. No new production family or real businesses.

The massing validator body ran in agent JS using fetched source data: 12 envelopes across 6 parcels, 66 non-overlap pairs, 6 negative cases rejected. Standalone Node/CI unrun. Reproduce with `node tests/r01-district-b-massing-study.mjs`.

## Next implementation gate

Generate a nonoverlapping ground partition from the frozen approved region/layout and executed A records. Extend zones to the full 300×340 m rectangle; preserve A coverage and add surfaces only outside it (lower foundations explicitly allowed). Reserve the union of 17 internal road corridors, 12 intersection squares and 3 expansion connectors; avoid duplicated overlap faces at junctions. Use six parcel envelopes and original provisional ground colors; retain the full A asset population and add these labeled diagnostic masses as simple cuboids. The full 24 m road reservation is not a drivable lane design. Preserve the A binary; verify ground coverage, surface overlaps, road/parcel references, port boundaries, all preserved A instances and 12 masses, then native/browser captures. Fix overview framing for the expanded district. Defer weather/sound and production refinements to C and their existing gates.
