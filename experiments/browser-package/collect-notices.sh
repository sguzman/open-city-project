#!/usr/bin/env bash
set -euo pipefail
out="${1:?output directory required}"
mkdir -p "$out/texts"
# Legacy invocation retains its original pin; new reviews pass exact source.
expected_revision="${2:-694f6f57fa9f1367181ca9acb6c1efb861ac529a}"
[[ "$expected_revision" =~ ^[0-9a-f]{40}$ ]]
test "$(git rev-parse HEAD)" = "$expected_revision"
printf '%s\n' "$expected_revision" > "$out/source-revision.txt"
manifest="${3:-experiments/runtime-smoke/Cargo.toml}"
case "$manifest" in
 experiments/runtime-smoke/Cargo.toml|experiments/combined-runtime/Cargo.toml) ;;
 *) echo "unsupported notice manifest: $manifest" >&2; exit 2;;
esac
sha256sum "$(dirname "$manifest")/Cargo.lock" > "$out/lock-sha256.txt"
cargo metadata --locked --format-version 1 --filter-platform wasm32-unknown-unknown --manifest-path "$manifest" > "$out/metadata.json"
# Traverse the target-filtered resolved graph. Includes build dependencies; not proof of binary inclusion.
jq -r '.resolve.nodes[].id' "$out/metadata.json" | sort -u > "$out/resolved-ids.txt"
jq -r '(.resolve.nodes|map(.id)) as $ids | .packages[] | select(.id as $id | $ids|index($id)) | [.name,.version,(.license // "UNDECLARED"),(.license_file // ""),(.source // "local"),.manifest_path] | @tsv' "$out/metadata.json" | sort > "$out/inventory-with-paths.tsv"
cut -f1-5 "$out/inventory-with-paths.tsv" > "$out/inventory.tsv"
jq -c '(.resolve.nodes|map(.id)) as $ids | .packages[] | select(.id as $id | $ids|index($id)) | {name,version,manifest_path,license_file}' "$out/metadata.json" | while IFS= read -r pkg; do
  name=$(jq -r .name <<<"$pkg")
  version=$(jq -r .version <<<"$pkg")
  dir=$(dirname "$(jq -r .manifest_path <<<"$pkg")")
  target="$out/texts/$name-$version"
  mkdir -p "$target"
  # Root-level conventional legal files; explicit license_file may be elsewhere.
  find "$dir" -maxdepth 1 -type f \( -iname 'license*' -o -iname 'licence*' -o -iname 'copying*' -o -iname 'notice*' -o -iname 'copyright*' -o -iname 'unlicense*' \) -exec cp -- {} "$target/" \;
  declared=$(jq -r '.license_file // empty' <<<"$pkg")
  if [[ -n "$declared" ]]; then
    if [[ "$declared" = /* ]]; then candidate="$declared"; else candidate="$dir/$declared"; fi
    if [[ -f "$candidate" ]]; then cp -- "$candidate" "$target/DECLARED-$(basename "$candidate")"; else printf '%s\t%s\n' "$name-$version" "$declared" >> "$out/missing-explicit-files.tsv"; fi
  fi
  if ! find "$target" -type f -print -quit | grep -q .; then printf '%s\n' "$name-$version" >> "$out/no-root-text.txt"; fi
done
(cd "$out"; find texts -type f -print0 | sort -z | xargs -0 -r sha256sum > text-sha256.tsv)
echo OCP_BROWSER_NOTICE_INVENTORY_BEGIN
cat "$out/inventory.tsv"
echo OCP_BROWSER_NOTICE_INVENTORY_END
echo "OCP_BROWSER_NOTICE_COUNTS packages=$(wc -l < "$out/inventory.tsv") text_files=$(wc -l < "$out/text-sha256.tsv")"
if [[ -f "$out/no-root-text.txt" ]]; then cat "$out/no-root-text.txt"; fi
if [[ -f "$out/missing-explicit-files.tsv" ]]; then cat "$out/missing-explicit-files.tsv"; fi

# Investigate omissions without guessing license texts or upstream revision.
if [[ -f "$out/no-root-text.txt" ]]; then
  mkdir -p "$out/exceptions"
  jq -c '.packages[] | {name,version,manifest_path,repository,license}' "$out/metadata.json" | while IFS= read -r pkg; do
    name=$(jq -r .name <<<"$pkg")
    version=$(jq -r .version <<<"$pkg")
    id="$name-$version"
    grep -Fxq "$id" "$out/no-root-text.txt" || continue
    dir=$(dirname "$(jq -r .manifest_path <<<"$pkg")")
    target="$out/exceptions/$id"
    mkdir -p "$target/nested"
    jq 'del(.manifest_path)' <<<"$pkg" > "$target/package.json"
    if [[ -f "$dir/.cargo_vcs_info.json" ]]; then cp "$dir/.cargo_vcs_info.json" "$target/vcs-info.json"; fi
    (cd "$dir"; find . -type f \( -iname 'license*' -o -iname 'licence*' -o -iname 'copying*' -o -iname 'notice*' -o -iname 'copyright*' -o -iname 'unlicense*' \) -print0 | while IFS= read -r -d '' path; do
      mkdir -p "$target/nested/$(dirname "$path")"
      cp -- "$path" "$target/nested/$path"
    done)
    echo "OCP_NOTICE_EXCEPTION $id"
    jq -c . "$target/package.json"
    if [[ -f "$target/vcs-info.json" ]]; then jq -c . "$target/vcs-info.json"; fi
    find "$target/nested" -type f | sed "s|$target/nested/||" | sort
  done
  (cd "$out"; find exceptions -type f -print0 | sort -z | xargs -0 -r sha256sum > exception-sha256.tsv)
fi
