# Herdr Mainframe — working rules

A fork-family derivative of Herdr Power Tools, packaged as one installable
(`packages/mainframe/`). Read `PORTING.md` before touching any forked mod —
it says what descends from what and how ports flow.

## Invariants that bite when broken

- `stats-row.js` exists in both `mainframe-machine-stats` and `mainframe-spaces-sidebar` —
  change both. `python3 docs/check-shared.py` must pass after every edit; it covers all
  whitelisted shared copies.
- Usage settings panels (`usage-*.js`, `settings-*.js`, `model-rules.js`, `subscriptions.js`,
  `usage-icon.js`) are edited ONLY in `mainframe-agent-usage` and copied into
  `mainframe-settings`. Never edit the settings copies. (`alias.js` is NOT in this group —
  it's a shared copy in 13 mods, governed by check-shared.py like the others.)
- Shared-state channels are `mainframe-<mod>.*`. Exceptions inherited from upstream —
  never rename them: `powertools.features`, `names.hidden`, `names.boot`, `space.folders`,
  `space.colors`, `agents.sort`, `agents.unread`, `kanban.panelDialog`, `herdr-mods.disabled`,
  plus herdr/leaf keys (`layout`, `workspace.panels`, `sidebar.width`, `file-editor.shown`,
  `keybinds.showMac`). Data paths follow the same rule: namespaced where upstream used the
  mod name (`data/mainframe-git-diff`), except `data/quick-actions.json` (the person's
  library — renaming orphans real user data) and `.cache/herdr-agent-usage` on fleet hosts.
- Key contexts contain `mod == mainframe-X` expressions — any rename must catch those,
  not just quoted strings.
- The quick-actions tab-position patch (action tabs queue at the end) is deliberate —
  do not lose it in ports.

## Verification

1. `python3 docs/check-shared.py`
2. `herdr-app check` every touched mod — never declare done without it
3. `herdr-app shot` for anything visual; look at the result
4. Clean-room test before publishing: copy `packages/mainframe/` artifacts + leaf deps into a
   scratch `HERDR_APP_HOME` shape, re-run checks, run `docs/post-install.py --home` against it

## Direction of truth

The canonical sources live HERE. The herdr home (`~/.config/herdr-app`) runs copies.
Declared source of truth 2026-12-15: edit in the repo first (or mirror a home edit back
immediately), then copy repo → home. Never edit in the home what belongs to the package
without porting it back — drift is the enemy this repo exists to kill.
