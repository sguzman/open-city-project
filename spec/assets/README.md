# Asset ontology and mini-campaigns

The asset program is shared across C03 (procedural methods), C04 (art and asset production) and domain campaigns. It is hierarchical and individually addressable, not a flat list of meshes. [Catalog](catalog.json) defines stable candidate IDs and branches. [Specification contract](family-contract.md) defines the readiness gate. [Shared geometry contract](geometry-contract.md) defines coordinate, assembly and export conventions. [Asset acceptance](acceptance.md) defines structural and inspection gates. [Passenger car study](families/A02/car/README.md) illustrates the intended level of structural planning.

| ID | Family | Branches | Candidate types | Campaigns |
| --- | --- | ---: | ---: | --- |
| A01 | Humans | 6 | 36 | C03, C04, C05 |
| A02 | Road vehicles | 5 | 27 | C03, C04, C08 |
| A03 | Two-wheel and small mobility | 3 | 16 | C03, C04, C08 |
| A04 | Birds | 3 | 14 | C03, C04, C09 |
| A05 | Other animals | 4 | 15 | C03, C04, C09 |
| A06 | Trees | 4 | 16 | C03, C04, C07 |
| A07 | Other vegetation | 3 | 11 | C03, C04, C07 |
| A08 | Architecture | 5 | 29 | C01, C03, C04, C14 |
| A09 | Street infrastructure | 4 | 22 | C01, C03, C04, C08 |
| A10 | Terrain and water | 3 | 16 | C01, C03, C04, C07 |
| A11 | Everyday objects | 4 | 24 | C03, C04 |
| A12 | Fictional weapons and equipment | 1 | 3 | C03, C04, C10 |
| A13 | Atmospheric visual assets | 2 | 9 | C04, C07 |

The catalog contains 13 families, 47 branches and 238 candidate types. This is a starting ontology, not a production backlog or exhaustive inventory. Types, components, styles, behaviors and variant axes may need separate classifications; branches are research groupings rather than strict inheritance. New branches require stable IDs and links. Fictional weapon props are catalogued only; combat and their inclusion are not approved. No requirement to model all types for M00 or M01.

## Work selection

Continue A02 targets road vehicles; Continue A02.car targets passenger cars; a leaf ID targets a specific subtype. C03/C04 coordinate shared tools, not duplicate family research. Each mini-campaign owns its own research records, specification, schematics, generator requirements and evidence. Normative files live at spec/assets/families/<family>/<branch>/; research evidence under campaigns/C04-assets/research/<family>/<branch>/. Do not create empty directory trees merely to imply progress.

M00 establishes the taxonomy and contract; M01 selects a bounded representative set based on R01 needs. Before each production asset, complete the selected family readiness gate. Procedural construction, original manual modeling, permissively licensed adaptation and hybrid assembly are allowed; choose proportionately to the asset's needs and record source lineage and inspiration under the [source and asset policy](../provenance.md). Placeholder and throwaway feasibility geometry is explicitly exempt when labeled and never counted as a production asset. 

## M01 selected representatives

See [G1 acceptance](g1-acceptance.md), [G2 acceptance](g2-acceptance.md) and [v1 interface reconciliation](g2-interfaces.md). Five bounded static prototypes are merged and archived; G3 native/browser inspection remains pending. Taxonomy membership is still not production scope.
