# C02 policy comparison — equivalence control

The first FSM baseline passed actual browser and native parity (see [evidence](../../experiments/living-state/README.md)). Compare an independently scored policy on the same observation, host validation, state, seed and route. This is an equivalence control, not an attempt to claim utility AI outperforms an FSM. A score table with five candidate transitions plus default hold gives deterministic maximum selection, authored priority and stable table-order ties. All actions remain host gated. Equal semantics expected on the simple corridor, so any full-state divergence is a test failure. This fixture has no competing destinations or genuinely graded choices; a richer future comparison requires validated alternatives and equal capabilities.

Background consulted 2026-12-07 UTC:
- [Graham, An Introduction to Utility Theory, Game AI Pro](https://www.oreilly.com/library/view/game-ai-pro/9781466565975/chapter-37.html) — decision modeling background, not evidence of project performance.
- [Dill and Mark, Improving AI Decision Modeling Through Utility Theory, GDC Vault](https://www.gdcvault.com/play/1012841/Improving-AI-Decision-Modeling-Through) — motivation for evaluating graded alternatives.
- [Dill, Dual-Utility Reasoning, Game AI Pro 2](https://www.oreilly.com/library/view/game-ai-pro/9781482254792/K23980_C003.xhtml) — heuristic scoring context. No adoption of dual-utility reasoning in this fixture.

Protocol: paired seeds 1/2/3, 2400 ticks per case to permit two 40 m legs. Nominal, temporary blocked 101–160, permanently blocked starting 101, malformed policy at tick 40, long blockage 101–240 then recovery from replan. Compare full per-tick Ped state including path, policy memory, deadlines and counters, not merely final position; same host and deterministic safety gates. Record completed endpoints, reversals, blocked hold ticks, replan duration, first resumed tick, rollbacks and committed decisions. Utility candidate scores counts five per attempted decision, including rolled-back decision; no apples-to-apples runtime work claim from this count. No timing measurement, no physically sensed obstacles or alternative routing, no production selector decision. Verify native/browser parity of paired summary records, then compare richer behavioral alternatives once mobility provides actual choices. No new libraries.

## Verified equivalence control and tree increment

[CI 47737444112](https://github.com/sguzman/open-city-project/actions/runs/47737444112) at 418b2a7702995719df10b20e0fbad78dc084d807: 36 tests passed; all 15 paired cases and 36000 per-architecture ticks passed full-state equality, with zero blocked movement asserted. Native/browser exact trace lengths 623045 / 624157 / 621917 (1869119 total). Per-case summary artifact contents were not independently read; do not invent measured arrival or recovery counts. Next increment adds a static reactive selector/sequence tree with predicate and intent leaves, no running leaf state (long-running actions remain in host), fixed traversal budget, full-state comparison against both prior selectors and CI-visible summary rows. Count tree node visits separately from utility score evaluations; unlike units, not comparable CPU time. The tree intentionally shares decision semantics, not new intelligence. Background: [Colledanchise and Ögren, Behavior Trees in Robotics and AI](https://arxiv.org/abs/1709.00084), and [Iovino et al., A Survey of Behavior Trees in Robotics and AI](https://arxiv.org/abs/2005.05842), abstracts consulted 2026-12-07 UTC. CI pending. Subsequent work should establish meaningful route choice and explicit unreachable diagnostics rather than extending equivalent architecture variants indefinitely.

## Three-selector result

CI [47737841274](https://github.com/sguzman/open-city-project/actions/runs/47737841274) at dc0f60edde3abc2745cded4510a97d4b76744d64 passed 36 native tests and all 15 three-selector cases (36000 ticks per selector). Exact browser/native lengths 623254 / 624366 / 622126 = 1869746 bytes. All seed rows had the same case metrics:

| Case | Arrivals | Reversals | Blocked hold ticks | Replan ticks | First resume tick | Rollbacks | Tree visits |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nominal | 3 | 3 | 0 | 0 | — | 0 | 10731 |
| Temporary | 3 | 3 | 60 | 0 | 164 | 0 | 10668 |
| Permanent | 0 | 0 | 2300 | 2217 | — | 0 | 7386 |
| Invalid | 3 | 3 | 0 | 0 | — | 1 | 10731 |
| Prolonged | 3 | 3 | 140 | 60 | 244 | 0 | 10556 |

Utility 3000 candidate scores per case; tree max 18 visits per decision; 600 attempted decisions, 599 committed in invalid case. Zero blocked movements and full-state divergences asserted. No performance ranking: work units differ, CPU time unmeasured. End equivalence comparison here; keep simple FSM reference for richer navigation, defer production selector decision. Next N04 candidate adds route choice and explicit disconnected cases before dynamic movement. No new AI family until meaningful capability test.
