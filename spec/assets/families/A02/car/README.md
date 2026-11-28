# A02.car — Passenger car structural study

Status: spec-draft illustration, not researched or ready for generation. Sedan, hatchback, coupe, wagon, convertible and sports-car silhouettes are candidate branches. Pickup and commercial truck are separate A02.utility/A02.truck branches sharing compatible modules only where specified.

```mermaid
flowchart TD
 V[Passenger car] --> P[Platform and dimensions]
 V --> B[Body shell]
 V --> R[Rolling assembly]
 V --> I[Interior]
 V --> T[Trim and exterior details]
 P --> M[Named mount points]
 B --> H[Hood / cabin / rear volume]
 B --> G[Glazing and doors]
 R --> W[Wheel / tire assemblies]
 I --> S[Seats / dash]
 T --> L[Lights / mirrors / material slots]
 M --> B
 M --> R
```

## Structural comparison

| Subtype | Distinguishing envelope | Research question |
| --- | --- | --- |
| Sedan | Separate hood, cabin and trunk volumes | Proportion and trunk/roof transition |
| Hatchback | Rear cargo integrated with cabin; rear hatch | Roof termination and tailgate opening |
| Coupe | Often two side doors and a distinct roof silhouette | Door count and body proportions vary |
| Wagon | Extended roof and rear cargo envelope | Rear pillar and roof geometry |
| Convertible | Open or retractable roof configuration | Roof states and interior exposure |
| Pickup (related family) | Cab plus distinct cargo bed | Cab/bed interfaces and wheelbase |
| Box truck (related family) | Cab plus cargo box | Modular body interface and clearance |

## Candidate parameters (not finalized)

wheelbase, track, length, width, height, wheel radius, front/rear overhang, ride height, hood/cabin/rear volume proportions, roof curve, door topology, glazing outline, wheel arch clearance, paint and trim slots. Use metres and explicit coordinate conventions. Candidate invariants: axle spacing positive; length equals wheelbase plus overhangs under consistent measurement convention; wheels fit visual envelopes; body and interior modules declare compatible attachment IDs; derived surfaces must not self-intersect. Numeric ranges, hard points, orthographic references and materials are intentionally unresolved until evidence is gathered. Geometry generation must not begin from this draft.

Next: gather rights-reviewed generic reference examples, prepare dimensioned side/front/top and attachment diagrams, define a typed parametric contract, compare body construction methods, document failure cases and approve a bounded M01 representative. No real vehicle brand or exact production model is mandated.

## Dimensional study 02

See [dimensional study](dimensions.md) and [measurements](measurements.json) for paired source measurements, synthetic envelope, component interfaces and original side/plan schematic. This remains spec-draft.

## Construction contract

See [construction and interface design](generator-contract.md) for the derived static wheel envelopes, component roles, section-loft design, material boundaries and runtime acceptance fixtures. Dynamic clearance and detailed section parameters remain unresolved.

[Dimensioned analytical side, plan and roof-center cross-section](schematics/dimensioned.svg) derives from the two validated study reports. Uncut body envelope only; no wheelhouse clipping or generated mesh. Exact regeneration checked in specification CI.
