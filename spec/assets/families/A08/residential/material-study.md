# Residential conforming material boundary study

Analytical nominal fixtures only. Extend the existing Cartesian boundary cell method with globally propagated X/Z aperture edges and Y level/frame cuts; preserve the gable ridge and never introduce internal vertical cuts within the nominal roof wedge. Cancel internal faces before material classification. Assign each remaining face its solid owner's material, except body vertical faces, where aperture/inset membership determines wall, frame, opaque glazing or closed door. No overlays. Coordinate rounding 1e-9 m as in the boundary baseline. This conservative global grid trades extra triangles for conforming edges; localized optimization is deferred until measured need.

| Type | Logical vertices | Triangles | Genus | Surface m² | Volume m³ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bungalow | 1646 | 3296 | 2 | 431.893274 | 357.7613 |
| Apartment wing | 2508 | 5012 | 0 | 1564.0752 | 2824.373568 |

All oriented edge incidences, connected vertex links, triangle areas, topology and signed volumes checked; material area totals equal exposed surface. Compare each facade role to the component report: the bungalow front wall loses precisely 1.12 m² at the canopy contact, without covering any insert. Apartment facade roles remain unchanged. Three negative fixtures (changed expected wall area, missing roof material, changed frame width) rejected in agent JS. Nix execution pending; no GLB, render vertex count, UV, normal export, collision or runtime verification. Exact nominal counts are regression fixtures, not a production performance budget.

Next: full local and world attachment frames, import convention and generator budget/acceptance review. G1 remains draft.
