# Herdr Mainframe

**Turn [Herdr](https://herdr.dev) into a 2049 mainframe: live machine vitals, agent burn rate and a Winamp-skinnable music deck.**

*A fork-family derivative of [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools) (Apache 2.0, see [NOTICE](NOTICE)); it installs beside upstream without collision.*

![Mainframe](packages/mainframe/preview.png)

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Version](https://img.shields.io/badge/version-0.4.0-green.svg)](CHANGELOG.md)
[![validate](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml/badge.svg)](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml)
[![Buy Me A Coffee](https://img.shields.io/badge/☕-Buy%20Me%20A%20Coffee-yellow)](https://buymeacoffee.com/balaianu)

One person's daily driver, published as is: the tested combination below is what you get, with [no support promise](#support). Listed in the Herdr gallery and on HerdrMods.

## It has a pulse

- **Agent glyphs that move:** bouncing equalizer bars while working, a breathing block when it needs your input, a glint across a finished one.
- **`BURN`:** a 30-minute graph of tokens a minute in the top strip, for this computer's Claude Code and Devin. A rate well past the session's best flashes `NEW PEAK`.
- **`ALL QUIET`:** when the last working agent has been quiet for five seconds, a green line crosses the strip.
- **`NIGHT SHIFT`:** what the `MF·2049` stamp reads from midnight to six.
- **The barcode:** click it and the strip types out CPU, GPU, RAM, disk, temperature, power and uptime, with a word about the hour.
- **`SIGNAL LOST`:** a dropped machine keeps its rows, dimmed, under a pulsing badge.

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
| [herdr-pkg](https://github.com/manastalukdar/herdr-pkg) | the package manager (`pkg.py` below) | third-party, install it first (commands below); needs Python 3.8+ and `git` |
| Node.js **22.13+** on the app's `PATH` | usage tracking and the activity ticker | without it those two features stay dark, everything else works |
| Linux | the supported platform | see the support matrix for macOS / Windows |
| `mpv`, `yt-dlp`, `ffplay`/`ffmpeg` | media features only, all optional | soft degradation without them — see below |

Install herdr-pkg first, if you don't have it:

```sh
git clone https://github.com/manastalukdar/herdr-pkg
python3 herdr-pkg/scripts/install.py
```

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

**Allow about 25 minutes.** Step 1 fetches files from GitHub one at a time, most of them the file explorer's icons, so it looks stuck while it is still working. Logging in with `gh` or setting `GITHUB_TOKEN` avoids GitHub's anonymous rate limit.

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
move them. Read the release notes, then set `V` to the release you want:

```sh
V=vX.Y.Z
git -C ~/dev/herdr-mainframe fetch --tags &&
  git -C ~/dev/herdr-mainframe checkout "$V" &&
  sh ~/dev/herdr-mainframe/docs/update.sh "$V"
```

`update.sh` re-pins every mainframe piece to the tag and the leaf dependencies
to the upstream commit that release was tested with, runs `pkg.py update`
(three-way: local edits are merged, never overwritten), and re-runs
`post-install.py` so the file-editor wiring and the theme follow. The script
in v0.4.0 and earlier also updates your other tracked packages.

Rolling back is the same shape: set `V` to the previous release.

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

## Privacy and your other machines

**No telemetry, no analytics, no phoning home:** nothing in this package contacts the author. Machine sensors and agent usage do run read-only commands on machines you link, on by default, and usage leaves a scan cache there. [What runs where and what goes over the network](docs/network.md).

## Uninstall

Switch layouts, then remove the pieces with `pkg.py`: [full steps and what stays behind](docs/uninstall.md).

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
- `docs/network.md`, `docs/uninstall.md` — what runs where, and how to remove it
- `docs/check-shared.py` — the shared-file invariant guard; run after any edit
- `PORTING.md` — provenance ledger: what descends from what, to which upstream commit
- `LICENSE`, `NOTICE` — Apache 2.0, attribution chain
