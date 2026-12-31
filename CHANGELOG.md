# Changelog

## v0.8.1

- Tabs: a new tab opens at the end of the row; to open it beside the current tab as before, switch off "New tabs open last" in Mainframe Settings, Tab Bar

## v0.8.0

- Issues: one line per issue with its open pull requests, a right-click menu, and an agent started on an issue in a new tab or worktree
- Agent Usage: Mistral Vibe, omp's recorded limits, Claude's weekly Fable limit (online check, off by default), and separate limits and history for each Claude account
- Git panel: the commit message picker lists the models each installed program offers now; writers run without tools
- Sidebar: a helper working in another space is listed there; unread marks survive a terminal restore
- Machine stats: every NVIDIA GPU has its own line, and a suspended GPU is left asleep
- Files: git marks stay when an open folder is deleted
- Fixed: Open Features in the Issues panel opens Mainframe Settings

## v0.7.0

- Motion: focus slides between panes, digits roll, changed names settle out of noise, and pane plates warm with the burn rate
- A waiting agent lights its row and sends a pulse along the tab bar to its tab; a commit stamps its hash into the Git panel
- The barcode readout ends with a word that fits the moment, and comes up by itself when you return, when a long shift ends, on a new peak and at mealtimes
- Unmarked: the barcodes in the deck and Now Playing, and the clock when held
- Now Playing and the skin store have square corners like everything else

## v0.6.0

- Security: the editor's HTML browser preview serves only web files from the project, and image previews are limited to safe decoders
- New: an Issues panel for the repository's GitHub issues, and a Database Explorer with its own small helper (Go 1.26 to build)
- The editor previews Office files and whole HTML pages; file tabs can copy full and relative paths
- Sidebar: agents can sit under their spaces, with their task lists; custom colors and icons; jump to the next agent that needs you
- Git panel: GitLab merge requests, pipelines and releases, fork repositories, clearer branch deletion
- Agent Usage: one row per subscription, forecast hours you can set, and steadier readings

## v0.5.0

- Self-contained: the editor, link handler, go-to-file and back/forward ship in the package as `mainframe-*` mods, so nothing else needs installing
- One installer, `mainframe.py`, installs, updates and uninstalls in seconds by copying files; it keeps your own key bindings and saves your edits aside. It replaces `post-install.py`, `update.sh` and the need for herdr-pkg
- Or ask your agent to add the layout from the repository folder, as for any shared Herdr layout
- README: screenshot first, the personality up front, network and remote-machine detail moved to `docs/network.md`

## v0.4.0

- Installs are pinned: the README reproduces exactly the tested combination — mainframe at the release tag, leaf dependencies at the tested upstream commit — and plain `pkg.py update` no longer drifts it
- `docs/update.sh`: the release-to-release mover — re-pins every piece, three-way-updates, re-wires; rolling back is the same shape
- post-install hardened: the theme lands first and from the clone, each file-editor constant is wired independently, and a constant upstream drifted out from under us costs exactly its one feature — named in the output — never the install
- README production pass: requirements and per-OS support matrix, upgrading, uninstall, what runs on machines you link, what goes over the network (nothing to us — there is no endpoint of ours), honest support note

## v0.3.2

- The package documents itself: a note per mod in `docs/agents/` — what it is, where its state lives, the behavior to preserve — mirroring upstream's culture

## v0.3.1

- The mainframe knows its own version: in the barcode-click readout and the Mainframe Settings footer

## v0.3.0

- Now Playing: an MPRIS strip in the status row — transport, volume, art, player switching — whatever plays, browsers included (Linux)
- The deck: a retro music player — YouTube, Spotify links, local files, real Winamp skins from the built-in store; minimise keeps the music, the strip reopens it
- Files media bar: audio in the panel, video in the system player, images in the viewer — playback only ever on explicit double-click or Enter

## v0.2.0

- Preview image refreshed: the showcase now shows the glyphs, the ticker and the git panel
- Windows: Devin usage and the barcode readout work natively
- Pane power-on scan, a morph between agent states, and a word about the hour in the barcode readout
- Small touches: all-quiet sweep, new-peak flash, night-shift stamp and a local machine readout behind the barcode
- Agent glyphs: a shape for each agent state in the agents list, pane headers and spaces (Mainframe Settings → Features)
- Activity ticker: Claude Code and Devin tokens over the last 30 minutes in the top strip; click for Agent Usage
- Agent Usage tracks Devin CLI: daily and weekly quota, requests, tokens, projects and sessions

## v0.1.0

Initial release.

- 19 `mainframe-*` mods — 15 forked from Herdr Power Tools (baseline commit `4121537`), 4 original
- `mainframe` layout and theme: phosphor-on-black mainframe aesthetic, Iosevka Term SS08 + IBM Plex Mono fonts (OFL, bundled)
- Curated keybindings, merged non-destructively at install
- `docs/post-install.py` — wires file-editor's integration constants, installs the theme (GitHub-first with clone fallback)
- `docs/check-shared.py` — shared-file invariant guard
- 55 upstream-derived test suites, adapted and passing
- RECIPE.md behavioral spec, PORTING.md provenance ledger
