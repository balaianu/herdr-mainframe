# Herdr Mainframe

**Turn [Herdr](https://herdr.dev) into a 2049 mainframe: live machine vitals, agent burn rate and a Winamp-skinnable music deck.**

*A fork-family derivative of [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools) (Apache 2.0, see [NOTICE](NOTICE)); it installs beside upstream without collision.*

![Mainframe](packages/mainframe/preview.png)

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Version](https://img.shields.io/badge/version-0.8.0-green.svg)](CHANGELOG.md)
[![validate](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml/badge.svg)](https://github.com/balaianu/herdr-mainframe/actions/workflows/validate.yml)
[![Buy Me A Coffee](https://img.shields.io/badge/☕-Buy%20Me%20A%20Coffee-yellow)](https://buymeacoffee.com/balaianu)

One person's daily driver, published as is: the tested combination below is what you get, with [no support promise](#support). Listed in the Herdr gallery and on HerdrMods.

## It has a pulse

- **Agent glyphs that move:** bouncing equalizer bars while working, a breathing block when it needs your input, a glint across a finished one.
- **`BURN`:** a 30-minute graph of tokens a minute in the top strip, for this computer's Claude Code and Devin. A rate well past the session's best flashes `NEW PEAK`.
- **`ALL QUIET`:** when the last working agent has been quiet for five seconds, a green line crosses the strip.
- **`NIGHT SHIFT`:** what the `MF·2049` stamp reads from midnight to six.
- **The barcode:** click it and the strip types out CPU, GPU, RAM, disk, temperature, power and uptime, with a word that fits the moment. It also speaks up by itself now and then: when you come back, or when a long shift ends.
- **Motion that means something:** focus slides from pane to pane, digits roll, and a waiting agent sends a pulse to its tab.
- **A few unmarked things:** try the other barcodes, and hold the clock.
- **`SIGNAL LOST`:** a dropped machine keeps its rows, dimmed, under a pulsing badge.

## What's in the window

- **Spaces sidebar** — machines as NODE rows with live CPU/RAM/disk/power/temperature
  per machine, spaces grouped under them, dropped machines keep their rows dimmed with
  a pulsing SIGNAL LOST badge
- **Agent glyphs and activity ticker** — a shape for each agent state, and recent
  token use in the top strip; each has a switch in Settings
- **Agent Usage** — subscription limits, token pace and weekly forecast, in the sidebar
  and as a full dialog (`cmd-shift-u`), for Claude Code, Codex, Copilot,
  Mistral Vibe, OpenCode, Antigravity and Devin
- **Files / Search / Git** — explorer with icons and undo, project-wide search and
  replace (`cmd-shift-f`), commit graph panel with side-by-side diffs
- **Media** — a now-playing strip and overlay for anything MPRIS (Spotify, browsers,
  VLC; Linux), the retro player deck (`cmd-shift-m`: YouTube, Spotify links, local files,
  Winamp skins), and audio/images/video in the Files panel — playback only ever on
  explicit double-click or Enter
- **Issues** — the focused repository's open GitHub issues, grouped by what is ready to
  start, with one click to start an agent on one or copy it. Needs a signed-in `gh`
- **Databases** — browse the space's SQLite, MySQL, MariaDB and PostgreSQL databases
  and run SQL in a pane; every write is shown for review first. Needs a small helper
  you build once, see [Database Explorer](#database-explorer)
- **Quick Actions** — saved project commands (`alt-q`); starts empty, yours to fill
- **Mainframe Settings** — feature switches (machine sensors, container discovery),
  external apps, usage prices and models, tab bar labels
- **The look** — Iosevka Term SS08 terminals, IBM Plex Mono chrome (both fonts ship
  inside the package, nothing to install), warm-gray phosphor text on deep
  green-black, amber accents, square HUD corners, the MF-2049 status strip

## Requirements

| Requirement | Why | Notes |
|---|---|---|
| Herdr app **0.1.21+** | the mods are built against its API | tested with app 0.1.21 / hc 0.1.23; Herdr is pre-1.0, so newer versions may drift, see the [support note](#support) |
| Linux | the supported platform | see the support matrix for macOS / Windows |
| Python 3.8+ and `git` | the installer script | not needed if your agent does the install |
| Node.js **22.13+** on the app's `PATH` | usage tracking and the activity ticker | without it those two stay dark, everything else works |
| [ripgrep](https://github.com/BurntSushi/ripgrep) (`rg`) | Search panel and Go to File | without it those two say it is missing |
| Poppler or MuPDF, LibreOffice, ImageMagick | the editor's PDF, Office and image previews, all optional | without them it offers an external opener or shows less |
| Python 3.9+ and a Chromium-family browser | the editor's HTML snapshot preview | optional |
| `gh`, `glab` (signed in) | Issues, and the Git panel's pull and merge requests | optional |
| `mpv`, `yt-dlp`, `ffplay`/`ffmpeg` | media features only, all optional | soft degradation without them, see below |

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

Everything is in this repository: all the mods, the layout, the theme, the fonts
and the key bindings. Nothing else to install first.

**Ask your agent**, the Herdr way:

> Add the layout from https://github.com/balaianu/herdr-mainframe/tree/main/packages/mainframe

**Or run the installer**, which takes seconds and no agent:

```sh
git clone --depth 1 https://github.com/balaianu/herdr-mainframe ~/dev/herdr-mainframe
python3 ~/dev/herdr-mainframe/mainframe.py install
```

Then `ctrl-shift-l` or `layout.switch` to **mainframe**.

The installer only copies files. It never replaces a key binding you chose, and
anything of yours that it would overwrite is saved under
`data/mainframe/backup/` in your Herdr home first.

## Update

```sh
git -C ~/dev/herdr-mainframe pull
python3 ~/dev/herdr-mainframe/mainframe.py install
```

To hold or return to a release (0.5.0 or later), fetch its tag and install:
`git -C ~/dev/herdr-mainframe fetch --depth 1 origin tag vX.Y.Z && git -C ~/dev/herdr-mainframe checkout vX.Y.Z`.

**Coming from 0.4.** Run the two install commands above. The editor, link
handler, go-to-file and back/forward mods now ship here as `mainframe-*`, the
bindings you had for them are copied over, and the editor and go-to-file start with an empty
history. The first update also saves every 0.4 piece that changed under
`data/mainframe/backup/`, whether or not you edited it. Your Power Tools copies are left alone: remove them if nothing else of
yours uses them, and don't use `pkg.py remove` on Mainframe pieces any more.

## Uninstall

```sh
python3 ~/dev/herdr-mainframe/mainframe.py uninstall
```

It removes what it installed and restores the key bindings it moved. It does not
bring back copies of Mainframe mods you had before installing; those stay under
`data/mainframe/backup/`. Switch to
another layout with `ctrl-shift-l`. If your agent did the install, run the
installer's `install` once first so it knows what is there. Left for you:

- your data under `data/` (the quick-actions library is `data/quick-actions.json`)
- the scan caches at `~/.cache/herdr-agent-usage` on machines you linked
- the Claude Code `statusLine` entry and the udev rule, if you added them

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

## Database Explorer

The panel runs its queries through `herdr-db`, a small Go program in this repository.
The installer doesn't build it. With Go 1.26 or newer:

```sh
cd packages/mainframe/helper/database
go build -o ~/.local/bin/herdr-db .
```

The build downloads its database drivers. `herdr-db` must be on the app's `PATH`.
Without it the panel says so and everything else works. Passwords go to the system
keyring. Both this and Issues have a switch in Mainframe Settings → Features.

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
- `mainframe.py`: install, update and uninstall
- `docs/network.md`: what runs where, and what goes over the network
- `docs/check-shared.py` — the shared-file invariant guard; run after any edit
- `PORTING.md` — provenance ledger: what descends from what, to which upstream commit
- `LICENSE`, `NOTICE` — Apache 2.0, attribution chain
