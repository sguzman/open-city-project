# Asset acceptance and inspection contract

Status: baseline specification. Actual mesh tests, target performance budgets and visual acceptance remain pending. Complements the [geometry contract](geometry-contract.md) and [family readiness gate](family-contract.md).

## Three separate gates

| Gate | Required result | Evidence |
| --- | --- | --- |
| G1 — Specification | Selected types, references, dimensional and structural diagrams, constraints, interfaces, manufacturing route and review complete | Family readiness manifest at spec-ready |
| G2 — Artifact | Every mandatory automated check passes on exported geometry and metadata | Versioned validation report linked to exact input, output hashes and generator revision |
| G3 — Presentation | Artifact imports on both target profiles and passes consolidated visual review | Runtime logs, inspection captures, owner QA and measured budgets |

A G1 pass does not imply a G2 or G3 pass. Failure returns work to the owning specification, generator or runtime layer. Placeholders and isolated technical fixtures are separately identified and cannot count as accepted production objects.

## Artifact check registry

| ID | Check | Applicability |
| --- | --- | --- |
| AV01 | Parseable GLB; buffer/accessor ranges, indices, references and finite transforms | All GLB assets |
| AV02 | Declared scale, bounds, ground or joint pivot and directional convention | All |
| AV03 | Winding, normals, triangle degeneracy and family topology rules | All meshes |
| AV04 | Closed surfaces where required; explicitly declared intentional open surfaces | Per component |
| AV05 | UVs, material assignments and texture references; no missing external resource | Textured and materialized assets |
| AV06 | Attachment frames, component interfaces, joint alignment and clearance | Modular or articulated assets |
| AV07 | Collision geometry and semantic interaction anchors | Interactive/solid assets |
| AV08 | Rig hierarchy, valid skin weights and animation/pose bounds | Rigged assets |
| AV09 | LOD compatibility, bounds continuity, triangle and resource counts | Where LODs are required |
| AV10 | Same inputs, seed and toolchain produce repeatable output or documented equivalent invariants; versioned manual edits retain reproducible lineage and validation | All manufacturing routes |
| AV11 | Provenance, source rights and license notices, source/parameter revisions, adaptation history and output hashes ([policy](../provenance.md)) | All |
| AV12 | Native and browser import; missing assets or validation errors absent | Runtime assets |

Specify numerical tolerances and budgets at family scope. Do not invent global triangle counts or claim visual quality from a structural validator. A check can be not-applicable only with a documented reason; a skipped or unexecuted check is pending, not passed.

## Required inspection views

Use a neutral scale reference and simple lighting independent of the final environment. Provide front, rear, side, top and orbit views when applicable; add close views for materials and joins, variant comparison, LOD transitions, collision/anchor overlays and animation where appropriate. Label family, type, variant, generator revision and seed. Show physical dimensions and relevant triangle/texture/resource counts. Distinguish rendering artifacts from geometry defects.

Acceptance review records explicit pass, fail or pending for each mandatory item, environment, evidence URI or repository path, revision and known limits. No silent promotion. The owner reviews consolidated visual output; agents may run technical validation autonomously.
