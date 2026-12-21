# Herdr Mainframe

A complete, opinionated workspace for [Herdr](https://herdr.dev): phosphor-on-black
mainframe aesthetics over a full power-tool set — fleet-aware sidebar with per-machine
sensors, agent usage tracking, git panel and diff review, file explorer, project
search, quick actions, and a settings dialog, all in one coherent visual system.

Mainframe is a fork-family derivative of
[Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools)
(Apache 2.0 — see NOTICE), restructured so every customized mod lives in the
`mainframe-*` namespace: upstream packages can be installed beside it without
collision, and upstream improvements are ported forward deliberately (see
[PORTING.md](PORTING.md)).

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Version](https://img.shields.io/badge/version-0.4.0-green.svg)](CHANGELOG.md)
[![validate](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml/badge.svg)](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml)
[![Buy Me A Coffee](https://img.shields.io/badge/☕-Buy%20Me%20A%20Coffee-yellow)](https://buymeacoffee.com/balaianu)

![Mainframe](packages/mainframe/preview.png)

## What's in the window

- **Spaces sidebar** — machines as NODE rows with live CPU/RAM/disk/power/temperature
  per machine, spaces grouped under them, dropped machines keep their rows dimmed with
  a pulsing SIGNAL LOST badge
- **Agent glyphs and activity ticker** — a shape for each agent state, and recent
  token use in the top strip; each has a switch in Settings
- **Agent Usage** — subscription limits, token pace and weekly forecast, in the sidebar
  and as a full dialog (`cmd-shift-u`), for Claude Code, Codex, Copilot, OpenCode,
  Antigravity and Devin
- **Files / Search / Git** — explorer with icons and undo, project-wide search and
  replace (`cmd-shift-f`), commit graph panel with side-by-side diffs
- **Media** — a now-playing strip and overlay for anything MPRIS (Spotify, browsers,
  VLC; Linux), the retro player deck (`cmd-shift-m`: YouTube, Spotify links, local files,
  Winamp skins), and audio/images/video in the Files panel — playback only ever on
  explicit double-click or Enter
- **Quick Actions** — saved project commands (`alt-q`); starts empty, yours to fill
- **Mainframe Settings** — feature switches (machine sensors, container discovery),
  external apps, usage prices and models, tab bar labels
- **The look** — Iosevka Term SS08 terminals, IBM Plex Mono chrome (both fonts ship
  inside the package, nothing to install), warm-gray phosphor text on deep
  green-black, amber accents, square HUD corners, the MF-2049 status strip

## Requirements

| Requirement | Why | Notes |
|---|---|---|
| Herdr app **0.1.21+** | the mods are built against its API | tested with app 0.1.21 / hc 0.1.23; Herdr is pre-1.0, so newer versions may drift — see the support note below |
| [herdr-pkg](https://github.com/manastalukdar/herdr-pkg) | the package manager (`pkg.py` below) | third-party, install it first |
| Node.js **22.13+** on the app's `PATH` | usage tracking and the activity ticker | without it those two features stay dark, everything else works |
| Linux | the supported platform | see the support matrix for macOS / Windows |
| `mpv`, `yt-dlp`, `ffplay`/`ffmpeg` | media features only, all optional | soft degradation without them — see below |

## Support matrix

| Platform | Status |
|---|---|
| Linux | **Supported** — developed and tested here (Debian-family, GNOME) |
| macOS | **Experimental** — the code carries macOS branches, but no release has ever been run on one; treat media as unavailable |
| Windows | **Unsupported for the media mods** (MPRIS is Linux-only; the player assumes POSIX); everything else is **unverified** — there is no Windows install path in this README, the commands below are bash/python3 |

Key bindings are Linux-shaped (`cmd-` in the file means the platform's primary
modifier) and untested outside the author's setup; they merge non-destructively
— keys you already bound stay yours.

## Install

Everything is **pinned**: the install below reproduces exactly the tested
combination, and plain `pkg.py update` will not drift it. Checkout the release
tag before running anything — the theme installs from the clone, so the clone
must be the release you mean to run.

```sh
P=~/.config/herdr-app/mods/pkg/pkg.py
V=v0.4.0

# 0. clone this repo at the release — post-install.py, update.sh and the theme ship in it
git clone https://github.com/balaianu/herdr-mainframe ~/dev/herdr-mainframe
git -C ~/dev/herdr-mainframe checkout $V

# 1. mainframe itself — 22 mods, the layout, the keys, pinned to the release
python3 $P install balaianu/herdr-mainframe/packages/mainframe --ref $V --yes

# 2. leaf dependencies from upstream Power Tools (unedited, pinned to the tested commit;
#    editor-links rides along inside file-editor's package)
for p in file-editor go-to-file back-and-forward; do
  python3 $P install stefanoginella/herdr-powertools/packages/$p --ref 4121537c5b59a4ec02b8a81826afa686c9388a47 --yes
done

# 3. post-install: places the theme and wires file-editor's four integration constants
python3 ~/dev/herdr-mainframe/docs/post-install.py
```

Then `ctrl-shift-l` or `layout.switch` to **mainframe**.

`post-install.py` never fails the install over wiring: the theme lands first,
then each constant that still matches upstream is wired and each that no longer
does is reported by name, with the feature it costs. Exit 1 means "incomplete,
read the NOT lines" — everything that could be done was.

## Upgrading

Releases are deliberate: your pins hold you on the tested combination until you
move them. To move, fetch the new release and run the updater from it:

```sh
git -C ~/dev/herdr-mainframe fetch --tags
git -C ~/dev/herdr-mainframe checkout v0.5.0   # the release you read the notes for
sh ~/dev/herdr-mainframe/docs/update.sh v0.5.0
```

`update.sh` re-pins every mainframe piece to the tag and the leaf dependencies
to the upstream commit that release was tested with, runs `pkg.py update`
(three-way: local edits are merged, never overwritten), and re-runs
`post-install.py` so the file-editor wiring and the theme follow.

Rolling back is the same shape: check out the previous tag and run its
`update.sh` with that tag.

## Optional media dependencies

All media features degrade softly — the player and strip simply stay out of the
way when a piece is missing. Mainframe Settings → Features → Media player shows
what is present and what is missing.

- **`mpv`** — the playback engine. Distro packages are fine.
- **`yt-dlp`** — YouTube playback. **Prefer the binary at `~/.local/bin/yt-dlp`**
  over distro packages: they go stale quickly and a stale yt-dlp is the classic
  cause of YouTube 403s. The official binary self-updates with `yt-dlp -U`.
- **`mpv-mpris`** — the mpv MPRIS plugin, so the deck appears in the now-playing
  strip next to your other players. Without it playback still works; the strip
  just can't see it.
- **`ffplay`/`ffmpeg`** — the Files panel audio bar.
- **`spotify_player`** — *advanced tier*: Spotify Connect playback inside the deck.
  Needs a Rust toolchain build (`cargo install spotify_player`, with
  `libasound2-dev libdbus-1-dev cmake` on Debian), your **own** Spotify developer
  application with the exact redirect URI `http://127.0.0.1:8989/login`, and a
  **Premium** account — free accounts silently fall back to YouTube matching.
  Skip this unless you want the project of it.

## Claude Code limits

The usage widget reads Claude Code's limits from a small cache that a status line helper writes, so Claude Code needs that `statusLine` entry. In Herdr, open Mainframe Settings → Agent Usage → Subscriptions → Claude Code, copy the JSON and merge its `statusLine` entry into `~/.claude/settings.json`. If you already have a status line, choose **Custom statusline** there to keep your display.

Coming from Power Tools, or wrapping the helper in your own script, check the path: it is now `mods/mainframe-agent-usage/claude-statusline.mjs`. A script that skips a missing helper fails without an error, and the widget keeps showing old figures.

## Optional: honest power readings on Linux

Entirely optional. CPU power counters are root-only by default; without this
udev rule the sidebar power figure shows GPU-only watts and everything else
works regardless. One rule makes them readable:

```sh
echo "ACTION==\"add\", SUBSYSTEM==\"powercap\", KERNEL==\"intel-rapl:0\", RUN+=\"/bin/sh -c 'chmod o+r /sys/class/powercap/intel-rapl:0/energy_uj'\"" | sudo tee /etc/udev/rules.d/99-rapl-readable.rules
sudo chmod o+r /sys/class/powercap/intel-rapl:0/energy_uj
```

## What runs on your other machines

Herdr is a fleet tool: you can link other machines and see their spaces beside
yours. Mainframe leans into that, so read this before linking:

- **Machine sensors** — the sidebar's CPU/RAM/disk/power/temperature rows are
  collected by running small read-only shell commands on each linked machine,
  every few seconds, over Herdr's own channel. Nothing is installed there;
  nothing is written. Machine sensors can be switched off in Mainframe
  Settings → Features.
- **Agent usage** — the usage collector reads the AI tools' own local cache
  files on each linked machine, and leaves a small scan cache of its own at
  `~/.cache/herdr-agent-usage` there. It writes nothing else and touches
  nothing outside the caches it reads.

Both behaviors are inherent to features you can switch off per-machine — but
they run on machines you link by default, so they are disclosed here rather
than discovered by you.

## What goes over the network

There is **no telemetry, no analytics, no phoning home** — nothing in this
package contacts the author or any endpoint of his. What does move:

- **herdr-pkg** — the installer itself talks to the GitHub API, on install and
  update only.
- **Git panel** — the CI failure-review features shell out to the `gh` CLI with
  *your* credentials, only when you use them.
- **Media playback** — YouTube/Spotify traffic is inherent to playing
  YouTube/Spotify. The Winamp skin museum (`api.webamp.org`) is contacted only
  if you browse skins. Album art is fetched with `curl` from the art URL the
  player itself advertises (http/https only, size-capped).
- **Nothing else.** No feature phones out as a side effect of the window being
  open.

## Uninstall

Switch to another layout first (`ctrl-shift-l`). Then:

```sh
P=~/.config/herdr-app/mods/pkg/pkg.py
for m in mainframe-agent-usage mainframe-file-explorer mainframe-git-diff mainframe-git-panel mainframe-hide-names mainframe-image-viewer mainframe-machine-stats mainframe-mark-agents-unread mainframe-menu mainframe-now-playing mainframe-pane mainframe-pane-menu mainframe-player mainframe-project-search mainframe-quick-actions mainframe-settings mainframe-side-names mainframe-spaces-sidebar mainframe-status mainframe-strip mainframe-tabs-names mainframe-toast-names; do
  python3 $P remove "$m"
done
python3 $P remove mainframe --kind layout --force
```

`pkg.py` moves everything to `data/removed/` rather than deleting, unbinds the
keys it bound, and leaves the rest for you to keep or clean:

- `themes/mainframe.json` (delete by hand if unwanted)
- the mods' `data/` directories — your quick-actions library lives at
  `data/quick-actions.json`; rescue it first if you filled it
- the leaf dependencies (`file-editor` and friends), if you only installed them
  for Mainframe — remove them the same way. file-editor's four wiring constants
  become inert once the mainframe mods are gone
- the scan caches at `~/.cache/herdr-agent-usage` on machines you linked
- the Claude Code `statusLine` entry in `~/.claude/settings.json`, if you added
  it (harmless — the helper simply stops being read)
- the udev rule, if you added it

## Support

Published as-is. This is one person's daily-driver setup, shared because it may
be useful — there is **no support promise**: no response-time expectation, no
guarantee of keeping pace with Herdr's pre-1.0 API. Issues and pull requests
are welcome and may well be answered, but the honest expectation to set is
that the tested combination above is what you get. Known-untested paths at
this release: drag-and-drop in the Files panel, the volume slider drag, the
Spotify Premium tier end-to-end on a fresh machine, and everything macOS/Windows
per the matrix.

## Repository layout

- `packages/mainframe/` — the installable package (mods, layout, theme, keys, recipe)
- `docs/post-install.py` — theme placement + file-editor wiring, safe to re-run
- `docs/update.sh` — the release-to-release mover
- `docs/check-shared.py` — the shared-file invariant guard; run after any edit
- `PORTING.md` — provenance ledger: what descends from what, to which upstream commit
- `LICENSE`, `NOTICE` — Apache 2.0, attribution chain
