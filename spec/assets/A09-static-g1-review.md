# M01 technical gate review — sidewalk and bench

2026-11-28 UTC. Review of the named nominal inspection candidates only, following provisional owner approval in [creative decisions](../creative-decisions.md). This is not a production approval or a declaration of verified runtime geometry.

| Required section | Sidewalk A09.road.04 | Bench A09.furniture.02 |
| --- | --- | --- |
| Scope | Four-module straight strip; transitions excluded | Selected vertical lower-back variant; no bevel, armrests or hardware |
| References | Three factual sources; nominal synthetic dimensions sufficient for bounded fictional strip, not regional calibration | Five factual sources; lower gap 50 mm, reference comparison only; no compliance or loading claim |
| Ontology | Slab, assembled route, material joint and route interface distinct | Six seat slats, four back slats, two rails, two uprights, four legs; separate proxy/anchor roles |
| Schematics | Dimensioned SVG source checked: 6000 x 1800 mm, 100 mm thickness, 27 mm crossfall | Lower-back SVG source checked: 1700 width, 920 height, 50 lower gap, 540 seat depth, six plan slats; older lean wording corrected |
| Parameters | Fixed parameters.json, correlated schema/validator, no arbitrary variant sampling | Fixed variants/lower-back.json; baseline preserved; correlated schema and validator |
| Appearance | Owner accepted material-only joints and provisional V1; color not fixed | Owner accepted lower-back/zero-bevel and provisional V1; timber/metal slots, color not fixed |
| Runtime | Continuous 8/12 prism and route datum, no interaction; LOD0 | Ten-box proxy, 3 inspection anchors, ground pivot, LOD0; no sitting animation |
| Generator | Five cross rings, outward faces and end caps; deterministic order/seed, 20/36 logical budget | 18 rectangular solids and 26 expected contacts, 144/216 logical budget; stable role IDs and seed domains |
| Acceptance | Existing CI baseline and agent JS proxy study; latest standalone Nix suite unverified | Existing CI baseline and agent JS proxy/component study; latest standalone Nix suite unverified |

The first eight sections are sufficiently specified for this bounded nominal technical review; final acceptance section remains draft pending standalone validation. Geometry realization, UV and physics import/visual checks belong to G2/G3; local field sampling and final art style remain future scope. No extrapolation to other family types. No production assets until G1 passes.

New bench evidence: [fixture](../../tests/bench-component-contact-study.mjs), 356fb30, checks all 153 pairs, all 26 required positive-area mating faces, connected graph and a 1 mm rail-gap negative. Exact selected parameter object was evaluated in agent JS runtime; Nix integration e361810 unverified.

CI access check: GitHub combined commit status returned empty; commit-workflow endpoint filters PR-triggered runs and returned empty for 7ebac0e. Public Actions and API endpoints could not be retrieved; local container has Node/jq but no Nix and DNS resolution for GitHub failed. None of these observations proves CI failure or success. Prior verified specification run 46089574222 predates new fixtures. Keep G1 pending, verify accessible exact run before promotion.
