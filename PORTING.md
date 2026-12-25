# Porting ledger

Each forked mod descends from an upstream Power Tools package. This file is the
record of what was ported, when, and up to which upstream commit. The upstream
reference clone can live anywhere on the porter's machine — clone
https://github.com/stefanoginella/herdr-powertools and substitute its path
for `<upstream>` below.

**Baseline: upstream commit `6ab0184` (2026-12-25). All ports current to this commit.**

| mainframe mod | upstream source | relationship | notes |
|---|---|---|---|
| mainframe-spaces-sidebar | packages/spaces-sidebar | heavy fork | structure/typography/geometry rewrite; NODE rows, SIGNAL LOST badges |
| mainframe-machine-stats | packages/machine-stats | light fork | stats-row.js display edits only — MUST stay in sync with sidebar copy |
| mainframe-agent-usage | packages/agent-usage | medium fork | visual + settings wiring; Devin CLI agent (collector, registry, daily window, `devin.svg`, `devin.test.mjs`) is ours, carry it across upstream ports; usage panel copies are canonical HERE |
| mainframe-file-explorer | packages/file-explorer | medium fork | visual |
| mainframe-git-diff | packages/git-diff | light fork | visual |
| mainframe-git-panel | packages/git-panel | medium fork | visual |
| mainframe-hide-names | packages/hide-names | light fork | visual |
| mainframe-mark-agents-unread | packages/mark-agents-unread | medium fork | visual |
| mainframe-pane-menu | packages/pane-menu | light fork | visual; powertools' Equalize panes preserved |
| mainframe-project-search | packages/project-search | light fork | visual |
| mainframe-quick-actions | packages/quick-actions | light fork | visual + action tabs move to last position (local patch) |
| mainframe-side-names | packages/hide-names (nested) | light fork | visual |
| mainframe-tabs-names | packages/hide-names (nested) | light fork | visual; editor/git toggle commands |
| mainframe-toast-names | packages/hide-names (nested) | light fork | visual |
| mainframe-issues | packages/issues | light fork | prefix, `ISSUES // NN` header, 2 px corners, mono issue numbers |
| mainframe-database-explorer | packages/database-explorer | light fork | prefix, `DATABASE // name` header, 2 px corners; helper source in `packages/mainframe/helper/database` |
| mainframe-settings | packages/powertools-settings | medium fork | detection probes + shared keys repointed; usage panels synced from mainframe-agent-usage |
| mainframe-menu, mainframe-pane, mainframe-status, mainframe-strip | — | original | born in mainframe, no upstream |

## The editor family

Vendored from Power Tools so the package installs on its own. All four are current
to `6ab0184` (no code change since `8af8a82`; go-to-file and back-and-forward none since `4121537`):

| mainframe mod | upstream source | relationship |
|---|---|---|
| mainframe-file-editor | packages/file-editor | renamed, plus four wiring constants |
| mainframe-editor-links | packages/file-editor (nested) | renamed |
| mainframe-go-to-file | packages/go-to-file | renamed |
| mainframe-back-and-forward | packages/back-and-forward | renamed |

The rename is mechanical: every `file-editor`, `editor-links`, `go-to-file` and
`back-and-forward` name takes the `mainframe-` prefix, in these mods, the family
mods that call them, the layout and the keys. The four constants in the editor
point at `mainframe-git-diff` (`DIFF`, `DIFF_OPEN`), `mainframe-project-search`
(`SEARCH`, `ASK`) and `mainframe-file-explorer` (`content.mod` and the reveal
channel). The `file-explorer.folder` channel, which answers Copy Relative Path,
is `mainframe-file-explorer.folder` in the editor and in the Files panel.
`sh.js` is the family's shared copy. Local test changes: the diff-pane test expects the family's name, the
upstream README screenshot test is dropped, the copy-path tests load the
family's Files panel, and the remote listing tests are
skipped without ripgrep.

