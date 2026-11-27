{
  description = "Open City Project specification development environment";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.05";
  outputs = { self, nixpkgs }: let
    systems = [ "x86_64-linux" "aarch64-linux" ];
    eachSystem = f: nixpkgs.lib.genAttrs systems (system: f (import nixpkgs { inherit system; }));
  in {
    devShells = eachSystem (pkgs: {
      default = pkgs.mkShell {
        packages = with pkgs; [ bash jq yq-go check-jsonschema rustc cargo rustfmt clippy ];
      };
    });
    checks = eachSystem (pkgs: {
      specifications = pkgs.runCommand "open-city-specifications" {
        nativeBuildInputs = with pkgs; [ bash jq yq-go check-jsonschema ];
        src = self;
      } ''
        cp -r "$src" source
        cd source
        bash tools/validate-specs.sh
        touch "$out"
      '';
    });
  };
}
