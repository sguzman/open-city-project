# R01 — pilot neighborhood profile (research draft)

[Machine-readable profile](r01-profile-v0.json) · [authored baseline](r01-baseline.json) · [initial source audit](r01-source-audit.md).

## Source evidence and limitations

- **R01-R08** [Source](https://planning.lacity.gov/odocument/b76ef566-6a24-4603-a5cc-e040af8646c4/Venice_Coastal_Zone_Specific_Plan.pdf), §12 A, printed p.23 (PDF page 23); §11 B indexed text. text and p.23 screenshot inspected 2026-12-04. Pedestrian-facing residential entries, window rhythm, varied facade articulation, porches and planted transitions. Commercial shopfront articulation addressed separately. This is planning regulations; not measured conditions; no third-party media or dataset imported.
- **R01-R09** [Source](https://planning.lacity.gov/odocument/afac402d-88ce-4fad-b19a-7122a026fe0f/Draft_VENICE_Policy_Document_August_2023_For_Release.pdf), August 2023 draft, printed pp.49–50, LU32–33. parsed text inspected; screenshot request failed. Supports residential courtyard/bungalow forms, architectural articulation and compatible landscape/site design. This is draft policy, not adopted regulation or survey; no third-party media or dataset imported.
- **R01-R01** [Source](https://beaches.lacounty.gov/venice-beach/), county facility description. direct text inspected 2026-12-04. Beachfront promenade connects recreation, shops, dining, rental and restroom facilities. This is county facility description; no third-party media or dataset imported.
- **R01-R02** [Source](https://beaches.lacounty.gov/la-county-beach-bike-path/), county route description. direct text inspected 2026-12-04. Paved coastal bicycle route distinct from the beach. This is county route description; no third-party media or dataset imported.

The municipal community-plan landing page was indexed but direct reopening failed. The August 2023 PDF is explicitly a draft; do not treat as current law. The selected facts are qualitative, not observed distributions or compliance requirements. No source image, geometry, address, map, or copyrightable expression reproduced. Other prior source-audit access claims are not independently verified by this turn; use only these verified references for this profile.

## Fictional profile

| Zone/parcel | Role | Proposed treatment |
|---|---|---|
| P01 | small commercial frontage | vary entry and glazing rhythm within existing envelope |
| P02 | courtyard apartments | outdoor shared court, visible residential entries |
| P03 | restaurant and bicycle rental | recognizable bicycle parking and frontage |
| P04 | pocket park and public restroom | small civic shelter and planted seating edge |
| P05 | market and small shops | different storefront rhythm; no actual brands |
| P06 | bungalows and apartments | low-rise residential frontage and garden transition |
| Z01 | beach | recognizable shoreline transition without changing land boundary |
| Z02 | promenade | visual walking and bicycle distinction; lane topology deferred |

Retain approved 300 × 340 m footprint, existing A/B geometry, road graph and ports. Proposed treatments are original design interpretations; no new building positions, heights, colors or materials approved here. Public/private transition and architectural detail take priority over exact municipal rules. Residential and commercial programs are fictional, not surveyed land use. Existing benches, palms, sidewalk and storefront prototypes can be reused or studied without claiming production acceptance.

## Bounded next family research

- A08.residential.01: bungalow (unscoped)
- A08.residential.03: courtyard apartment (unscoped)
- A08.civic.01: public restroom (unscoped)
- A09.furniture.04: bike rack (unscoped)
- A09.furniture.05: planter (unscoped)
- A10.water.02: shoreline (unscoped)

These six are proposed research representatives, not authorized production generators. Begin with courtyard apartment and bungalow as a shared residential branch, then public restroom, small street furnishings and shoreline. Each selected type requires the existing nine-section G1 family gate; do not alter catalog stages before actual evidence. Reuse storefront study for commercial diversity; no wholesale new commercial family required. Defer crosswalk/bike lane topology to transportation contracts; no gameplay scope.

Unknowns remain explicit in profile: no measured architecture distributions, demographic sampling, final D04/D09, interior access or D13 targets. C14 aggregate dataset audit remains pending until useful; no blanket redistribution clearance. M02-02/03 remain in progress pending standalone profile validation and bounded source/identity disposition. 

## Integrity validation checkpoint

A standalone Node validator is integrated into the existing Nix specification check. It recomputes the four Git blob hashes and checks exact coverage, authored inventory, source record shape, catalog references and nine negative fixtures. This is structural validation only, not a source truth or licensing determination. CI pending. On 2026-12-04 the two municipal PDF URLs could not be reopened via web; county pages were accessible. Earlier PDF access claims remain historical and are not independently confirmed in this turn. Do not block the existing fictional design on these inaccessible PDFs or present them as fresh verification; independently corroborate residential morphology during G1 research.

## Bounded C1 disposition — 2026-12-04 UTC

Exact validator head 418c13f85f6288675a71052b4077f2b244d27b02, [specification CI 47449371852](https://github.com/sguzman/open-city-project/actions/runs/47449371852), job 145446920518, success with OCP_R01_PROFILE_VERIFIED: 8 profiles, 4 source records, 6 candidates, 4 pinned blobs, 102000 m², 9 negative tests. This verifies structure and baseline only, not source truth. Independently obtained official indexed county descriptions and LA Citywide Historic Context Statement parsed text corroborate the coastal recreation and historical residential morphology; see [residential reference matrix](../C04-assets/research/A08/residential/references.md). PDF screenshot retrieval failed; no image inspection claim. Original profile is preserved as tested research snapshot. M02-02/03 complete for bounded authored-map/qualitative reference profile only, with no external dataset or media ingestion; C14-02 aggregate data and C14-03 final owner review remain outstanding. C01-02 broader source rights remains in progress. Six types scoped for research, no production promotion, final art or hardware approval. Separate sedan manufacturing push workflow failed again, outside C1 scope.
