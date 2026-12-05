# Open City Project

An open-world game in development, set in an original fictional city inspired by Los Angeles.

[Development dashboard](https://sguzman.github.io/open-city-project/) · [Project documentation](spec/README.md) · [License](LICENSE)

## The project

Open City Project explores how a living urban world can be built through original and adapted geometry, procedural methods, expressive environments, and systemic simulation. Development is public, with free access to playable releases and voluntary financial support.

The first region is a Venice-inspired coastal district. Its layout is original; its architecture, atmosphere, and street life draw from coastal Los Angeles. Further districts will be developed incrementally.

## Development

The project is organized into research and production campaigns, integrated through testable milestones. World definitions and system specifications precede implementation.

| Area | Reference |
| --- | --- |
| Design and architecture | [Specification index](spec/README.md) |
| First district | [Region R01](spec/world/regions/R01/README.md) |
| Campaigns and milestones | [Dashboard](https://sguzman.github.io/open-city-project/) |
| Contributor workflow | [Documentation guide](CONTRIBUTING.md) |

The runtime targets Rust and Bevy, with Lua behavior scripting, WGSL shaders, glTF assets, and reproducible Nix tooling. Native and WebAssembly demos are planned. The project is currently in its foundation phase; no playable build is available yet.

## License

Project-authored material is available under the [Permissive Commercial License, version 1.0 Draft 2](LICENSE). Third-party materials retain their respective terms.
