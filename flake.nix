{
  description = "Open City Project development environment";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.05";
  outputs = { self, nixpkgs }: let
    systems = [ "x86_64-linux" "aarch64-linux" ];
    eachSystem = f: nixpkgs.lib.genAttrs systems (system: f (import nixpkgs { inherit system; }));
  in {
    devShells = eachSystem (pkgs: {
      default = pkgs.mkShell {
        packages = with pkgs; [ bash jq yq-go check-jsonschema nodejs rustc cargo rustfmt clippy ];
      };
      runtime = pkgs.mkShell {
        OCP_MESA_PATH = "${pkgs.mesa}";
        packages = with pkgs; [ rustc cargo rustfmt clippy pkg-config clang lld nodejs ];
        buildInputs = with pkgs; [ udev wayland libxkbcommon vulkan-loader mesa libGL xorg.libX11 xorg.libXcursor xorg.libXi xorg.libXrandr xorg.libxcb ];
        LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath (with pkgs; [ udev wayland libxkbcommon vulkan-loader mesa libGL xorg.libX11 xorg.libXcursor xorg.libXi xorg.libXrandr xorg.libxcb ]);
      };
    });
    apps = eachSystem (pkgs: {
      r01-hardware-qa = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-r01-hardware-qa";
          runtimeInputs = with pkgs; [ bash rustc cargo rustfmt clippy pkg-config stdenv.cc clang lld nodejs python3 chromium zip unzip coreutils util-linux procps ];
          text = ''
            export LD_LIBRARY_PATH="${pkgs.lib.makeLibraryPath (with pkgs; [ udev wayland libxkbcommon vulkan-loader mesa libGL xorg.libX11 xorg.libXcursor xorg.libXi xorg.libXrandr xorg.libxcb alsa-lib ])}:${"$"}{LD_LIBRARY_PATH:-}"
            export PKG_CONFIG_PATH="${pkgs.lib.makeSearchPath "lib/pkgconfig" (with pkgs; [ udev.dev wayland.dev libxkbcommon.dev alsa-lib.dev xorg.libX11.dev xorg.libXcursor.dev xorg.libXi.dev xorg.libXrandr.dev xorg.libxcb.dev ])}:${"$"}{PKG_CONFIG_PATH:-}"
            export OCP_ALSA_DEV="${pkgs.alsa-lib.dev}"
            export OCP_ALSA_OUT="${pkgs.alsa-lib.out}"
            exec bash ${self}/experiments/combined-runtime/hardware-qa.sh ${self} ${self.rev or "unversioned"} "$@"
          '';
        }}/bin/ocp-r01-hardware-qa";
      };
      comfyui-open-wind = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-open-wind";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/open-wind.mjs "$@"'';
        }}/bin/ocp-comfyui-open-wind";
      };
      comfyui-open-acquire = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-open-acquire";
          runtimeInputs = [ pkgs.nodejs pkgs.curl pkgs.util-linux pkgs.zip pkgs.unzip ];
          text = ''
            mkdir -p "$HOME/.local/state/open-city-project/comfyui"
            exec flock -n "$HOME/.local/state/open-city-project/comfyui/open-acquire.lock" node ${self}/manufacturing/comfyui/open-acquire.mjs "$@"
          '';
        }}/bin/ocp-comfyui-open-acquire";
      };
      comfyui-open-preflight = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-open-preflight";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/open-preflight.mjs "$@"'';
        }}/bin/ocp-comfyui-open-preflight";
      };
      comfyui-vae-intervention = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-vae-intervention";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/vae-intervention.mjs "$@"'';
        }}/bin/ocp-comfyui-vae-intervention";
      };
      comfyui-vae-decoder = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-vae-decoder";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/vae-decoder.mjs "$@"'';
        }}/bin/ocp-comfyui-vae-decoder";
      };
      comfyui-vae-official = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-vae-official";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/vae-official.mjs "$@"'';
        }}/bin/ocp-comfyui-vae-official";
      };
      comfyui-vae-precision = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-vae-precision";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/vae-precision.mjs "$@"'';
        }}/bin/ocp-comfyui-vae-precision";
      };
      comfyui-wind-demetal = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-wind-demetal";
          runtimeInputs = [ pkgs.nodejs pkgs.ffmpeg pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/demetal.mjs "$@"'';
        }}/bin/ocp-comfyui-wind-demetal";
      };
      comfyui-wind = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-wind";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/wind.mjs "$@"'';
        }}/bin/ocp-comfyui-wind";
      };
      comfyui-inventory = {
        type = "app";
        program = "${pkgs.writeShellApplication {
          name = "ocp-comfyui-inventory";
          runtimeInputs = [ pkgs.nodejs pkgs.zip pkgs.unzip ];
          text = ''exec node ${self}/manufacturing/comfyui/inventory.mjs "$@"'';
        }}/bin/ocp-comfyui-inventory";
      };
    });
    checks = eachSystem (pkgs: {
      specifications = pkgs.runCommand "open-city-specifications" {
        nativeBuildInputs = with pkgs; [ bash jq yq-go check-jsonschema nodejs python3 zip unzip ];
        src = self;
      } ''
        cp -r "$src" source
        cd source
        bash tools/validate-specs.sh
        node experiments/combined-runtime/hardware-qa-parse.test.mjs
        bash -n experiments/combined-runtime/hardware-qa.sh
        for f in experiments/combined-runtime/hardware-qa-{browser,native,package}.mjs; do node --check "$f"; done
        node manufacturing/comfyui/inventory.test.mjs
        node manufacturing/comfyui/open-preflight.test.mjs
        node manufacturing/comfyui/open-acquire.test.mjs
        node manufacturing/comfyui/open-wind.test.mjs
        node manufacturing/comfyui/wind.test.mjs
        node manufacturing/comfyui/vae-precision.test.mjs
        node manufacturing/comfyui/upload-zip.test.mjs
        node manufacturing/comfyui/vae-official.test.mjs
        node manufacturing/comfyui/vae-decoder.test.mjs
        node manufacturing/comfyui/vae-intervention.test.mjs
        python3 -c 'import ast; ast.parse(open("manufacturing/comfyui/vae-intervention.py").read())'
        python3 -c 'import ast; ast.parse(open("manufacturing/comfyui/vae-decoder.py").read())'
        python3 manufacturing/comfyui/vae-official.test.py
        python3 -c 'import ast; ast.parse(open("manufacturing/comfyui/vae-precision.py").read())'
        touch "$out"
      '';
    });
  };
}
