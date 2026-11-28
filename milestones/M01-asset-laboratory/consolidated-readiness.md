# M01 representative readiness — consolidated review

Historical G1 snapshot (superseded by the completed G1/G2 checkpoints below): 2026-11-28 UTC, incorporating the isolated analytical work through 6fb5377. The preceding verified specification CI [46089574222](https://github.com/sguzman/open-city-project/actions/runs/46089574222) passed, including the fuller-crown comparison. Newer fixtures executed in the agent JavaScript runtime; their Nix CI integration is committed but standalone execution has not been verified. Earlier review in [readiness-review.md](readiness-review.md) remains historical evidence. All five manifests remain spec-draft, all nine required sections remain draft; no G1 promotion.

| Type | Nominal analytical evidence (not production mesh) | Remaining review / limitations |
| --- | --- | --- |
| A09.road.04 sidewalk | 20/36 visual vertices/triangles; 8/12 continuous prism proxy, 9 seam samples, 3 material joints; [shared contract](../../spec/assets/static-lab-contract.md) | Nominal joint and palette review; actual UV, collision, import and traversal follow G1 |
| A09.furniture.02 bench | Both variants 144/216; ten proxy boxes, 45 pair checks each; four feet and three seat anchors unchanged; [shared contract](../../spec/assets/static-lab-contract.md) | Lower-back preference and zero-bevel scope; actual contact/winding, UV and proxy import follow G1 |
| A08.commercial.01 storefront | 32 boxes, 86 face adjacencies, 130 section cells, 280/432 after six material cuts; [surface study](../../spec/assets/families/A08/commercial/surface-study.md) | Opaque closed insert and seven material roles; actual topology/UV, facade appearance and proxy import follow G1 |
| A02.car.01 sedan | 72 tetrahedra, 2556 SAT checks, 594 fragments, 330 attributed singleton faces, closed connected nominal body, 1524 body + 3072 wheel triangles; [clipping study](../../spec/assets/families/A02/car/wheelhouse-clipping.md) | Rectangular static wheelhouse and simplified silhouette review; exact edge provenance, variant robustness, export and static wheel/body validation; dynamic clearance deferred |
| A06.palm.01 fan palm | 24/32 fronds, frame and cap checks, 49408 petiole interval pairs; no detected fuller-crown cross-frond triangle contact vs 205 baseline blade contacts; [crown study](../../spec/assets/families/A06/palm/crown-mount-study.md) | Fuller crown preference, provisional pitch, static contact policy; same-frond self-intersection, solid containment and production checks; wind/skirt deferred |

Source matrices document factual references and limitations, including no reused source imagery. Existing synthetic dimensions do not establish population distributions, site-specific building compliance, roadworthiness or botanical health. The requested gate is only the five bounded original fictional laboratory representatives, not the whole families. No arbitrary sampling from schema domains is authorized.

## Nine-section gate assessment

| Section | Evidence available | Required closure |
| --- | --- | --- |
| Scope | Five selected type IDs, static inspection and exclusions | Confirm bounded review scope and deferred features |
| References | Matrices, recorded source rechecks and paired facts where available | Review sufficiency for named fictional nominal candidates only; broader calibration remains future work |
| Ontology | Part hierarchies, multiplicities and named roles | Verify consistency with the selected nominal variants |
| Schematics | Baseline drawings previously regenerated in CI; added sedan clipped sections and palm comparison | Review the new geometry-derived drawings and reproduce standalone |
| Parameters | Typed schemas, correlated fixtures, preserved bench/palm alternatives | Select nominal comparison variants; no arbitrary independent parameter variation |
| Appearance | E1/V1 candidate, original swatches, material roles and static simplifications | Owner decision on era, style and nominal treatment |
| Runtime | Shared coordinate convention, conservative per-type proxies, LOD0 and seed contract | Review candidate proxies and limits; actual imports/physics and measured budgets follow G1 |
| Generator | Bounded algorithms, counts, analytical fixtures and staged failure behavior | Review exact provenance and contact handling for production design; no silent geometry repair |
| Acceptance | Candidate tolerances, negative fixtures, nominal ceilings and G2/G3 matrix | Verify the committed Nix suite, complete technical section review, record remaining test obligations |

G1 does not require future GLB or target measurements. It requires sufficiently specified and testable designs and closure of actual blocking shape/interface decisions. G2/G3 require actual geometry, collision, import, pixel and performance evidence. A CI success alone does not grant G1.

## Consolidated owner decision batch

See [visual direction options](visual-direction-options.md) and the [shared static manufacturing and inspection contract](../../spec/assets/static-lab-contract.md).

**Provisionally accepted by the owner on 2026-11-28 UTC**, for the initial inspection assets only. The accepted bundle was:

1. **D03 E1 fictional contemporary**: approximately present-day everyday technology, no fixed calendar year.
2. **D04 V1 grounded stylized realism**: recognizable silhouettes, clean geometry, restrained original materials and wear; use the eight candidate swatches as a starting palette, not final calibrated colors.
3. **Bench:** lower-back variant (50 mm gap vs 105 mm baseline); original retained; no bevel or hardware in first static pass.
4. **Palm:** fuller crown (32 fronds, 1.25 m petiole; higher coverage and zero detected cross-frond contacts in the nominal analytical study); preserve baseline. Static only, provisional pitch and seated roots, no wind or dry skirt.
5. **First-pass simplifications:** material-only sidewalk joints; closed exterior storefront with neutral opaque glazing and unbranded sign; stationary closed sedan with rectangular static wheelhouse, no copied vehicle styling; conservative proxies and LOD0 for all five. These are inspection-only choices, not city-wide policy.
6. **Performance review scope:** accept the provisional logical ceilings and measurement protocol for this laboratory pass; record native/browser bytes, initialization, load and frame measurements and environment. No arbitrary FPS or device target; D13 final hardware targets remain open before M01 completion.

No commitment to full interiors, exact map, final city-wide cultural representation, player controls, story, final LOD distances, or final hardware budget. D08/D09/D13 remain open beyond this bounded decision. The owner accepted the choices for now, while explicitly expressing uncertainty about final art style and a preference for more colorful expression. See the [creative register](../../spec/creative-decisions.md#owner-decision--2026-11-28-utc). Neutral swatches are diagnostic defaults, not a final palette; keep materials and color independent of geometry and revisit visual direction with actual evidence.

## Next actions after the decision

- Verify standalone specification CI and record exact run evidence or failure, preserving analytical-vs-CI distinction. Review references, manifests and nine sections per selected type; do not close blockers merely by rewording them.
- Resolve any blocking shape/interface issue identified in review, including sedan provenance and palm containment/contact policy, before spec-ready promotion. Do not fabricate future asset checks.
- Once individual G1 is explicitly satisfied, proceed to G2 isolated static generation, then G3 target imports/visual QA. Preserve previous accepted artifacts and baseline variants.
- Browser redistribution, runtime Lua integration, WebGPU, human placeholder and audio are independent; no public deployment before notices review.

Owner's provisional creative direction is recorded; no M01 acceptance, technical G1 approval, production generation or public demo claimed.

## Technical gate checkpoint

All five named nominal candidates have eight of nine sections reviewed and verified as specifications, with acceptance draft and one open standalone CI blocker each. See [sidewalk and bench](../../spec/assets/A09-static-g1-review.md), [storefront](../../spec/assets/families/A08/commercial/g1-review.md), [sedan](../../spec/assets/families/A02/car/g1-review.md) and [palm](../../spec/assets/families/A06/palm/g1-review.md). Review state on main at 9febf74: 40/45 sections, 0/5 G1 promotions. Actual mesh and runtime checks are G2/G3. This update is prepared on a validation branch to obtain a traceable pull-request CI run; no production approval is implied.

## Verified specification acceptance

[Run 46094628367](https://github.com/sguzman/open-city-project/actions/runs/46094628367) passed the complete x86_64-linux Nix specification check; logs inspected. See [bounded G1 acceptance](../../spec/assets/g1-acceptance.md). All 45 nominal sections are now reviewed with evidence. The five named spec-ready promotions are prepared on this branch, subject to a second CI run validating the changed manifests, catalog, registry and negative readiness fixture. No broader branch types promoted and no production mesh or visual acceptance claimed.

## G1 completed — 2026-11-28 UTC

Promotion revalidation [46094897270](https://github.com/sguzman/open-city-project/actions/runs/46094897270) passed; PR #1 merged at c6880acb. Main readback confirmed all five spec-ready manifests, 45 verified sections, no open blockers, and catalog/registry agreement. M01-06 complete. Earlier draft statements above are historical snapshots. Proceed to bounded G2 manufacturing, starting with sidewalk. No actual asset validation or final M01 acceptance claimed.


## G2 completed — 2026-11-28 UTC

All five bounded static prototypes merged. See [consolidated G2 acceptance](../../spec/assets/g2-acceptance.md) and [v1 interface reconciliation](../../spec/assets/g2-interfaces.md). Final common exact-head CI static 46098822718, bench 46098822754, storefront 46098822743 and spec 46098822729 passed. Permanent archives retain original validated bytes. All stages prototype; AV12 and runtime aspects of collision/attachments/LOD remain pending. Proceed to G3 native/browser import and inspection. Owner's color preference and final art/budget decisions remain open. Earlier statements above are historical, not current instructions.
