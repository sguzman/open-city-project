# G3 attachment and proxy inspection

Scope: existing five immutable G2 manifests, as reconciled in [g2-interfaces](../../spec/assets/g2-interfaces.md). No geometry or creative changes. Diagnostic overlays are not colliders, dynamic physics, or interaction poses.

## Source adapter

Extend exact archive restoration with deterministic local-coordinate interface rows, derived only after source checksum and identity checks. Version header OCP-LAB-INTERFACES-V1. Preserve asset names/type IDs and manifest SHA-256. Distinguish collision outlines, clearance (noncollision) outlines, frame basis, and points. Require finite coordinates, safe identifiers, unique records, expected exact shape/count for each archive, orthonormal right-handed basis and normalized quaternion. Refuse missing or unexpected records, invalid bounds, indices, rings and spin axes.

- Sidewalk: exact eight-vertex prism with triangle edges; two exported frames.
- Bench: ten box proxies, three exported seat frames and four feet points. No invented contact frames.
- Storefront: shell and foundation boxes, five exported frames. Parcel/threshold is one record, not two.
- Sedan: one stationary envelope, four wheel clearance boxes explicitly not collision, four exported frames with spin direction.
- Palm: stem ring polygon/longitudinal edges from exact 24-segment descriptor; no canopy collision; 32 root/tip basis pairs and 32 surface anchors. Draw ring structure rather than falsely imply per-fragment collision. Basis vectors retained, no synthetic orientation for points.
- Five pivots separately labeled. Counts: 15 collision shapes, 4 clearance shapes, 78 frames, 41 points (5 pivots + 4 feet + 32 palm surface anchors).

Source rows remain local (+Y up; +Z route/front). Runtime adapter must apply one half-turn about Y and translation matching lab::placement, rotate axes without translation, and assert landmarks and orthonormality in world coordinates. Overlay lines/markers should use distinct diagnostic colors, off by default, user toggle, current selection only, and scale-aware axis length. Maintain prior unobstructed capture suite and add actual overlay evidence; camera fit must encompass clearance extents if visible. Use ASCII HUD punctuation. No new dependency until justified.

## Acceptance

Deterministic repeated restoration, negative tests for missing/duplicate/invalid records, native/WASM import and world transform checks, actual overlay and ordinary screenshots, no unsupported physics claims. Continue static placement/traversal separately. Keep owner QA batched.

## Adapter implementation checkpoint

Added tools/lab-interfaces.mjs (ffeea1f) and integrated it in exact archive restoration (7ee1d60). Expects 390 line segments: sidewalk 18 unique triangulation edges, bench 120 box edges, storefront 24, sedan 12 envelope + 48 clearance edges, palm 168 ring/longitudinal edges. Shape, frame and point counts per asset are asserted. Stages interfaces.ocpiface and interfaces.json from exact manifest bytes, with source digest and 38 cloned negative mutations covering topology, bounds, quaternion/basis, identity, clearance and spin direction. No geometry changed. Runtime adapter and graphical overlays pending. CI and actual source adapter execution pending at this checkpoint; do not claim pass from code inspection.

## Shared runtime adapter checkpoint

Source-only exact head 798b49079a5dd69f1ac65110d4c7b76fc1f81c7c specification run 46159090376/job141022148283 passed actual restoration twice, all 38 interface negative mutations each, OCP_LAB_ARCHIVE_STAGE_VERIFIED; browser package job141022148427 passed source staging. Native and browser graphical regression on that head were still executing at observation. New Rust interfaces.rs 008f9c3 pins the five archive manifest hashes, parses typed finite vectors, validates record totals/IDs/basis/spin and compares every point, edge endpoint and basis axis against actual GLB root GlobalTransform and independent half-turn formula. Main integration a156a82 requires verification before native controlled exit; inspection waits for readiness on both targets and uses ASCII HUD punctuation. Two new parser/rotation unit tests; no actual run of new code yet. Overlay rendering still pending; do not claim graphical or physics acceptance. Next confirm exact-head CI and add selected asset toggle, scale-aware line/frame geometry, overlay bounds and actual capture evidence.

## Overlay implementation checkpoint

Shared runtime adapter exact head a2321a8 native run46159443118/job141023230833 passed seven locked tests, actual OCP_INTERFACES_VERIFIED with all counts, 30 PNG checks and controlled exit; specification46159443109/job141023230809 passed archive staging. Browser package46159443122/job141023230791 passed, execute141023576070 pending at observation. Earlier source head798b490 native46159090370 passed; browser46159090371 execute141022460995 passed DPR1 and three DPR2 captures but timed out awaiting sedan Orbit selection; cause unknown. Do not weaken actual input assertion.

Overlay code ac2c978 builds 751 unlit shared-unit-cuboid segments (390 exact collision/clearance edges +234 basis axis segments +4 spin indicators +123 point-cross segments). Modes via I key: off (default), depth-tested overlay, isolated interface geometry with asset mesh hidden. Cyan collision, orange noncollision clearance, RGB axes, yellow points, pink spin; scale-dependent line width and axis length. Stand/reference cube retained. Visibility limited to selected asset, count asserted when mode changes. Camera envelope includes all overlay segment bounds (incl clearance and markers); ordinary capture flow unchanged. Inspection integration7b5c754 and system schedule5ec89d0. No production material change, no actual collider, no overlay capture or performance claim. Native and browser compile/runtime evidence on this new head pending. Next add explicit overlay mode and selection acknowledgement in browser input harness, bounded retries for dropped input transitions if needed, native capture overlay evidence, verify both targets and visual screenshots before merge. Avoid claiming isolated visibility of every overlapping anchor or actual physics behavior.\n