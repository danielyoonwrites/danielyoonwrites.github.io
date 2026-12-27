#!/bin/bash
# Every saved check of the planner, at the same time (about 70 seconds). Prints the totals and whatever failed.
#
#   bash project-planner/tests/all.sh [FOLDER]
#
# FOLDER holds the texts from get-sources.mjs. Without it, the trainer's quotations aren't compared.
# With CLOUDFLARE=ANOTHER_FOLDER in front (wrangler installed there), the server is also tried in Cloudflare's own program.
sources=${1:+$(realpath "$1")}; cd "$(dirname "$0")/.." || exit 1; out=$(mktemp -d); bad=0; jobs=()
run() { local name=$1; shift; "$@" > "$out/$name.txt" 2>&1 & jobs+=("$!:$name"); }
run dates node tests/engine-test.mjs
run reading node tests/parts-test.mjs
run versions node tests/new-version.mjs --check
run server node tests/server-test.mjs
[ -n "$sources" ] && run trainer node tests/check-trainer.mjs "$sources"
run app-1 node tests/app-test.mjs first over order work fit event ways setup tasks notes write enough
run app-2 node tests/app-test.mjs guide learn tips typing keep many hold agree undo files
run app-3 node tests/app-test.mjs wait example safe size320 size360 size1280
run app-4 node tests/app-test.mjs ai
for job in "${jobs[@]}"; do
  name=${job#*:}; wait "${job%%:*}" || { bad=1; echo "$name: FAILED (all of it is in $out/$name.txt)"; grep -i -A3 "^fail" "$out/$name.txt" | cut -c1-600; }
  echo "$name: $(tail -1 "$out/$name.txt" | cut -c1-160)"
done
[ -z "$sources" ] && echo "trainer: not checked (give the folder from get-sources.mjs)"
exit $bad