## Port ledger: `8af8a82` to `6ab0184`

**port**: upstream's change is in. **absorb**: taken into something of ours. **skip**: not taken.

| Upstream commits | Area | Choice | Notes |
|---|---|---|---|
| 946dd7a 6166ddc abf73c8 | machine-stats | port | `stats-row.js` in both mods, `parse.js` copy in the strip too |
| b066c84 | mark-agents-unread, spaces-sidebar | port | |
| d4a20e0 | spaces-sidebar | port | |
| 16126ab 0ba28e8 37d18c5 88e658e 6a00d89 | git-panel | port | `docs/tests/writers.mjs` points at `mainframe-git-panel` |
| fc7c81f | file-explorer | port | the media routing and the autoplay invariant are untouched |
| 91625c5 540e07a e0c8998 c0cb0e1 e9c51fd a835452 19fcfc6 180b812 2037790 38aab85 | agent-usage, settings panels | port | Devin re-added beside Mistral Vibe at each rewritten point; positional readings take `mistral`, then `devin`; `OWN_HISTORY` holds `agy`, `devin` and `mistral`; the failed-check hint also names Devin CLI |
| 9609aed | issues | port | upstream's new list layout, with 2 px corners and mono issue numbers; the menu's request channel is `mainframe-issues.request` |
| 836fab2 | holiday-goodies, tabs-names, settings | skip | full-color seasonal pictures over the agents' icons do not fit this look; a mod of its own, so it can be taken later. `goodie.js`, `birthday.js` and their settings rows are left out with it |
| 9d01697 09607f1 9d5f67d ddce398 5a66c99 4aa147b db6304e 48793f1 6ab0184 | upstream docs, triage tooling, funding | skip | nothing the package ships |

## Port ledger: `4121537` to `8af8a82`

| Upstream commits | Area | Choice | Notes |
|---|---|---|---|
| 53e0ae9 c821719 2b4ec19 9211d29 6c21a68 | file-editor, editor-links | port | re-vendored; includes the preview asset and decoder restrictions |
| c821719 | file-explorer | port | by hand: the Files panel publishes its folder |
| 980caec 304c7c7 1774362 f965a2f 09e7630 1453adf e50feee | git-panel | port | GitLab, forks, branch actions |
| 355d7cf d9b6b39 7e81971 8d870b7 991618a 7532bdf 55c2f07 | agent-usage | port | Devin re-added at each rewritten point; its daily window is still chosen by `windowMs > DAY_MS` |
| 49f3d9b | agent-usage | absorb | upstream's fix replaces our local never-lower patch |
| 630d11a | quick-actions | port | the tab-position patch is untouched |
| b18642e | machine-stats | port | `parse.js` copy in the strip too |
| 484187f 24e9585 fb6929d | hide-names, tabs-names | port | |
| 04b58c2 e700079 a40da63 fb6929d ec8cac7 dc5d913 6e9dc99 95bd9ac | spaces-sidebar | port | see the count column below |
| edada08 d0f1ed5 04b58c2 a40da63 ec8cac7 | mark-agents-unread | port | row drawing moved to `agent-row.js`, which now carries the family look |
| 4201bca | go-to, mark-agents-unread | absorb | only `attention.js`, which next-attention needs; the `go-to` package is not carried |
| cade933 | docs | skip | upstream renames Mark Agents Unread to Agents Sidebar in docs only |
| 49776ac 7621c31 c10773e 3f17702 | issues | port | vendored at `8af8a82` |
| 5b698f5 72eafa9 28dbce3 | database-explorer | port | vendored at `8af8a82`, with its Go helper |
| dd94efd | spotify-mini | skip | mainframe-now-playing is our own MPRIS client, not a port |
| 439b42b 687d63e 08d7778 42748ed 0bf203f d75cd57 4563d5a 141b506 7c4a864 21158c6 37b3e63 e744abf d52bc39 a84ac5f fcb5158 8af8a82 | upstream docs, screenshots, CI, triage tooling | skip | nothing the package ships |

