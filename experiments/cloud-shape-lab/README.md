# C07 cloud-shape study V0

Status: analytical candidate only; not wired to either verified renderer.

The prior value-noise masks create broad, low-frequency connected sheets. This separate study uses deterministic periodic cellular puff centers, a warped sampling domain and an independent low-frequency edge perturbation. Each layer has different cell density, puff radii, jitter and warp. All four texture edges fade to zero. No third-party images, external samples, volumetric claims or physical cloud calibration.

Generation uses a custom deterministic hash, smooth interpolation and a small 3×3 neighborhood around each periodic cell. Alpha threshold metrics count four-connected components at 0.35. Acceptance checks 4–100 islands, 12–62% coverage, zero-alpha outer border and byte-identical regeneration. These are texture metrics, not realism scores. Only after inspection should a candidate be integrated as an alternate texture in the independent cloud-parity fixture; keep old V1 fallback and compare same-camera clear/overcast captures on both backends.
