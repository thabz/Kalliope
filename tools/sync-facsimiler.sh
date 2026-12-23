#!/bin/sh

set -eu

source_dir="${KALLIOPE_FACSIMILE_SOURCE_DIR:-facsimiles}"
target="${KALLIOPE_FACSIMILE_RSYNC_TARGET:-jec@10.0.0.5:/Volumes/Alma/Faksimiler}"

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
file_list=$(mktemp "${TMPDIR:-/tmp}/kalliope-facsimiles.XXXXXX")
trap 'rm -f "$file_list"' 0
trap 'exit 1' HUP INT TERM

node "$script_dir/prepare-facsimile-sync.js" "$source_dir" > "$file_list"
rsync -rva --no-links --no-devices --no-specials --from0 \
  --files-from="$file_list" "$source_dir/" "$target"
