# Open City Project — working state

This branch is an independent, rollback-safe cloud shape study; no verified runtime or production asset is changed.

- Mainline district/graphics baseline remains PR #34 merged at d76049243b19a9f954f97dfebd92c62992b86101; native/browser weather/cloud toggle passes. Current clouds remain a broad gray veil, not approved final art.
- Audio integration PR #37 is separately active on m02/c06-integrated-runtime. Exact latest branch head 7433a7f7e3a784c17bdb67e75d41a416c676b0fb; combined runtime CI 46312779375 native/browser jobs 141502736885/141502737353 were queued at last check. Earlier shared plan generator syntax error and browser bed asset-root issue were corrected in that commit. No actual combined compile/runtime result yet.
- This cloud shape branch only generates PNG previews and metrics. Do not merge into runtime or change cloud layer parameters without visual review and independent render CI.
