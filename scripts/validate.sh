#!/usr/bin/env bash
# Validate the package: JSON sanity, shared-file invariant, full test battery.
set -u
cd "$(dirname "$0")/.."
fail=0
# Windows names it python, and macOS ships no timeout.
PY=$(command -v python3 || command -v python)
TIMEOUT=$(command -v timeout || command -v gtimeout || true)

echo "== JSON validity"
while IFS= read -r f; do
  "$PY" -c "import json,sys; json.load(open(sys.argv[1], encoding='utf-8'))" "$f" 2>/dev/null || { echo "INVALID: $f"; fail=1; }
done < <(find packages -name "*.json" -not -path "*/node_modules/*")

echo "== shared-file invariant"
"$PY" docs/check-shared.py || fail=1

echo "== installer tests"
"$PY" -B -m unittest discover -s docs/tests -p "test_*.py" || fail=1

echo "== test battery"
pass=0; failed=""
for t in packages/mainframe/mods/*/[!_]*.test.mjs; do
  [ -f "$t" ] || continue
  if ${TIMEOUT:+"$TIMEOUT" 120} node --test "$t" >/dev/null 2>&1; then
    pass=$((pass+1))
  else
    failed="$failed $t"
  fi
done
echo "$pass suites passed"
if [ -n "$failed" ]; then
  echo "FAILED:$failed"
  fail=1
fi

[ "$fail" -eq 0 ] && echo "validate: OK" || echo "validate: FAILED"
exit $fail
