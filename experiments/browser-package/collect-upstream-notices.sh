#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
selection="${2:-experiments/browser-package/notices/exception-provenance.json}"
out="${1:?output directory required}"
mkdir -p "$out"
out=$(realpath "$out")
tmp=$(realpath "$(mktemp -d)")
trap 'rm -rf "$tmp"' EXIT
# Pinned commit only; no moving branch, no dependency build or execution.
jq -c '.exceptions[]' "$selection" | while IFS= read -r e; do
  id=$(jq -er .id <<<"$e")
  [[ "$id" =~ ^[a-zA-Z0-9_+.-]+$ && "$id" != "." && "$id" != ".." ]]
  repo=$(jq -er .repository <<<"$e")
  sha=$(jq -er .vcs.git.sha1 <<<"$e")
  path=$(jq -r '.vcs.path_in_vcs // ""' <<<"$e")
  [[ "$sha" =~ ^[0-9a-f]{40}$ ]]
  case "$repo" in https://github.com/*|https://gitlab.com/*) ;; *) echo "unexpected repository $repo" >&2; exit 1;; esac
  key=$(printf '%s\n%s' "$repo" "$sha" | sha256sum | cut -d' ' -f1)
  src="$tmp/$key"
  target="$out/$id"
  mkdir -p "$target"
  printf '%s\n' "$e" > "$target/provenance.json"
  if [[ ! -d "$src/.git" ]] || ! git -C "$src" rev-parse --verify HEAD >/dev/null 2>&1; then
    mkdir -p "$src"
    git -C "$src" init -q
    if ! timeout 120s git -C "$src" -c protocol.file.allow=never fetch --depth=1 "$repo" "$sha" > "$target/fetch.log" 2>&1; then
      printf '%s\n' "$id" >> "$out/fetch-failed.txt"
      continue
    fi
    git -C "$src" checkout --detach -q FETCH_HEAD
    test "$(git -C "$src" rev-parse HEAD)" = "$sha"
  fi
  test "$(git -C "$src" rev-parse HEAD)" = "$sha"
  # Inspect conventional legal files at crate and ancestor roots, not unrelated sibling packages.
  dir="$src"
  if [[ -n "$path" ]]; then dir="$src/$path"; fi
  dir=$(realpath -m "$dir")
  case "$dir" in "$src"|"$src/"*) ;; *) echo "invalid crate path: $path" >&2; exit 1;; esac
  if [[ ! -d "$dir" ]]; then printf '%s\n' "$id" >> "$out/path-missing.txt"; continue; fi
  found=0
  while :; do
    rel="${dir#"$src"}"
    dest="$target/texts${rel}"
    mkdir -p "$dest"
    while IFS= read -r -d '' file; do
      cp -- "$file" "$dest/"
      found=1
    done < <(find "$dir" -maxdepth 1 -type f \( -iname 'license*' -o -iname 'licence*' -o -iname 'copying*' -o -iname 'notice*' -o -iname 'copyright*' -o -iname 'unlicense*' \) -print0)
    [[ "$dir" == "$src" ]] && break
    next=$(dirname "$dir")
    [[ "$next" != "$dir" ]] || { echo "ancestor traversal escaped root" >&2; exit 1; }
    dir="$next"
  done
  if (( found )); then
    echo "OCP_UPSTREAM_NOTICE_FOUND $id"
    find "$target/texts" -type f | sed "s|$target/texts/||" | sort
  else
    echo "OCP_UPSTREAM_NOTICE_MISSING $id"
    printf '%s\n' "$id" >> "$out/no-upstream-text.txt"
  fi
done
(cd "$out"; find . -type f -path '*/texts/*' -print0 | sort -z | xargs -0 -r sha256sum > text-sha256.tsv)
