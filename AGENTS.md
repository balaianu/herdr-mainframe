# Herdr Mainframe — working rules

A fork-family derivative of Herdr Power Tools, packaged as one installable
(`packages/mainframe/`). Read `PORTING.md` before touching any forked mod —
it says what descends from what and how ports flow.

## The mods

**Before changing a mod, or saying how it works, read its notes in full.** They live in
`docs/agents/` — inherited culture from upstream powertools. Each says what the mod is, what
each of its files does, where its state lives, and the behavior to preserve. Forked mods
document only the delta and point at the upstream note (in the reference clone) for shared
behavior. **Keep the notes true**: a change to what a mod does, where its state lives, or
something under its "Behavior to preserve" goes into its notes in the same change. A new mod
gets a file and a row here.

| Mod | What it is | Notes |
|---|---|---|
| `mainframe-strip` | The HUD strips: where you are, what just happened, the activity ticker, the machine readout behind the barcode | `docs/agents/mainframe-strip.md` |
| `mainframe-menu` | Context menus for pane/tab/space/global targets, keyboard-first | `docs/agents/mainframe-menu.md` |
| `mainframe-pane` | The pane header: index plate, program in caps, path readout, status lamp, agent glyphs | `docs/agents/mainframe-pane.md` |
| `mainframe-status` | The status-bar HUD: input-needed pulse, clickable agent tallies, clock | `docs/agents/mainframe-status.md` |
| `mainframe-player` | The deck: a retro music window — YouTube, Spotify links and local files through mpv, `.wsz`-skinnable | `docs/agents/mainframe-player.md` |
| `mainframe-now-playing` | The MPRIS now-playing strip and player for the status row — Spotify desktop, browsers, VLC, the deck itself | `docs/agents/mainframe-now-playing.md` |
| `mainframe-issues` | The open GitHub issues of the focused repository, in the right panel | `docs/agents/mainframe-issues.md` |
| `mainframe-database-explorer` | Local databases in the right panel and a query pane; its Go helper | `docs/agents/mainframe-database-explorer.md` |
| `mainframe-image-viewer` | One image file fit or zoomed, opened by the Files panel | `docs/agents/mainframe-image-viewer.md` |
| `mainframe-file-editor` | The editor pane beside the terminals | `docs/agents/mainframe-file-editor.md` |
| `mainframe-editor-links` | Opens file paths clicked in a terminal in the editor | `docs/agents/mainframe-editor-links.md` |
| `mainframe-go-to-file` | Open a file of the project by part of its name | `docs/agents/mainframe-go-to-file.md` |
| `mainframe-back-and-forward` | Back and forward through where you were | `docs/agents/mainframe-back-and-forward.md` |
| `mainframe-spaces-sidebar` | The spaces sidebar: NODE rows, SIGNAL LOST badges, machine stats rows | `docs/agents/mainframe-spaces-sidebar.md` |
| `mainframe-machine-stats` | CPU/GPU/RAM/disk/power/temperature collection feeding the sidebar | `docs/agents/mainframe-machine-stats.md` |
| `mainframe-agent-usage` | AI agent limits and usage — dialog, settings, sidebar widget; the Devin CLI collector is ours | `docs/agents/mainframe-agent-usage.md` |
| `mainframe-file-explorer` | The Files panel plus the media transplant: audio bar, video, image routing — autoplay never as a side effect | `docs/agents/mainframe-file-explorer.md` |
| `mainframe-git-diff` | The diff pane opened by the Git panel | `docs/agents/mainframe-git-diff.md` |
| `mainframe-git-panel` | The Git panel, in the place of Herdr's `changes` | `docs/agents/mainframe-git-panel.md` |
| `mainframe-hide-names` | Stealth mode: made-up names everywhere while `names.hidden` is set | `docs/agents/mainframe-hide-names.md` |
| `mainframe-side-names`, `mainframe-tabs-names`, `mainframe-toast-names` | Hide-Names coverage for sidebar, tab bar and toasts | `docs/agents/mainframe-hide-names.md`, `docs/agents/mainframe-side-names.md`, `docs/agents/mainframe-tabs-names.md`, `docs/agents/mainframe-toast-names.md` |
| `mainframe-mark-agents-unread` | The agents list where an idle agent can be marked unread | `docs/agents/mainframe-mark-agents-unread.md` |
| `mainframe-pane-menu` | The terminal right-click menu with Equalize panes | `docs/agents/mainframe-pane-menu.md` |
| `mainframe-project-search` | Search and replace in every file of the project | `docs/agents/mainframe-project-search.md` |
| `mainframe-quick-actions` | The quick-actions launcher; action tabs queue last (deliberate patch) | `docs/agents/mainframe-quick-actions.md` |
| `mainframe-settings` | The preferences dialog: features, probes, media dependency rows, the version footer | `docs/agents/mainframe-settings.md` |

The docs tooling — `check-shared.py`, the installer tests, the test harness and its
import-stripping trap — is documented in `docs/agents/tooling.md`.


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
  plus herdr's own keys (`layout`, `workspace.panels`, `sidebar.width`,
  `keybinds.showMac`), and `database.connection`, `database.shown`, `agents.helpersFolded`. Data paths follow the same rule: namespaced where upstream used the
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
4. Clean-room test before publishing: `python3 mainframe.py install --home <scratch home>`,
   then start the app on that home and switch to the layout.

## Direction of truth

The canonical sources live HERE. The herdr home (`~/.config/herdr-app`) runs copies.
Declared source of truth 2026-12-15: edit in the repo first (or mirror a home edit back
immediately), then copy repo → home. Never edit in the home what belongs to the package
without porting it back — drift is the enemy this repo exists to kill.
