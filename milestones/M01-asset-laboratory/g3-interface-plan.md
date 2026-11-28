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
