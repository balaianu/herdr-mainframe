# docs tooling — check-shared, the installer, the test harness

The `docs/` folder shape is inherited from upstream powertools, which keeps its tooling there too. These files are the whole kit.

## check-shared.py

The shared-copy invariant guard. Files that exist in multiple mods as byte-identical copies (`alias.js` in 13 mods, `stats-row.js` in two, `chamfer.svg`/`barcode.svg` across pane/status/player, `motion.js`, `quip.js` and `liner.js` where the family's small motions and words are used, `version.js` in settings/strip) are whitelisted here; the check fails if any copy drifts. Run after every edit that touches a whitelisted file — validate.sh and CI both enforce it. When a shared file legitimately changes, edit the canonical copy and re-copy; never fork a copy silently.

## mainframe.py (repository root)

The one installer: `install` (also the update) and `uninstall`, copying `packages/mainframe/` into the home. It records what it wrote in `data/mainframe/install.json`, saves aside anything that differs from that record before replacing or removing it, never replaces a key binding the person chose (each package binding is offered once, recorded in `offered`, so one they change or delete stays theirs), copies bindings from the old Power Tools mod sections the first time, and downloads nothing. `--home` targets a scratch home. Tests: `tests/test_install.py`, run by validate.sh.

## tests/mod-view.mjs

The vm harness every mod test imports. **The trap that has bitten repeatedly: it strips all import lines from mod source before evaluating in the vm.** Any module-level constant, helper or import the mod body uses must be injected through the host/shim object in each test, or the evaluation dies with `ReferenceError`. When a test fails with a missing name that plainly exists in the mod source, this is why — the name never crossed the vm boundary.

Tests run with plain `node --test`; 37 test files depend on the harness's exact relative path, so moving it is a 37-file diff.
