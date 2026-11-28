# M01 static artifact interface reconciliation

2026-11-28 UTC. These versioned adapters describe the **existing v1 archive identities**, not renames of the validated GLBs. Do not rewrite archived bytes or reinterpret semantic left/right from a camera view. Source: the archived manifests, family generator contracts, and decoded validators. Directional assets use +Z forward, -X right; Bevy's runtime conversion is the single +Y half-turn. Use object placement separately.

## Bench: A09.furniture.02 / lower-back

| Specification role | Archived v1 node/record |
| --- | --- |
| seat/slat/{i} (0–5) | seat/slat/{i} |
| back/slat/{i} (0–3) | back/slat/{i} |
| frame/right/seat-rail | frame/negative/rail |
| frame/left/seat-rail | frame/positive/rail |
| back/upright/right | frame/negative/upright |
| back/upright/left | frame/positive/upright |
| frame/right/foot/{front,rear} | frame/negative/leg/{front,rear} (solid leg, not a separate foot mesh) |
| frame/left/foot/{front,rear} | frame/positive/leg/{front,rear} |
| frame/{left,right} | logical grouping only; no grouping node |
| timber-seat, timber-back | shared timber material, distinguished by component ID |
| coated-metal | coated-metal |
| optional fastener | omitted in nominal no-hardware candidate |

Seat anchors seat/anchor/0–2 at x=-0.48,0,+0.48, y=.45,z=0 are exported. Four feet are separate manifest records. Twelve slat/rail contact locations are derived from the validated box boundaries (x=±.63, y=.415, z=each slat centre); they are **not** explicit exported attachment frames. Back contact likewise derived from boxes. Do not claim exact named contact-frame export. The three seat anchors are not character poses. Any later interaction API that consumes contact frames must explicitly derive them or version the artifact. See [bench G2 evidence](families/A09/furniture/g2-review.md).

## Storefront: A08.commercial.01 / nominal closed

| Specification role | Archived v1 node/record |
| --- | --- |
| shell/floor (foundation) | floor |
| shell/roof | roof |
| shell/rear | rear |
| shell/side/negative-x, positive-x | side-negative, side-positive |
| shell/parapet/front, rear, negative-x, positive-x | parapet-front, parapet-rear, parapet-negative, parapet-positive |
| facade/bay/0/pier | pier-left (negative X) |
| facade/bay/1/{bulkhead,header,jamb-a,jamb-b,sill,head,glass} | display-left/{same role} (negative X) |
| facade/bay/2/{wall-a,wall-b,header,jamb-a,jamb-b,head,leaf} | entry/{same role} |
| facade/bay/3/{bulkhead,header,jamb-a,jamb-b,sill,head,glass} | display-right/{same role} (positive X) |
| facade/bay/4/pier | pier-right (positive X) |
| facade/sign/backing | sign_backing material on facade/header/pier and roof frontage faces; not a solid/node |
| interface/threshold | threshold attachment |
| interface/parcel | coincides with declared frontage-ground pivot and threshold; no distinct record |
| roof/sign reference | roof/sign attachment respectively |
| adjacent frontage edges | edge/negative-x, edge/positive-x |

Indices are explicitly zero-based, ascending asset X for this adapter. The archive's left/right tokens refer to x-order in the original study, not semantic object left/right. Bay 0/1 are object right; 3/4 object left. Jamb-a is the lower X side; jamb-b higher X. The sign is a single material zone, not a duplicative component. Exact v1 labels are preserved, and the normative semantic adapter is explicit; no exact namespace equivalence claimed. See [storefront G2 evidence](families/A08/commercial/g2-review.md).

## Other fixed interfaces

- Sidewalk: near/far route-surface datum frames at z=0/6, continuous sloped-prism collision descriptor; no grade or physics behavior proved by import-free checks.
- Sedan: body/shell and rolling/{front,rear}/{left,right}/{tire,rim}; four axle/side frame records with +X spin axis. Separate glazing, closures, platform, lamps, interior and moving assemblies intentionally not modeled. Conservative envelope includes wheelhouse void.
- Palm: stem/trunk and crown/frond/{i}/{petiole,blade}; distal blade sectors are logical topology, not separate nodes. Root and tip records carry orthonormal basis vectors, not XYZW quaternions. G3 adapter must validate a right-handed basis then derive the quaternion or transform directly, applying the placement conversion once. Stem collision is a four-ring 24-sided proxy descriptor (not runtime collider); intentional root seating, open blades and tolerance-limited incident tube contact documented.

For all five, collision data describes static inspection proxies only. Runtime construction, collision traversal and visual presentation remain G3. Do not invent absent frames or approve new variant features. Any adapter derived frame must be named, traceable to these exact inputs, and tested at runtime.
