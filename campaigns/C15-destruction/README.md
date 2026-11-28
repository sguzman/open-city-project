# C15 — Structural damage and destruction

Owner approved gradual research on 2026-11-28. This is a cross-cutting campaign, not an instruction to replace the current M01 integration queue or to make every object destructible. D07 fidelity, supported gameplay, specific destructible types and performance budgets remain open. No engine, library, material constants or fracture algorithm selected.

## Research sequence

| Task | Evidence required |
|---|---|
| C15-01 | Literature and method comparison, source/license review; material/assembly ontology, definitions and schematics. |
| C15-02 | Versioned optional damage representation contract: component IDs, connection graph, material domains, candidate fracture surfaces, rest state, deformation and debris bounds; no breakage assumptions from visual mesh alone. |
| C15-03 | Small reproducible benign test specimens: compare precomputed fracture patterns, bond separation, grain-aware splitting and ductile deformation. Verify conservation/geometry, seeded repeatability, no initial visible seams, plausible failure progression, reject invalid inputs. |
| C15-04 | Evaluate runtime cost and compatibility with pinned native/WASM stack; compare representation, solver and hybrid options, bounded debris and distance/detail policies, reset/persistence. No performance targets invented. |
| C15-05 | Propose one inspectable integration fixture, measure and batch owner review before extending to production asset families. |

Work in small reversible increments; complete the current laboratory gate first unless owner explicitly targets C15. Existing immutable GLBs and intact manifests remain valid. Coordinate with C03 geometry, C04 asset production, C08 vehicles, C09 persistence, C11 runtime and C12 QA. Avoid introducing required physics metadata for intact static prototypes until an adapter/contract is reviewed.

## Candidate approaches (not selections)

* Component/bond graph for joints, fasteners and assemblies; material-aware break thresholds calibrated from reference/test evidence, not arbitrary health points.
* Precomputed candidate fracture topology for brittle objects, generated interior surfaces, optional grain direction for anisotropic materials.
* Runtime stress proxies or solver-guided activation; compare against offline fracture simulation on small reference cases.
* Ductile permanent deformation for vehicle panels rather than treating metal as glass. Separate cosmetic deformation from structural and gameplay response.
* Stable IDs and deterministic event/seed inputs where practical; test actual platform parity instead of assuming identical floating-point trajectories.

Acceptance evidence must distinguish plausible visual/game behavior from engineering-grade prediction. Do not promise full-city destructibility, realistic engineering simulation, or a particular physics dependency. No destruction assets or runtime implementation yet.

## Research starting points

See [owner decision history](../../spec/creative-decisions.md#candidate-research-campaign--procedural-damage-and-destruction) for initial references; verify sources, suitability and rights during C15-01.
