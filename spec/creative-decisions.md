# Creative decision register

Approved: Original fictional LA-inspired city, not a literal municipal reconstruction; LA is the inspiration ceiling, not mandatory coverage; R01 Venice-inspired coastal district is first; faithful neighborhood identity is desired; fixed fictional geography can coexist with seeded population and details; free access, voluntary support, public source, PCL, campaign-based development, specification first; placeholder humans allowed; current focus engine, presentation and gameplay, not narrative. Technical stack approved; exact versions and Lua implementation pending.

| ID | Choice | Status | Question | Decision gate |
|---|---|---|---|---|
| D01 | Playable footprint | partially decided | R01 300 × 340 m test footprint and six-parcel program approved; later regions and final city boundaries remain open. | Subsequent expansion review |
| D02 | Map fidelity | decided | Original fictional LA-inspired city; neighborhood identity over coordinate fidelity. | Apply throughout |
| D03 | Era | decided | Fictional alternate 2026 with contemporary technology and 1990s-inspired gangster/social dynamics. | Apply throughout |
| D04 | Art direction | partially decided | Expressive realism retained as reversible baseline; bounded R01 prototype accepted. Final palette, grading and production art/renderer approval deferred. | Before production visual approval |
| D05 | Camera and controls | partially decided | Third-person follow camera; keyboard/mouse and controller-compatible commands, walking, looking and basic vehicle entry/exit/driving prototype. Final camera tuning and production controls deferred. | Before production control acceptance |
| D06 | Player activities | open | Driving, walking, exploration, social interaction, jobs, combat or other sandbox verbs; none assumed. | Before M05 |
| D07 | Simulation realism | partially decided | Plausible bounded kinematic game simulation, collision constraints, yielding, destination routines and local reactions; fixed-step authority and configurable test clock. Full physics, destruction and long-term consequences remain separate. | Before M05 and production simulation scaling |
| D08 | Building access | open | Exterior only, selected interiors, or systematic accessible interiors; fidelity tiers. | Before M02 expansion |
| D09 | Cultural representation | partially decided | Fictional brands and places, reference-grounded LA identity, no literal real-world gang/brand copying or demographic stereotyping. Specific language, signage, music and cultural depiction deferred. | Before relevant production content |
| D10 | World variation | partially decided | Fixed authored geography, seeded population/routines/traffic; canonical development seed 1, alternate test seeds, versioned snapshot and reset/replay first. Production saves/customization deferred. | Before production persistence/customization |
| D11 | Tone and content | open | Everyday life, drama, satire, crime, peaceful exploration, or mixed; violence and content boundaries. | Before M05 |
| D12 | Narrative and title | deferred | Characters, missions, story and final title; explicitly not current scope. | After gameplay laboratory |
| D13 | Performance targets | partially decided | Provisional 1080p aspirations 60 Hz native/30 Hz browser; matched pilot investigation thresholds 20 ms median/22 ms p95, 60 MiB uncompressed local package. Production 1080p/WAN/memory/scaling tiers unverified and deferred. | Before production scaling |
| D14 | Support model | open | Voluntary support mechanism and placement; no paid access requirement. | Before support launch |
| D15 | Asset manufacturing and sourcing | decided | Original procedural/manual, permissively licensed adaptation and hybrid methods allowed; retain structural research, original variants and provenance. | Apply throughout; per-asset rights and family acceptance gates |

Open choices must not be silently converted to commitments. Compare options with evidence and ask for owner approval at the gate. The owner may answer incrementally; no need to block unrelated campaigns.

## Approved map direction — 2026-11-27

No literal reconstruction. Invent the map and its extensions; use Venice as inspiration for the first region. No automatic commitment to later regions. The R01 layout and scale are draft engineering/design proposals, not approved production geometry. See [R01](world/regions/R01/README.md).

## M01 review preparation

[Visual direction options](../milestones/M01-asset-laboratory/visual-direction-options.md) compare D03 era and D04 rendering/shape-language candidates and their effects on the five selected assets. Historical comparison of the options; current decision recorded below.

