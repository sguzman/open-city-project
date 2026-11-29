#!/usr/bin/env bash
set -euo pipefail
inventory=$(realpath "$1")
upstream=$(realpath "$2")
audit=$(realpath "$3")
package=$(realpath "$4")
out="$5"
selection=$(realpath "$6")
materials=$(realpath "$7")
provenance=$(realpath "$8")
baseline=$(realpath "$9")
cd "$(dirname "$0")/../../.."
test ! -e "$out"
mkdir -p "$out"
out=$(realpath "$out")
(cd "$inventory"; sha256sum -c text-sha256.tsv >/dev/null; if [[ -f exception-sha256.tsv ]]; then sha256sum -c exception-sha256.tsv >/dev/null; fi)
(cd "$upstream"; sha256sum -c text-sha256.tsv >/dev/null)
test "$(cat "$inventory/source-revision.txt")" = "$(jq -er .source_revision "$selection")"
test -s "$package/package-verification.log"
mkdir -p "$out/packaged" "$out/upstream" "$out/nested" "$out/materials" "$out/evidence"
cp -a "$inventory/texts/." "$out/packaged/"
cp -a "$upstream/." "$out/upstream/"
if [[ -d "$audit/nested-texts" ]]; then cp -a "$audit/nested-texts/." "$out/nested/"; fi
cp -a "$materials/." "$out/materials/"
cp "$selection" "$provenance" "$out/evidence/"
cp "$inventory/inventory.tsv" "$inventory/inventory-with-paths.tsv" "$inventory/resolved-ids.txt" "$inventory/metadata.json" "$inventory/source-revision.txt" "$inventory/integrated-exceptions.json" "$inventory/inventory-delta.json" "$inventory/lock-sha256.txt" "$out/evidence/"
cp "$audit/nested-legal-files.json" "$audit/resource-candidates.json" "$audit/inclusion-sites.json" "$audit/attribution-candidates.json" "$audit/skipped.json" "$audit/summary.json" "$package/build.json" "$package/package-file-hashes.tsv" "$out/evidence/"
if [[ -d "$package/evidence" ]]; then cp -a "$package/evidence/." "$out/evidence/"; fi
cp "$baseline" "$out/evidence/baseline-inventory.tsv"
cat > "$out/README.txt" <<'EOF'
OPEN CITY PROJECT — LUT-FREE THIRD-PARTY NOTICE REVIEW CANDIDATE
Review evidence only; not redistribution approval.
This bundle is for the exact source revision and browser package identified in evidence/lut-free-selection.json.
packaged: exact root/explicit dependency texts from the target-filtered locked graph.
upstream: pinned source provenance and recovered legal texts, including missing-text records.
nested: additional legal texts found in package source trees.
materials: notices for confirmed retained binary materials; five original LUT slices were absent by exact byte scan.
evidence: exact source/build/package identity, dependency delta, nested-resource audit and checksums.
The dependency graph can contain unused/build-only packages. Binary substring scans cannot rule out transformed or fragmented assets.
Outstanding source/attribution/license-expression issues remain documented. Preserve original third-party terms independently of project PCL.
Do not deploy or label this candidate cleared while any obligation remains unresolved.
EOF
(cd "$out"; find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS; sha256sum -c SHA256SUMS >/dev/null)
echo "OCP_LUT_FREE_NOTICE_CANDIDATE_COMPLETE files=$(wc -l < "$out/SHA256SUMS") status=review-only"
