#!/usr/bin/env bash
# Runs every test set in throwaway browser profiles. Needs node, chromium and firefox.
here=$(cd "$(dirname "$0")" && pwd)
sets="several languages islands workspaces zen popup sorting fixes firefox undo restart build private setup compat rules"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT; cd "$work" || exit 1
# Longest first, five at a time: more than that and the browsers get too slow for the fixed waits.
export here; echo $sets | tr ' ' '\n' | xargs -P 5 -I{} sh -c 'timeout 58 node "$here/{}.mjs" > "{}.log" 2>&1; echo $? > "{}.code"'
bad=0
for t in $sets; do
  # A set that crashes early prints fewer PASS lines than it has checks, so compare the two.
  pass=$(grep -c '^PASS' "$t.log"); want=$(grep -oE "\bok\('" "$here/$t.mjs" | wc -l)
  echo "$t: $pass passed, exit $(cat "$t.code")"
  if grep -qE '^(FAIL|ERR)' "$t.log" || [ "$(cat "$t.code")" != 0 ] || [ "$pass" -eq 0 ] || [ "$pass" -lt "$want" ]; then bad=1; cat "$t.log"; fi
done
exit $bad
