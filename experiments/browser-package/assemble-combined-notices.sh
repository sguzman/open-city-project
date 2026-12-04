#!/usr/bin/env bash
set -euo pipefail
inventory=$(realpath "${1:?inventory}")
package=$(realpath "${2:?package}")
out="${3:?output}"
cd "$(dirname "$0")/../.."
materials="$PWD/experiments/browser-package/notices"
test ! -e "$out"
(cd "$inventory"; sha256sum -c text-sha256.tsv >/dev/null; sha256sum -c exception-sha256.tsv >/dev/null)
(cd "$inventory/upstream"; sha256sum -c text-sha256.tsv >/dev/null)
(cd "$package"; sha256sum -c SHA256SUMS >/dev/null)
test "$(wc -l < "$inventory/inventory.tsv")" = 343
test "$(wc -l < "$inventory/text-sha256.tsv")" = 618
test "$(jq -er .unresolved_provenance "$inventory/inventory-delta.json")" = 0
diff -u <(printf '%s\n' constgebra-0.1.4 hexf-parse-0.2.1) <(sort "$inventory/upstream/no-upstream-text.txt")
for f in fetch-failed.txt path-missing.txt; do test ! -s "$inventory/upstream/$f"; done
mkdir -p "$out/demo" "$out/notices/"{packaged,upstream,nested,materials,canonical,evidence}
cp -a "$package/." "$out/demo/"
n="$out/notices"
cp -a "$inventory/texts/." "$n/packaged/"
cp -a "$inventory/upstream/." "$n/upstream/"
cp -a "$inventory/embedded-audit/nested-texts/." "$n/nested/"
cp -a "$materials/lut-free-material-texts/." "$n/materials/"
cp "$materials/material-texts/CC0-1.0-SPDX.txt" "$n/canonical/"
cp "$materials/material-texts/Apache-2.0-SPDX.txt" "$n/canonical/"
cp "$materials/combined-selection.json" "$materials/combined-review.md" "$materials/lut-free-material-provenance.md" "$n/evidence/"
cp "$inventory/"{inventory.tsv,inventory-delta.json,integrated-exceptions.json,lock-sha256.txt,package-verification.log,source-revision.txt} "$n/evidence/"
cp "$inventory/embedded-audit/"{summary.json,nested-legal-files.json,skipped.json,resource-candidates.json} "$n/evidence/"
cp LICENSE "$out/PROJECT-LICENSE"
cat > "$n/README.txt" <<'EOF'
Open City Project — combined browser candidate notices.
Third-party terms apply independently of project PCL.
Packaged, upstream and nested texts preserve original notices.
Canonical references are not invented upstream attribution. See evidence/combined-review.md.
Conservative source-graph inventory includes potentially unused/build-only packages.
This is a review-only stage, not legal clearance or authorization to publish.
EOF
printf '%s\n' 'REVIEW ONLY — do not deploy before redistribution disposition and release approval.' > "$out/REVIEW-ONLY.txt"
(cd "$out/demo"; sha256sum -c SHA256SUMS >/dev/null)
(cd "$out"; find . -type f ! -path './SHA256SUMS' -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS; sha256sum -c SHA256SUMS >/dev/null)
echo "OCP_COMBINED_STAGE_VERIFIED files=$(wc -l < "$out/SHA256SUMS") status=review-only"