The [consolidated owner decision batch](../milestones/M01-asset-laboratory/consolidated-readiness.md#consolidated-owner-decision-batch) is prepared for the five static inspection representatives. The six-item batch was provisionally accepted by the owner on 2026-11-27 local time (2026-11-28 UTC).

## Owner decision — 2026-11-28 UTC

Owner accepted the six-item M01 bundle **for now**, while expressing uncertainty about the eventual art style and a preference for a more colorful or color-expressive aesthetic. E1 and V1 are working laboratory directions, not final city-wide commitments. Select the lower-back bench and fuller crown for the first inspection candidates, preserving the prior baselines. Approve the stated static simplifications, inspection ceilings and measurement protocol for this limited scope; no final hardware target or broader gameplay restrictions.

The eight neutral swatches are diagnostic starting values, not a maximum saturation, mandatory uniform palette or permanent aesthetic. Keep color/material parameters independent of geometry; support richer accent and surface colors without remeshing, and preserve the option of more expressive color grading and lighting. These are reversible implementation implications, not approved new palettes or renderer features. Revisit D04 with actual visual evidence before final M01 visual QA. Do not interpret acceptance as G1 technical approval or as closure of D08/D09/D13.

## End-of-night owner feedback — 2026-11-27 local time (2026-11-28 UTC)

The owner reviewed the inspection models and found some, particularly the sedan, visually poor, but accepts them as temporary technical prototypes. Do not treat the sedan or the other diagnostic models as approved production art. The owner expressed interest in modeling real-world cars in the future; vehicle reference fidelity, specific makes/models, licensing/branding and production scope remain undecided. No new vehicle manufacturing is authorized by this feedback alone.

The owner explicitly clarified that no final time period has been chosen. E1 fictional contemporary is only the temporary M01 laboratory assumption, not an approved city-wide era. Revisit D03 with the owner at the next creative review before era-dependent production. Preserve D04's open final art direction and preference for richer color expression. Session paused for the night; no decision required now.

### Candidate research campaign — procedural damage and destruction

Owner asked whether procedural asset construction can encode realistic fracture tendencies and suggested this could warrant a campaign. Record as a proposal for tomorrow's review, not an approved campaign or work queue. Investigate material-aware component/bond graphs, seeded candidate fractures with material-dependent behavior (brittle cracking, ductile deformation, grain-aware splitting, detachable components), progressive damage, fracture surface generation, bounded debris/physics and persistent damage states. Compare offline precomputation and runtime stress-based approaches; preserve intact asset generation and distinguish plausible game behavior from engineering-grade simulation. Candidate intersects C03/C04/C08/C09/C11/C12 and D07; decide scope, campaign allocation, fidelity and budgets before implementation. References for research: O'Brien and Hodgins, Graphical Modeling and Animation of Brittle Fracture (1999), https://jamesobrien.com/papers/Obrien-GMA-1999-08/index.html ; NVIDIA Blast support graph and stress solver, https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/api/introduction.html and https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/api/extensions/ext_stress.html . No dependency or implementation selected. No existing milestone or approved asset scope changes; session remains paused.

## Morning creative review — 2026-11-28

- D03: owner is considering 2026 or the 1990s and is undecided. Gangster themes and perceived sandbox freedom motivate the comparison, not an approved gameplay scope. The agent proposed 1998 and an early/mid-2000s alternative for comparison; neither is approved. Preserve the era-neutral technical lab and do not start era-dependent production until approval.
- D04: owner wants more color without sacrificing realism. Proposed method: preserve physically plausible shape, material reflectance, light response and scale; diversify reference-grounded painted surfaces, signs, fabrics, vegetation, vehicles and warm/cool lighting. Test color palettes/lighting on identical geometry before committing; avoid blanket saturation and arbitrary material changes. No final palette or grading selected.
- Vehicle modeling: owner approves researching multiple makes/models and synthesizing generic original fictional vehicles rather than reproducing individual branded cars. Use period/class-specific references, dimensional distributions, silhouette, wheelbase, proportions, bodywork and assembly schematics before production generator work. Keep reference provenance and rights; no specific model list, era or final vehicle styling approved. Existing sedan is a technical prototype only.
- C15: owner approves a gradual structural damage/destruction campaign, with methodology developed and evaluated incrementally. See [C15 charter](../campaigns/C15-destruction/README.md). No implementation, solver or target destruction fidelity selected; no new milestone dependency. D07 remains open for actual gameplay and simulation scope. This supersedes the prior unapproved campaign note.

## Owner creative direction approval — 2026-11-28 morning

- D03 decided: the fictional city takes place in 2026, with contemporary technology, but with gangster politics and social dynamics inspired by the 1990s as an intentional fictional divergence. Do not impose 1990s technology, anachronistic restrictions, real historical gang identities or a literal historical LA timeline. Period-dependent references should be compatible with the setting's 2026 technology and plausible vehicle/architecture age distributions. Specific factions, criminal gameplay, characters, story and depiction boundaries remain undecided under D06/D09/D11/D12. Earlier era suggestions are superseded.
- D04: owner approves expressive realism, greater color expression without sacrificing underlying physical realism. Preserve credible shape, dimensions, material response, lighting and construction; use reference-grounded local colors, lighting and reversible material parameters. Previous swatches are examples only. Exact production palette, renderer settings and visual QA remain open.
- Confirm reference-based original generic procedural vehicles and incremental C15 destruction campaign as previously approved. Do not infer approval of specific manufacturers, exact models, solver, destruction scope, performance targets or new milestones. Continue existing G3 laboratory integration; era-dependent production still requires normal family readiness gates.

## Long-term gameplay success benchmark — 2026-11-28

Owner stated that an original game comparable to or better than GTA: San Andreas would itself be a successful outcome and requested a distant milestone, not immediate implementation. Record [M06 — Open-world sandbox benchmark](../milestones/M06-open-world-sandbox/README.md) after the existing M00–M05 sequence. San Andreas is a gameplay/experience comparator, not a source of assets or a literal map/story recreation. The alternate 2026 original city and previously approved creative direction remain intact. Specific gameplay verbs, factions, narrative, world footprint and feature parity requirements remain open; approve a bounded feature matrix and acceptance scenarios at M06 entry. No production or current M01 scope expansion authorized by this milestone.

## Bounded R01 assembly approval — 2026-11-29

Owner approved the [34 × 48 m RD01/P01 test layout](world/regions/R01/street-block-v0.md). Reuse the 30 archived prototype instances at original scale. Approval is limited to this static integration fixture; full R01 footprint, production layout, D05/D08/D13, new production assets and final palette remain open. Proceed to native/browser scene assembly, not city-wide manufacturing.

## R01 district approval — 2026-11-29

Owner explicitly approved [district footprint V1](world/regions/R01/layout-review-v1.md) and delegated the proposed reversible layout choices: 300 × 340 m, six parcels, corridor reservations, three expansion connections, deferred canal, staged coastal-first integration. Preserve V0. This delegation covers the approved district's technical layout choices, not final art, new production families without readiness gates, player controls, interior access, narrative, other districts, D13 or release. Proceed with A, then B and C subject to existing family and rights gates; batch visual QA at integrated scene milestones.


## Owner direction — 2026-12-04

Owner explicitly remains undecided about faithful rendering versus stylization. Preserve geometry, materials, lighting and procedural research as reusable across styles; previous expressive-realism direction is a reversible laboratory baseline, not final art approval. Owner requests substantial game AI/behavioral research integrated into existing milestones at an appropriate time. C02 Intelligence already exists and M03 Living city depends on it; plan behavior contracts, navigation/routines, decision-making, traffic/social interactions, population persistence and comparative architectures at its normal entry gate. This is direction, not immediate implementation or authorization for new scope before current M01 QA. Keep M03/M05 dependencies and owner approval gates. High for bootstrap/architecture or persistent difficult issues; Medium for routine iteration. Owner requests consolidated QA at first unfinished milestone before further work.


## M01 closure / gate deferrals — 2026-12-04 UTC

Owner continuation after requested deferral approval is interpreted as accepting bounded M01 closure; see [closure](../milestones/M01-asset-laboratory/closure.md). D04 production style and D13 final hardware/transfer budgets remain open; defer their production gates to M02 as stated above. No new approved performance numbers or visual style. Reversible recommendations in [M02 charter](../milestones/M02-coastal-district/README.md).


## Owner asset-production direction — 2026-12-05 UTC

Owner explicitly supersedes the procedural-only construction restriction. Continue the asset mini-science: categories, ontology, structural and parametric research, interfaces, variant methods and tests. Agents may search for freely available permissively licensed models, adapt their geometry and components, combine compatible inputs and make project-specific variants, alongside original procedural or manually modeled assets. Starting from scratch is not mandatory. Choose the route that improves quality and throughput; record provenance and inspirations. Apply [source and asset policy](provenance.md) and normal family gates; no blanket approval of any particular external asset, new gameplay, brands, humans, geography, art style or performance target. Existing nominal residential work and archived diagnostic assets remain valid; do not discard completed work merely because an alternate route is now allowed.

## Owner-assisted local generation — 2026-12-05

Owner offers existing local ComfyUI, model downloads, execution of agent-maintained workflows/templates/prompts and return of outputs. Adopt this as a bounded manufacturing route under existing provenance and family gates; see [handoff](audio/local-comfyui-handoff.md). No blanket license approval, new asset scope, remote server access or final visual/audio approval. Owner listening feedback: surf resembles waves, wind sounds almost the same. Keep surf provisional and replace wind candidate before selection.

## M02 owner acceptance — 2026-12-07 UTC

Owner explicitly approved all five recommendations in the [consolidated review](../milestones/M02-coastal-district/consolidated-review.md): bounded static R01 prototype accepted; D04 expressive realism retained with final production art deferred; D09 fictional identity and representation guardrails accepted with detailed choices deferred; D13 provisional targets and pilot guardrails approved, production evidence deferred; unresolved audio quality and independent production clips indefinitely parked until explicitly reopened. See [M02 closure](../milestones/M02-coastal-district/closure.md). No approval of final art, public redistribution, expanded geography, gameplay choices or unmeasured performance. D05/D07/D10 remain open before relevant M03 implementation.

## M03 entry approval — 2026-12-07 UTC

Owner explicitly selected third-person follow camera (D05), plausible game simulation (D07), and fixed geography with seeded population and routines (D10), with no additional instructions. Adopt the recommended bounded entry options in [M03 decisions](../milestones/M03-living-city/entry-decisions.md); implementation may proceed within the existing M03 registry scope. Canonical development seed 1 and alternate test seeds are provisional development parameters, not a final production world seed. Preserve the diagnostic camera and placeholder humans. D06/D08/D11/D12 and production physics, saves, camera tuning and content remain separate gates; C15 remains separately scoped; audio stays parked.
