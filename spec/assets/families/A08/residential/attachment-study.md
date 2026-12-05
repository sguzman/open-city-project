# Residential attachment and placement study

Nominal analytical contract only. Asset coordinates are right-handed, metres, +Y up, +Z facade forward. Frame +Z is the declared attachment normal. Entry frames use identity rotation; upward roof and porch-post datums use -90 degrees about X (frame +Y points local -Z). This roll is a provisional technical choice, not an architectural or interaction approval. IDs remain those in the component report; no new bay sockets implied.

Use XYZW unit quaternions, active rotations, rightmost applied first. Existing directional Bevy adapter A is the +Y half-turn (see [G2 interfaces](../../../g2-interfaces.md)). Desired asset-to-world yaw D is +90 degrees for east, -90 for west, with X east and Z south. Runtime instance rotation P = D A^-1; world point = origin + P A local_point; world frame rotation = P A local_frame. Apply adapter once to geometry, anchors and proxies; never apply D directly to an already adapted asset. This is a proposed residential use of the existing directional convention, not proof of actual importer behavior. Ground origin is the envelope center at Y=0. Roof ridge datum normal is upward, not a claim of a unique gable surface normal.

| Study | Count |
| --- | ---: |
| Local attachment frames | 7 |
| World attachment frames across B03/B04/B10/B11 | 14 |
| Transformed proxy corners | 224 |
| Negative fixtures rejected | 5 |

Exact analyzer body ran in agent JS: unit/right-handed bases, frame normals and roll, local bounds, composed/inverse transforms, east/west entry directions, facing courtyard thresholds and corner envelope containment passed. Adapter omission and double application are discriminated for each nominal placement. Five invalid fixtures rejected (reversed normal, out-of-envelope datum, duplicate ID, wrong court facing, displaced court entry). No actual GLB node export, Bevy import, physics or navigation tested. Nix CI pending. Next finalize UV/render vertex and artifact budgets, generator acceptance and reference review before G1; preserve nominal-only scope.