### Deliberate divergences to keep

- **Agent count beside the mark, not on it.** Upstream sets the count as a badge on a space's mark. A badge there covers the mark that identifies the row in this look, and custom icons made labels drift. Every row has one 18 px mark slot, then a count and glyph column of one width (`statusWidth()`), with or without agents. The upstream badge tests are rewritten to assert the column.
- **next-attention is `cmd-alt-a`.** Upstream's `cmd-alt-p` is the player's play/pause here. Check new upstream bindings against `keys.json` before adding them: a JSON merge overwrites silently.
- `agent-row.js`, `agent-menu.js` and `tasks.js` carry family styling and must stay identical across the two sidebar mods (`check-shared.py`).
- `agents.test.mjs` supplies stand-ins for the glyph helpers.

### Settings hunks travel with their feature

`powertools-settings` changes are ported in the same change as the feature they serve, by hand where a hunk also names a feature not yet carried. Hunks left without a feature are reviewed at the end of a sync. Merging them wholesale offers switches for mods that are not there.

The two hide-names tests for the Issues block were skipped until the layout gained that block; they run now.

## Port-forward ritual (monthly or after upstream movement)

1. `git -C <upstream> fetch && git -C <upstream> log <baseline>..HEAD` — read what moved
2. Per commit touching a forked package: skip / port / absorb — record choice here
3. After any port: `python3 docs/check-shared.py`, `herdr-app check` per touched mod
4. Update the baseline commit above

## Media mods (2026-12-17)

Three further upstreams joined the family. Full lineage is in the repo NOTICE;
this section is the porting record. Each mod was built and verified in a live
installation first, then ported here mechanically.

| mainframe mod | upstream source | relationship | notes |
|---|---|---|---|
| mainframe-now-playing | powertools spotify-mini (concept only) | original | Linux-native MPRIS client over busctl — NOT a port: spotify-mini's core is macOS osascript, none of it carries. Interaction patterns (marquee, geometry, layout.resize) adapted; transport is synchronous send-then-reread. The 4 transport glyphs are copied from spotify-mini (Apache-2.0, in-family). Fills the `spotify-status` layout block inherited from the powertools clone — the block id intentionally keeps the inherited name (clicks state keys off it). Feature key renamed `spotify_mini` → `now_playing` with legacy fallback reads in settings/feature-blocks/hide-names. Linux-gated: no macOS/Windows MPRIS; a macOS port would be a separate mod. |
| mainframe-player | github.com/dogebonker/herdr-player @ 5c437715 (MIT) | heavy fork | namespaced (herdr-player→mainframe-player, herdr-spotify→mainframe-spotify incl. hc terminal names), cache platform-branched (macOS ~/Library/Caches, else ~/.cache), capability probes mpv/yt-dlp/spotify_player with soft degradation, theme-driven chrome (mf.js, chamfer.svg/barcode.svg shared copies), brew→apt/cargo install guidance, magic-byte content sniffing before ffmpeg, pledit colour sanitization, data in data/mainframe-player not the mod folder. Deps documented in RECIPE. Windows unsupported in docs (mpv IPC uses unix sockets); not gated in code — capability failure is the degradation path. Hard-won platform fact, applies to all mod work: a click’s cx EXPIRES when the handler returns — fire-and-forget async in click handlers silently never runs; act() must await fn(cx) and control() must wrap async work in cx.spawn. yt-dlp resolution prefers ~/.local/bin over PATH (distro packages go stale → YouTube 403s), with --js-runtimes node and retries. Window-end contract changed from upstream (which ended mpv on ANY window close): only the deliberate x gesture ends the music — see the deck/strip integration section. |
| mainframe-file-explorer media | github.com/ondrapopik/herdr-files-plus @ 21e77c47 (Apache-2.0) | capability transplant | media.js copied near-wholesale BY DESIGN — keep it that way: future upstream syncs must stay trivial diffs. Dormant slices (diagram/PDF/transfer) never execute here; their helpers are not shipped. Enumerated patches: namespaced data paths, xdg-open Linux branches, brew→apt messages, autoplay invariant interception in main.js, magic-byte/ffmpeg hardening, sweepCache wired. NOT PORTED (future slices): markdown preview, mermaid/bpmn diagrams, PDF preview+export, transfer queue, find-in-file, files-plus search.js. |
| mainframe-image-viewer | same files-plus commit (image-viewer-plus) | light fork | wholesale copy + namespaced data dir + attribution header. Pixel size via `file` on Linux — dimensions are the LAST WxH in output (density matches first; regression-tested). |

