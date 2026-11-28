# A06.palm.01 — Fan palm construction contract (draft)

Scope: original tall, straight-stem fan palm study with trimmed trunk and live crown. Retained dry skirt is a separate validated parameter state, not an approved production variant. Not a botanical simulation or planting recommendation. No production geometry before G1.

## Trunk topology and datum

Ground pivot (0,0,0), +Y up. Stem height H measures to crown anchor, not canopy maximum. Derive four ring stations from study parameters and the analytical validator: nominal (y,radius) = (0,0.32), (1.2,0.192), (19.4,0.16), (20,0.16), metres. Piecewise linear radius interpolation is the initial construction candidate; smoothing must preserve station bounds and not overshoot. Use positive radii and ordered heights. Rings share angular sample count and phase; canonical angles start at +X and advance toward +Z, with face winding verified against outward radial normals. Close ends for a closed trunk solid. For n angular samples and k rings, logical ring vertex count is nk; side triangle count is 2n(k-1), with 2n additional cap triangles if using two center vertices. Hard UV seams and cap normals may duplicate render vertices. Tessellation count and scar-detail strategy are not final budgets.

## Crown attachment frames

For i=0..N-1, azimuth a_i = (i*137.50776405003785 degrees) mod 360, height h_i = H-crown_depth*i/(N-1). This is a deterministic synthetic distribution, not measured species phyllotaxis. Let radial R=(cos a,0,sin a), tangent T=(-sin a,0,cos a), up U=(0,1,0). Position = h_i*U + radius(h_i)*R; nominal attachment radius 0.16 throughout the crown band. For a frond-local frame use local +Z radial R, +Y up U, +X = U cross R = -T; this is right-handed and consistent with +Z forward. Compose additional pitch/roll about the attachment with explicit bounded parameters; do not independently jitter the attachment off the stem. Preserve IDs crown/frond/{i}/petiole and crown/frond/{i}/blade/segment/{j}. Frond roots must contact the stem surface, not merely the central anchor.

## Petiole and blade construction

Candidate petiole is a swept tapered profile from attachment to blade root; future typed fields define bend, cross section and taper. Candidate blade has connected proximal fan surface, alternating pleated radial ridges and partly separated distal segments. Use common angular sector samples from opening angle and segment count. For nominal N=32 and opening=140 degrees, equal candidate sector width is 4.375 degrees. Define fan-local width and radial axes, connected fraction, individual segment radial profile, tip separation, pleat displacement direction and droop curve before generating. These fields remain unresolved. Use the same boundary samples for adjacent connected sectors, so the base cannot open accidental cracks. Intentionally open leaf surfaces are not closed solids; document two-sided rendering and normal handling.

The [elliptical fan profile](blade-profile.md) resolves the nominal circular-sector conflict using true opening angle, exact span and bounded central ray length. The conservative pre-wind crown bound now includes normal displacement. Actual pleat/droop curves, petiole cross section, connected fraction and wind still require definition.

## Appearance, collision and wind

Material roles trunk, petiole/live blade, optional dry skirt. Trunk UV: circumferential u and metre-scale vertical v, explicit seam, scar bands using spacing and material/normal signal rather than excessive mesh tessellation. Blade UV follows radial structure and preserves proximal seams; separate variation streams for geometry and appearance, no copied reference textures. No final palette or biological variation distributions approved. Dry skirt uses distinct drooping dry morphology and maintenance-state constraints, not scaled live fans. Collision proxy covers stem only, with support footprint and tapered envelope, not decorative fronds. Wind root weight zero; smoothly increase through petiole and blade toward tips, maintain attachment invariants. Define displacement bounds before culling or collision use. LOD preserves crown silhouette and trunk height; compare reduced angular/radial resolution, merged distant fronds and optional impostors only after target measurements. No final LOD distance or triangle budget.

## Acceptance

Validate station order and radius profile, logical winding and cap topology, finite values, exact named frond count and unique IDs, local frame orthonormality and handedness, surface attachment, connected blade root, intentional distal splits, no unintended degenerate faces, actual crown bounds, maintenance consistency, material/UV references, deterministic variant output, stem proxy and target import. Negative cases: taper inversion, collapsed ring, inward face, left-handed frame, detached petiole, fan span conflict, disconnected proximal seam, invalid skirt state, wind moving ground pivot. Inspect side, crown top and pedestrian view in batched QA. Biological reference sampling, final correlated profiles, finish, wind/LOD budgets and actual geometry remain G1 blockers.

## Frond refinement

See [petiole and blade deformation study](frond-study.md) for explicit arc, taper, pleat/droop and split boundary conventions. Actual topology, wind, dry skirt and calibration remain open.

## Static technical review

[Proposed trimmed static topology and tolerances](technical-review.md) defines a shared proximal fan and separated distal sectors, trunk/petiole tessellation and candidate counts. No actual mesh, wind or retained skirt. Analytical checks remain pending.

## Selected M01 nominal contract

Use fixed variants/fuller-crown.json (32 live fronds, 1.25 m petiole), preserving the reduced baseline. The explicit trunk, frame/pitch, arc/taper, split elliptical blade, cap seating and contact designs in technical-review.md, frond-study.md and crown-mount-study.md supersede earlier unresolved alternatives. Tube faces use corrected outward side and root cap orientation; blade remains a single two-sided surface without duplicate back faces. Stem-only proxy, conservative crown bounds, LOD0 and at most three material roles; 12802 logical vertices and 19136 triangles. No wind, retained dry skirt, flowers or fruit. No independently varied dimensions or arbitrary schema sampling. Color independent of geometry; final style remains open. Actual decoded geometry and runtime checks remain G2/G3, standalone Nix validation unverified.
