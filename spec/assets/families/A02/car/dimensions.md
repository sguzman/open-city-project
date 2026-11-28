# Sedan architecture — dimensional study 02

Status: draft; provisional fictional test envelope, not a production model. [Measurements](measurements.json) and [reference matrix](../../../../../campaigns/C04-assets/research/A02/car/references.md). Use paired source observations to constrain a generic modern sedan study, without reproducing any named model. Era and artistic style remain open.

## Reference envelope

| Dimension | Observed sample span (m) |
| --- | --- |
| length | 4.694–4.971 |
| width | 1.801–1.862 |
| height | 1.415–1.450 |
| wheelbase | 2.736–2.840 |

The following synthetic study envelope is deliberately distinct from all measured examples: length 4.80 m, width 1.82 m (body, excluding mirrors), height 1.43 m, wheelbase 2.78 m, front and rear track 1.57 and 1.59 m, nominal wheel radius 0.32 m, front overhang 0.94 m, rear overhang 1.08 m. The overhang split and radius are engineering proposals, not measured source facts. Length = wheelbase + both overhangs. Coordinate convention: GLB local +Z front, -X right, +Y up. Pivot at ground plane midpoint between axles; front axle z=+1.39, rear=-1.39. Nose z=+2.33, tail=-2.47. Wheel centers at x=±track/2, y=nominal radius. Wheel width and actual clearance are unresolved. [Concept schematic](schematics/envelope.svg).

## Ontology and interfaces

A sedan variant has an envelope, platform, four wheel assemblies, shell, front/rear body closures, cabin, glazing, interior, and trim. Shell includes sill, pillars, roof, fenders, door panels and bumpers. Define interfaces for axle centers, wheel rotation, door hinges, glazing apertures, seating references, lamp sockets, mirror mounts, collision and material slots. Four-door configuration is a candidate, not a definition of all sedans. Door topology and interior access depend on scope. Record each interface with transform, compatible component IDs and clearances; no hidden hard-coded placement.

## Construction alternatives

Compare cross-section lofting with subdivision-like control surfaces and modular panel assembly. Prefer a single continuous base shell with documented panel seams and reusable separate wheel, glazing and trim assemblies; exact method requires feasibility comparison. Use common longitudinal stations for side/top profiles; ensure closed shell where appropriate, correct normals and no wheelhouse intersections. Separate abstract driving/collision dimensions from visual detail. Generate variants from correlated envelope parameters; do not independently randomize wheelbase/length/track/overhang. Material slots: paint, glass, rubber, metal, light lens, trim and interior. No actual brand or production body styling. Detailed body section positions, material treatment, openings, LOD, tolerances, mesh budgets and full dimensioned orthographic studies remain outstanding.

## Parameter refinement (draft 03)

[Study parameters](parameters.json) and [schema](../../../../schemas/sedan-study.schema.json) define a deliberately provisional sedan investigation domain. Tire width 0.215 m and ground clearance 0.14 m are synthetic engineering choices for this static envelope only. Track is center-to-center; track plus nominal tire width must fit inside body width. This is a simplified static envelope, not proof of actual fender clearance, steering clearance, suspension travel or legal roadworthiness. The validator `tools/validate-sedan-study.jq` checks length partition, wheelbase ratio, nominal transverse and longitudinal wheel envelopes, and vertical clearance. Four named wheel centers and two axle references are derived; +Z forward, -X right, spin axis +X (orientation convention only). CI includes three deliberate invalid cases. No vehicle dynamics, mesh generation, geometry approval or brand imitation. Final body cross-sections, tire steering/suspension envelopes, rig, styling and actual tolerances remain open.

See [construction contract](generator-contract.md) for derived tire face margins and explicit distinction between static envelope and moving clearance.