### The autoplay invariant (family rule since 2026-12-17)

Playback NEVER starts as a selection side effect. In the file explorer,
single-click selects — always. Audio, video and images open only on explicit
double-click or Enter. This deliberately diverges from files-plus upstream
(where a single click on audio starts playback) and must be re-applied at
every upstream sync: the enforcement points are `release()` and the Enter-key
routing in mainframe-file-explorer/main.js, both marked with comments.

### Media keys (in packages/mainframe/keys.json)

ctrl-cmd-m/p/left/right/up/down → mainframe-now-playing (overlay, toggle,
previous/next, volume). cmd-shift-m, cmd-alt-p/n → mainframe-player.
ctrl-cmd-l (spotify-mini.like) intentionally dropped — MPRIS has no Like.

### The version constant (2026-12-17)

`version.js` exports `MF_VERSION` — the package's only runtime version truth,
since installed copies are not git repos. Shared copy: canonical in
mainframe-settings, copied to every mod that shows it (currently
mainframe-strip). Shown in the settings nav footer and the barcode readout's
LOCAL line. **Bump ritual: version.js, CHANGELOG.md and the README badge move
together in the dedicated bump commit** — version.test.mjs fails the battery
if the constant diverges from the CHANGELOG's newest entry.

### Deck/strip integration (2026-12-17)

With mpv-mpris installed, the deck's mpv appears on the MPRIS bus like any
player. Two contracts bind the mods:

1. **The socket path is the identity.** `~/.cache/mainframe-player/mpv.sock`
   is written in BOTH mainframe-player/main.js (spawn) and
   mainframe-now-playing/main.js (recognition) — change both together. The
   strip marks a bus player as the deck only when `/proc/<pid>/cmdline` carries
   that exact `--input-ipc-server=` argv element, with the pid taken from the
   busctl listing it already reads. Never match on the bus name alone: the
   first mpv claims `org.mpris.MediaPlayer2.mpv`, later ones take random
   `mpv.instance-*` suffixes, and a user's own mpv must never be treated as
   the deck (regression-tested in deck.test.mjs).
2. **Only x ends the music.** mpv and spotify_player live in herdr-core,
   independent of any window. closeWindow() (the x gesture in both chromes)
   sets the quit flag before closing, and close() ends mpv/spotify only when
   it is set. Minimise, window replacement (reopening over an open deck),
   layout switches and app quits all leave the music running; a reopened deck
   reattaches through the socket — queue, position and volume are mpv's own,
   settings ride in localStorage, and minimise() stashes a non-mpv engine for
   exactly one reopen. Regression-tested in minimize.test.mjs.

Consequences worth knowing: cmd-alt-p/n are dead while the deck is minimised
(the mod is unloaded — nothing consumes the commands), but ctrl-cmd-p/arrows
keep controlling it through the strip, which is always resident. ctrl-cmd-m
deliberately still opens the generic overlay even for the deck's mpv — the
strip click is the smart path, the keys stay literal. Ponytail: when the deck
plays through spotify_player (Premium), that client may own the bus itself —
strip behaviour then is unverified.
