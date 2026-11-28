# G3 inspection laboratory — camera and scale increment

Preserve the exact five imported v1 GLBs and shared T06/T04/AV12 smoke assertions from [import checkpoint](g3-import-plan.md#verified-import-checkpoint). This is an isolated inspection lab, not R01 layout or gameplay. No artistic/material changes.

- One existing camera, with an orthographic inspection projection activated only after the exact imports verify. Reuse the existing asset root placements x=12/24/36/48/60 m and single Y half-turn; no scene clone or duplicate primitive.
- Select assets with physical digits 1–5. F front (-Z), B rear (+Z), R right (+X), L left (-X), T top (+Y, screen up -Z), O oblique/orbit; left/right arrow rotates orbit in 15-degree steps. These are technical keyboard controls, not game bindings.
- Derive actual axis-aligned mesh bounds from the independently validated inventory; convert to world space once. Add an isolated neutral floor below each asset's lowest point and a neutral 1 m reference cube outside its X extent, at the ground datum. The floor is a display stand, not collision or surveyed ground. No occlusion of foundation by a ground plane at y=0.
- Fit the selected asset and its reference cube using the projected eight bounding corners and current window aspect, with at least 20% framing margin. Orthographic fixed vertical mode avoids perspective scale distortion. Top uses a noncollinear up vector. Keep the camera far enough to contain the complete bounds in depth.
- Display type ID, variant, seed, dimensions, triangle count, selected view and key instructions as neutral UI text. Show a 1 m scale reference; no final palette, materials or signage.
- Shared automated sequence exercises every asset × six presets (30), actual camera transform/projection and framing inequalities. Require the new marker in both native controlled exit and browser execution, then return to first asset oblique view and interactive control. Verify math negative cases and preserve prior importer/reload checks. This proves configured camera geometry, not rendered pixels or human approval.

Later increments: actual screenshots, attachment/proxy adapter and overlay, static collision/traversal, labeled human placeholder, performance sample protocol and owner QA. Record actual captures and timings separately from functional import times. No public release until notice review.
