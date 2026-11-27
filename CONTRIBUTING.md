# Contribution and documentation guide

The project is specification-first. Creative decisions belong to the owner; engineering choices must be traceable and reversible until validated.

## Repository conventions

| Path | Purpose |
| --- | --- |
| README.md | Concise public introduction and stable navigation |
| spec/ | Normative specifications, schemas, ontology and referenced schematics |
| campaigns/ | Research plans, evidence and experiments, not duplicate normative specs |
| project/ | Machine-readable campaign and milestone status |
| PROJECT_STATE.md | Short continuation checkpoint |
| docs/ | Published site source; not a second specification tree |
| AGENTS.md | Agent operating rules |

Keep one authoritative location for each definition. Use relative links, stable IDs, units, version and status labels; distinguish approved, draft, and superseded material. Schematics must state whether they represent actual data or concepts. Store generated diagrams alongside their input and generation method. Avoid redundant summaries, decorative badges, gratuitous emojis, promotional claims, dated progress dumps and unsupported completion statements in the README. Keep progress in the registry, and update links, indexes and checkpoint in the same change. Preserve history through Git instead of piling superseded notes onto the public README. Large assets require an explicit storage and licensing policy.

## Change acceptance

Check links, schema validity, diagram consistency, naming, rights and verification evidence for every touched area. Review the public README only when its public contract changes; avoid churn. Do not mark a check complete without actual evidence. Native and browser QA are milestone gates, not claims inferred from source code. The owner reviews creative choices and consolidated playable releases. Repository hygiene is a cross-cutting requirement of every campaign, not another campaign.

Asset family documents follow [the pre-model specification gate](spec/assets/family-contract.md). Keep research, normative contracts and generated outputs distinct. A taxonomy leaf is not a completed specification or an authorized production task.
