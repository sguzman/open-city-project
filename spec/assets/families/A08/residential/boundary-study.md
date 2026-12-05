# Residential nominal exposed-boundary topology study

Component CI [47454373185](https://github.com/sguzman/open-city-project/actions/runs/47454373185) passed. Analytical geometry only, not a production export. Use exact component report coordinates rounded to 1e-9 m, Cartesian coordinate compression, axis-aligned solid cells, plus piecewise linear gable wedge. Add ridge to X cuts. Emit outward cell faces, cancel paired interfaces only with opposite cyclic winding, triangulate remaining faces in stable fan order. Confirm closed two-incidence oriented edges, connected boundary and cyclic vertex links, positive triangle area and signed volume matching sum of nonoverlapping solid volumes including half-box gable wedge. No boolean dependency.

Initial test incorrectly required Euler characteristic 2 for both models. The two porch posts each connect platform and canopy, both of which attach to body; each adds a topological handle. Expected bungalow genus 2 (Euler -2), apartment genus 0 (Euler 2). Corrected test checks topology explicitly, not merely watertightness. Porch is exterior open space, not an accessible interior; apartment parapet recess is open upward.

| Type | Cells | Removed shared faces | Vertices | Edges | Triangles | Euler | Genus | Volume m³ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A08.residential.01 | 112 | 199 | 264 | 798 | 532 | -2 | 2 | 357.7613 |
| A08.residential.03 | 43 | 74 | 112 | 330 | 220 | 2 | 0 | 2824.373568 |

Exact analyzer executed in agent JavaScript runtime. Four invalid variants rejected: unexpected topology 0; unexpected roof vertical cut; overlapping solid cells; overlapping solid cells. First negative-test runner attempt used unsupported structuredClone in the agent environment; replaced with JSON cloning and reran. Standalone Nix CI pending. Counts are analytical boundary before material subdivision: facade cuts not yet propagated across common edges, UVs, GLB export, normals after vertex duplication, runtime import and collision untested. Next finish conforming material subdivisions, complete frame transforms and budget/acceptance contract; no G1 promotion. Preserve source envelope/placement data.
