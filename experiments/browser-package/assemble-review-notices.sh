#!/usr/bin/env bash
set -euo pipefail
inventory=$(realpath "$1")
upstream=$(realpath "$2")
audit=$(realpath "$3")
package=$(realpath "$4")
out="$5"
cd "$(dirname "$0")/../.."
materials="$PWD/experiments/browser-package/notices"
test ! -e "$out"
mkdir -p "$out"
out=$(realpath "$out")
(cd "$inventory"; sha256sum -c text-sha256.tsv >/dev/null; sha256sum -c exception-sha256.tsv >/dev/null)
(cd "$upstream"; sha256sum -c text-sha256.tsv >/dev/null)
test "$(cat "$inventory/source-revision.txt")" = "$(jq -er .source_revision "$materials/integrated-selection.json")"
cmp "$inventory/inventory.tsv" "$materials/integrated-inventory.tsv"
test -s "$package/package-verification.log"
mkdir -p "$out/packaged" "$out/upstream" "$out/nested" "$out/materials" "$out/evidence"
cp -a "$inventory/texts/." "$out/packaged/"
cp -a "$upstream/." "$out/upstream/"
cp -a "$audit/nested-texts/." "$out/nested/"
cp -a "$materials/material-texts/." "$out/materials/"
cp "$materials/integrated-selection.json" "$materials/integrated-review.md" "$materials/material-provenance.md" "$out/evidence/"
cp "$inventory/inventory.tsv" "$inventory/integrated-exceptions.json" "$inventory/lock-sha256.txt" "$out/evidence/"
cp "$audit/nested-legal-files.json" "$audit/summary.json" "$package/build.json" "$package/package-file-hashes.tsv" "$out/evidence/"
# The candidate deliberately retains unresolved gaps; never treat it as release clearance.
cat > "$out/README.txt" <<'EOF'
OPEN CITY PROJECT — THIRD-PARTY NOTICE REVIEW CANDIDATE
Not a redistribution approval. Source graph includes potentially unused and build-only crates.
Original terms apply to third-party materials independently of project PCL.
packaged: exact packaged and explicit license texts.
upstream: recovered pinned ancestor texts, provenance and omission records.
nested: additional packaged nested legal files.
materials: separately identified asset/shader notices and canonical reference texts.
evidence: inventory, provenance, unresolved obligations and original package identity.
Outstanding: constgebra attribution; AgX and Blender Filmic provenance;
SMAA LUT-specific provenance; remaining vendor/data and license-expression review.
Do not deploy or label complete while these remain open.
EOF
(cd "$out"; find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS; sha256sum -c SHA256SUMS >/dev/null)
echo "OCP_NOTICE_CANDIDATE_COMPLETE files=$(wc -l < "$out/SHA256SUMS") status=review-only"
