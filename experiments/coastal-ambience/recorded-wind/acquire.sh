#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
out="${1:?new output directory required}"
mkdir "$out"
source_url='https://upload.wikimedia.org/wikipedia/commons/0/05/Leaves_in_the_wind_%28Gravity_Sound%29.wav'
source="$out/source.wav"
printf 'Source: %s\n' "$source_url"
curl --fail --location --proto '=https' --proto-redir '=https' --max-time 180 --retry 2 --max-filesize 35343812 --user-agent 'OpenCityProject/1.0 (public asset source verification; github.com/sguzman/open-city-project)' --output "$source" "$source_url"
test "$(wc -c < "$source")" -eq 35343812
printf '%s  %s\n' '0f9207283f73f64205231f34cc7220e04a339b89' "$source" | sha1sum --check
sha256sum "$source"
ffprobe -v error -show_entries format=duration,size,format_name:stream=codec_name,sample_rate,channels,bits_per_sample -of json "$source"
ffmpeg -v error -xerror -i "$source" -map 0:a:0 -f null -
printf 'OCP_RECORDED_WIND_SOURCE_VERIFIED\n'
