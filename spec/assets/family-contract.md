# Family specification and modeling readiness contract

Status: baseline process approved in principle by owner instruction; machine-readable manifest schema and validation are implemented; expanded CI verified in [run 46083211833](https://github.com/sguzman/open-city-project/actions/runs/46083211833). No production model is ready by virtue of appearing in the catalog.

## Required pre-model package

1. Scope, stable type IDs, inclusion/exclusion and milestone target.
2. Rights-cleared reference matrix: real examples, observations, source URL, date, rights and uncertainty; separate visual inspiration from reusable source assets.
3. Domain ontology: subtypes, part-of relationships, interfaces, component multiplicity, material classes, lifecycle and compatibility.
4. Orthographic or structural schematics with dimensions/units, coordinate axes, named attachment points, silhouettes, exploded assembly and variant comparisons where applicable. Label provisional figures; references must support final numeric ranges.
5. Parametric contract: parameter types, units, defaults, ranges, correlated variables, hard constraints, seed streams, allowable combinations and invalid configurations.
6. Appearance contract: shape language, silhouette, palette, materials, wear, regional fit and approved fidelity tier.
7. Runtime interface: scale, origin, coordinate convention, GLB export, naming, collision, rig, animation, LODs, surface response and interaction affordances when relevant.
8. Manufacturing design: compare original procedural/manual, rights-cleared adaptation and hybrid routes as applicable; specify inputs, outputs, assembly order, dependency DAG, failure behavior, reproducibility and test fixtures. The manifest's generator section remains the manufacturing section, even for nonprocedural routes.
9. Acceptance: automated structural checks, geometric tolerances, performance budget, reference comparisons, inspection views and batched visual QA. Mark irrelevant items with rationale rather than silently omit.

## Manufacturing route selection

The owner permits licensed model reuse and adaptation alongside original construction. Use a proportionate pre-model package: retain semantic components, dimensions, relevant variant controls and compatibility, but do not require a from-scratch procedural reconstruction or an exhaustive study of an entire taxonomy. For adaptation, describe the source, license clearance, original modifications or variant method, normalization, topology assumptions and validation under the [source and asset policy](../provenance.md). Existing accepted specifications remain valid; material changes to their geometry or interfaces require a versioned family review. Reference-only research does not confer asset reuse rights.

## Gate

Stages: unscoped → research → spec-draft → spec-ready → prototype → validated → accepted. Spec-ready requires traceable evidence for every relevant item, validated schema and no unresolved blocking shape/interface decisions. A review may be technical; owner approval is reserved for creative direction or milestone QA. No fabricated progress. A draft or a sample schematic is not spec-ready. Prototype only after the gate, except an explicitly isolated feasibility spike or placeholder. Discoveries during modeling return to the spec and its decision log before production changes; do not hide design decisions in generator code. Update registry/checkpoint and record evidence. No promise that all design uncertainty can be eliminated beforehand.

## Shared concepts

Separate class (what an object is), composition (what parts it has), variant (one valid configuration), instance (placement and state in the world), generator (manufacturing process) and artifact (output with version and provenance). Inheritance is not composition; use typed relationships such as is_a, part_of, attaches_to, compatible_with, material_of, variant_of, generated_by. Prefer independent parameter streams keyed by stable IDs to avoid seed changes cascading into unrelated types.

## Schematics

Choose view types by family: vehicles use side/front/top silhouettes, assembly, attachment and wheel envelopes; humans/animals use anatomy, joint hierarchy, proportion and clothing/skin interfaces; trees use growth architecture, branching and canopy; architecture uses plan/elevation/section and modular interfaces; infrastructure uses placement, section and attachment; everyday props use dimensions, construction and contact surfaces. SVG/Mermaid are preferred where appropriate. Store schematic source and links next to the spec; later automated rendering must consume the same data rather than duplicate facts.

## Readiness manifest

Every branch advanced beyond unscoped must have `manifest.json` at its canonical family/branch path. The [JSON Schema](../schemas/asset-family.schema.json) covers scope, evidence, blockers, review and the nine required package sections. The [sedan example](families/A02/car/manifest.json) is deliberately incomplete. Automated validation checks stage agreement, catalog membership, evidence file existence and readiness prerequisites; it cannot judge the scientific quality of research or aesthetic merit. Those require explicit review. Scope, ontology, parameters, generator and acceptance cannot be marked not-applicable. No automatic promotion from a passing schema.
