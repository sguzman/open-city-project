# Continuation checkpoint — 2026-11-27

Active milestone: M00 foundation. Owner approved original fictional LA-inspired geography and R01 Venice-inspired coastal region. Exact layout, dimensions and later districts remain open. Current focus: engine, presentation and gameplay; story deferred.

Verified: initial bootstrap and PCL Draft 2 committed; Pages workflow run [46080231249](https://github.com/sguzman/open-city-project/actions/runs/46080231249) succeeded (public HTTP response not independently tested). R01 planning draft, map campaign and documentation conventions added; see spec/README.md. A one-off structural check of the R01 draft verified unique IDs, valid road/place/port references and connected road graph. Reusable validation, schemas, visual review and full geometry checks remain pending. No playable build, engine code, Nix lock or asset production verified.

Next: validate formal schemas and registry, establish region graph/geometry validator and refine R01 schematics, then pin native/WASM toolchain and feasibility plan. M00 remains active; R01 planning may progress alongside it. No production layout without owner review at M02 gate. Keep campaign and milestone status authoritative in project/registry.json. Follow CONTRIBUTING.md hygiene policy.

## Asset program update

Owner requires rich asset mini-campaigns and specification-first production. Added 13 candidate families, 47 branches and 238 types with stable IDs, shared campaign links, pre-model readiness gate and a draft passenger car structural example. One-off catalog uniqueness and campaign reference checks passed. No family is spec-ready; research, dimensioned diagrams, reusable validation and generator prototypes remain pending. M00 next remains schema/validation and technical feasibility; M01 requires selected family contracts before production generators. Do not treat catalog breadth as scope. Use Continue Axx.branch for directed research.

## Specification validation implementation

Added four JSON Schema contracts, a jq cross-document validator and negative fixtures, a pinned Nix shell/check (stable nixos-26.05 lock copied from Aevral), and public GitHub Actions validation. CI has not yet executed at commit creation; do not mark C00-02, C12-02 or M00-02 complete until verified. Scope is the current baseline, not family readiness or full spatial validation. Next: inspect CI, repair actual failures, then extend family specification contract/schema and establish technical feasibility plan. README unchanged.
