#!/usr/bin/env bash
# Run ONLY in a disposable CI checkout. Never remove a shared target directory.
set -euo pipefail
mode=$1
evidence=$2
mkdir -p "$evidence"
evidence=$(realpath "$evidence")
cd "$(dirname "$0")/../.."
test "${CI:-}" = true
test -z "${CARGO_TARGET_DIR:-}"
{ uname -a; lscpu; free -b; rustc --version; cargo --version; df -h .; } > "$evidence/environment.log"
cd experiments/runtime-smoke
test ! -e target
test -z "$(git status --porcelain -- src/main.rs)"
args=(--locked)
case "$mode" in
 native) artifact=target/debug/open-city-runtime-smoke ;;
 browser)
  args+=(--target wasm32-unknown-unknown --release)
  export CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_STRIP=debuginfo
  artifact=target/wasm32-unknown-unknown/release/open-city-runtime-smoke.wasm ;;
 *) exit 2 ;;
esac
timed_build(){
  local stage=$1 start end
  start=$(date +%s%3N)
  cargo build "${args[@]}" 2>&1 | tee "$evidence/build-$stage.log"
  end=$(date +%s%3N)
  test -s "$artifact"
  printf '%s\t%s\t%s\t%s\n' "$stage" "$((end-start))" "$(wc -c < "$artifact")" "$(sha256sum "$artifact" | cut -d' ' -f1)" >> "$evidence/builds.tsv"
}
printf 'stage\telapsed_ms\tbytes\tsha256\n' > "$evidence/builds.tsv"
timed_build clean-target
timed_build noop
cp src/main.rs "$evidence/main-original.rs"
trap 'cp "$evidence/main-original.rs" src/main.rs' EXIT
# Exactly one observable string-literal edit, no dependency or lock changes.
node -e 'const fs=require("node:fs"),p="src/main.rs",s=fs.readFileSync(p,"utf8"),a="OCP_SMOKE_SCENE_CREATED",b=a+"_T09_EDIT";if(s.split(a).length!==2)throw Error("edit target not unique");fs.writeFileSync(p,s.replace(a,b));'
git diff -- src/main.rs > "$evidence/controlled-edit.diff"
timed_build one-rust-edit
cp "$evidence/main-original.rs" src/main.rs
timed_build restored
git diff --exit-code -- src/main.rs Cargo.lock Cargo.toml
node -e 'const fs=require("node:fs"),rows=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").slice(1).map(x=>x.split("\t"));if(rows.length!==4||rows.some(r=>+r[1]<0||+r[2]<=0||!/^[a-f0-9]{64}$/.test(r[3]))||rows[0][3]!==rows[1][3]||rows[1][3]===rows[2][3])throw Error("build evidence invalid");' "$evidence/builds.tsv"
echo OCP_T09_BUILD_REPEAT_COMPLETE
