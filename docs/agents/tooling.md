# docs tooling — check-shared, post-install, the test harness

The `docs/` folder shape is inherited from upstream powertools, which keeps its tooling there too. These three files are the whole kit.

## check-shared.py

The shared-copy invariant guard. Files that exist in multiple mods as byte-identical copies (`alias.js` in 13 mods, `stats-row.js` in two, `chamfer.svg`/`barcode.svg` across pane/status/player, `version.js` in settings/strip/player) are whitelisted here; the check fails if any copy drifts. Run after every edit that touches a whitelisted file — validate.sh and CI both enforce it. When a shared file legitimately changes, edit the canonical copy and re-copy; never fork a copy silently.

## post-install.py

Installer wiring referenced by the README: applies file-editor's four constant-line edits (the tracked exception — file-editor is NOT vendored, it installs from upstream and carries exactly these edits) and downloads the theme. Idempotent by design; safe to re-run. `--home` targets a scratch `HERDR_APP_HOME` shape for clean-room testing.

## tests/mod-view.mjs

The vm harness every mod test imports. **The trap that has bitten repeatedly: it strips all import lines from mod source before evaluating in the vm.** Any module-level constant, helper or import the mod body uses must be injected through the host/shim object in each test, or the evaluation dies with `ReferenceError`. When a test fails with a missing name that plainly exists in the mod source, this is why — the name never crossed the vm boundary.

Tests run with plain `node --test`; 37 test files depend on the harness's exact relative path, so moving it is a 37-file diff.
