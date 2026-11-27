# Specification validation

Four JSON Schema Draft 2020-12 contracts cover the project registry, asset catalog, region planning draft and YAML world ontology. The region schema describes R01's current conceptual data format, not production road engineering. Cross-document checks enforce identity, parent references, dashboard consistency, bounded rectangles, non-overlap, road topology, and place/port references.

Run from the repository with the pinned Nix environment:

```sh
nix flake check
# or for detailed interactive output:
nix develop -c bash tools/validate-specs.sh
```

The validator also rejects deliberately corrupted fixtures. No new Python or npm source is introduced; check-jsonschema is a packaged CLI dependency. The lock is copied from the owner's Aevral repository's stable nixpkgs pin; it has not yet been built for this project. CI verifies these commands on Linux.

Limitations: no lane width, road/parcel clearance, crossing, polygon, schematic equivalence, physical runtime or asset geometry validation yet. Current checks use the R01 draft and do not certify map readiness. Asset stages are vocabulary, not proof of readiness. The family specification schema is next.
