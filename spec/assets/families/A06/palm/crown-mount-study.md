# Static crown mount feasibility

Status: nominal analytical candidate, not approved morphology or production geometry. Both existing parameter files unchanged. Root placement resolves the difference between the ideal circular stem and the actual proposed 24-sided trunk, and prevents the top frond root cap from straddling the stem top.

## Proposed mount convention

Use the existing azimuth sequence and reference height H-Du, u=i/(N-1). For physical root placement only, compress heights into [H-D+r,H-r] with h=H-r-(D-2r)u, r=petiole root radius. Keep the reference IDs and heights distinct from the actual mount. With polygon apothem A=upper_radius*cos(pi/24), outward side normals n_j at azimuth (j+1/2)*2pi/24 and unit radial R, the exact surface anchor is hU + R*A/max_j(dot(n_j,R)). Seat the root center radially inward by r. This deliberately overlaps the stem; it is not a welded boolean union. Analytically require the entire circular root cap inside the faceted crown band, using support function r*sqrt((n·X)^2+(n·Y)^2) for each side plane and the corresponding vertical bounds. This is stronger than center contact.

Provisional pitch is 25-40u degrees (upper +25°, lower -15°); roll zero. These are synthetic technical comparison choices, not measured botanical data or final appearance. Frame X=U cross R, Y=cos(pitch)U-sin(pitch)R, Z=cos(pitch)R+sin(pitch)U. Check unit length, mutual orthogonality and right-handedness. Transform the existing nine circular-arc centerline samples by this frame; blade root is the endpoint, with frame pitch plus petiole bend. Transform the 323 existing blade-law samples (same index ordering as palm-blade-samples.jq). No change to the local deformation law. Enclosing root-center balls must not intersect; this checks cap separation only, not swept tubes or crown-wide blade intersections.

## Executed nominal results

Fixture [palm-crown-mount-feasibility.mjs](../../../../../tests/palm-crown-mount-feasibility.mjs), commit 6417407, executed as a JS function in agent runtime against both exact repository inputs.

| Metric | Baseline | Fuller |
| --- | ---: | ---: |
| Root/tip frames each | 24 | 32 |
| World samples (centerline plus blade) | 7968 | 10624 |
| Minimum root cap support margin (m) | 0.0008518543 | 0.0008518543 |
| Minimum root center spacing (m) | 0.1385941023 | 0.1159956745 |
| Maximum sampled radius (m) | 1.6371925006 | 2.2293086429 |
| Sample height range (m) | 19.115452–20.802748 | 19.089488–21.165114 |
| Conservative radius (m) | 1.6734958020 | 2.2734958020 |

All assertions passed for both candidates, including root seating, surface anchor, right-handed root and tip frames, emerging tip, blade root coincidence, root-ball separation and sampled radial bound. Deliberately displaced cap and reflected frame are rejected per mount. The margin is measured against the specified crown-band support planes, not trunk-mesh tolerances. The sampled extrema exclude petiole cross-section radii; they are not final render bounds. Continuous blade/tube intersection, top/side projection drawings, variant robustness and production import remain unverified. No G1 promotion. Standalone Nix CI pending.
