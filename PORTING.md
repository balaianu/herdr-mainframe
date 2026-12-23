# Porting ledger

Each forked mod descends from an upstream Power Tools package. This file is the
record of what was ported, when, and up to which upstream commit. The upstream
reference clone can live anywhere on the porter's machine — clone
https://github.com/stefanoginella/herdr-powertools and substitute its path
for `<upstream>` below.

**Baseline: upstream commit `4121537` (2026-12). All ports current to this commit.**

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
| mainframe-settings | packages/powertools-settings | medium fork | detection probes + shared keys repointed; usage panels synced from mainframe-agent-usage |
| mainframe-menu, mainframe-pane, mainframe-status, mainframe-strip | — | original | born in mainframe, no upstream |

## The editor family

Vendored from Power Tools so the package installs on its own. The editor and
editor-links are at upstream `8af8a82`, the other two at `4121537`:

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
