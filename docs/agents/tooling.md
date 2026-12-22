# docs tooling — check-shared, post-install, update, the test harness

The `docs/` folder shape is inherited from upstream powertools, which keeps its tooling there too. These files are the whole kit.

## check-shared.py

The shared-copy invariant guard. Files that exist in multiple mods as byte-identical copies (`alias.js` in 13 mods, `stats-row.js` in two, `chamfer.svg`/`barcode.svg` across pane/status/player, `version.js` in settings/strip) are whitelisted here; the check fails if any copy drifts. Run after every edit that touches a whitelisted file — validate.sh and CI both enforce it. When a shared file legitimately changes, edit the canonical copy and re-copy; never fork a copy silently.

## post-install.py

Installer step referenced by the README: places the theme from this clone, then applies file-editor's four constant-line edits (the tracked exception — file-editor is NOT vendored, it installs from upstream and carries exactly these edits). Each step completes on its own; a string that no longer matches is reported with its effect and the script exits 1. Safe to re-run. `--home` targets a scratch `HERDR_APP_HOME` shape for clean-room testing. Tests: `tests/test_post_install.py`, run by validate.sh.

## update.sh

The release-to-release mover, run by users from a checkout at the release they mean to run: `sh docs/update.sh vX.Y.Z`. Re-pins every tracked piece (22 mods + the layout to the tag, the four leaf mods to the upstream sha baked into the script), runs `pkg.py update` on exactly the pieces it pinned (three-way merge; a bare `update` would move the user's other packages), then re-runs post-install.py. **The upstream sha in it is a release artifact**: when the ports move forward (PORTING.md), bump `UPSTREAM_SHA` in the same change — the script a release ships names the combination that release was tested with. Pieces the user never installed are skipped by name. pkg.py exits 0 even when it refuses, so the script reads its `--json` answer. Tests: `tests/test_update.py`.

## tests/mod-view.mjs

The vm harness every mod test imports. **The trap that has bitten repeatedly: it strips all import lines from mod source before evaluating in the vm.** Any module-level constant, helper or import the mod body uses must be injected through the host/shim object in each test, or the evaluation dies with `ReferenceError`. When a test fails with a missing name that plainly exists in the mod source, this is why — the name never crossed the vm boundary.

Tests run with plain `node --test`; 37 test files depend on the harness's exact relative path, so moving it is a 37-file diff.
