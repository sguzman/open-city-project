# Browser feasibility package (T03)

Status: build and packaging candidate; not yet compiled or executed. Reuses the locked native smoke crate and Bevy 0.19.1 3D profile (includes WebGL2). Rust 1.95.0 and wasm standard library verified earlier. The actual Cargo.lock pins wasm-bindgen 0.2.130; the packaging script checks the exact CLI version, installs its locked release into a dedicated cached tool directory inside the pinned Nix shell if missing, and builds the same crate with --locked. No npm, no change to the native lock or Nix pin. CLI MSRV and successful install remain unverified. Separate CI cache avoids disrupting native builds.

Output is a static relative-URL package with HTML, generated JS, WASM and SHA256SUMS. No deployment or browser execution claim. Next after successful compile: serve from a nested path, run a real browser with WebGL2, collect logs, verify scene and 120 fixed ticks, measure download size and inspect errors. WebGPU remains a separate target profile. This is not a production demo.

First CI attempt 46084349857 failed before installing the CLI or compiling Rust: `compgen: command not found` in the noninteractive Nix Bash shell. Replaced the probe with Bash nullglob array and explicit missing-stdlib diagnostic. No compiler error has yet been observed. Retry pending.
