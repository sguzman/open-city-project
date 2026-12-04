#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
stage=$(realpath "${1:?verified stage directory}")
out=$(realpath -m "${2:?new output directory}")
root=$(cd "$(dirname "$0")"; pwd)
test ! -e "$out"
(cd "$stage"; sha256sum -c SHA256SUMS >/dev/null)
(cd "$stage/demo"; sha256sum -c SHA256SUMS >/dev/null)
test "$(wc -l < "$stage/SHA256SUMS")" = 737
mkdir -p "$out/r01" "$out/notices/evidence"
cp -a "$stage/demo/." "$out/r01/"
for part in packaged upstream nested materials canonical; do
  cp -a "$stage/notices/$part" "$out/notices/"
done
find "$out/notices/upstream" -type f -name fetch.log -delete
for f in inventory.tsv integrated-exceptions.json combined-selection.json; do
  cp "$stage/notices/evidence/$f" "$out/notices/evidence/"
done
cp "$stage/PROJECT-LICENSE" "$out/PROJECT-LICENSE"
cp "$root/pages-demo-index.html" "$out/index.html"
cp "$root/pages-notices.txt" "$out/notices/README.txt"
(cd "$out/r01"; sha256sum -c SHA256SUMS >/dev/null)
(cd "$out"; find . -type f ! -path './SHA256SUMS' -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS; sha256sum -c SHA256SUMS >/dev/null)
echo "OCP_PAGES_DIAGNOSTIC_STAGED files=$(wc -l < "$out/SHA256SUMS") manifest=$(sha256sum "$out/SHA256SUMS" | cut -d' ' -f1)"
