# Specification validation

Four JSON Schema Draft 2020-12 contracts cover the project registry, asset catalog, region planning draft and YAML world ontology. The region schema describes R01's current conceptual data format, not production road engineering. Cross-document checks enforce identity, parent references, dashboard consistency, bounded rectangles, non-overlap, road topology, and place/port references.

Run from the repository with the pinned Nix environment:

```sh
nix flake check
# or for detailed interactive output:
nix develop -c bash tools/validate-specs.sh
```

The validator also rejects deliberately corrupted fixtures. No new Python or npm source is introduced; check-jsonschema is a packaged CLI dependency. The stable nixpkgs lock from Aevral passed Linux CI in [run 46083025401](https://github.com/sguzman/open-city-project/actions/runs/46083025401). That run covered the original four contracts.

Limitations: no lane width, road/parcel clearance, crossing, polygon, schematic equivalence, physical runtime or asset geometry validation yet. Current checks use the R01 draft and do not certify map readiness. Asset stages are vocabulary, not proof of readiness. A fifth contract now validates family readiness manifests, stage agreement and local evidence paths. Expanded CI passed in [run 46083211833](https://github.com/sguzman/open-city-project/actions/runs/46083211833); this does not certify substantive evidence quality.

Additional contracts cover the human scale placeholder (passed in CI 46084195647) and the sidewalk study parameter domain. The sidewalk analytical edge-profile check and its negative fixtures are pending CI; no exported geometry or collision tested.
