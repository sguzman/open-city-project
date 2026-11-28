# G3 rendered capture increment

This follows the verified [inspection camera checkpoint](g3-inspection-plan.md#verified-inspection-checkpoint). Existing exact imports and 30 preset math checks remain mandatory. Rendered screenshots are diagnostic evidence, not approved art.

Native: opt-in OCP_CAPTURE_DIR environment variable, existing empty directory required. After standard sweep, traverse all 30 asset/view combinations, freeze each for at least four update frames, request Bevy primary-window screenshot, wait for actual file creation before advancing. Verify all named PNG files, dimensions, nontrivial pixel variation and SHA-256; retain CI artifact and inventory. Do not exit on camera checks alone. Keep ordinary interactive mode unchanged.

Browser: exact packaged WASM and assets, existing software Chrome smoke at nested path. After automatic sweep, drive real physical-key events through Chrome DevTools Protocol (no npm), verify reported selected asset/view changes and request rendered page screenshots. Capture five orbit views first, then all other views if the bounded execution budget permits. Record exact dimensions and hashes. Browser screenshots include page chrome as rendered in the page; native screenshots capture the window. Do not conflate them or claim pixel equivalence.

Isolate the selected imported root and stand/reference cube from other assets once import checks finish; hide original technical smoke meshes after they have served their diagnostic purpose, retain original transform and material verification. Reserve a label band by fitting to the remaining vertical region instead of allowing labels to overlap the object. Check framing and visibility using actual rendered evidence. Use neutral presentation only; no material changes.

All captures must be actual rendered output. PNG integrity and variation are mechanical checks, not visual quality certification. Retain artifacts with run IDs/checksums; if binary capture inspection is unavailable through the connector, disclose that and defer human visual acceptance. No public deployment. Subsequent proxy/attachment overlay, physics/traversal, placeholder integration and measurement remain in scope.

## First build attempt

Native [46101608876](https://github.com/sguzman/open-city-project/actions/runs/46101608876), job 140845081712, and browser [46101608925](https://github.com/sguzman/open-city-project/actions/runs/46101608925), job 140845082083, failed solely because the InspectionDisplay system parameter type was private to inspection.rs when main registered drive. Specification 46101608860 passed. Corrected component visibility to pub(crate), keeping its field private; native-only capture fields are cfg-gated to remove WASM dead-code warnings. No runtime screenshot result yet; retry both targets without weakening checks.
