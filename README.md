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
[![Version](https://img.shields.io/badge/version-0.3.2-green.svg)](CHANGELOG.md)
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
- **The look** — Iosevka Term SS08 terminals, IBM Plex Mono chrome, warm-gray phosphor
  text on deep green-black, amber accents, square HUD corners, the MF-2049 status strip

## Install

Requires Herdr app **0.1.21+** (the mods are built against its API) and
[herdr-pkg](https://github.com/manastalukdar/herdr-pkg) (`pkg.py` below). Node.js 22.13+ must be on the app's `PATH` for usage tracking and the
activity ticker.
The media features are Linux-first: the now-playing strip is Linux-only (MPRIS),
and the player needs `mpv` plus `yt-dlp`, with `mpv-mpris` to show up in the now-playing strip (prefer the `~/.local/bin` binary — distro
packages go stale and YouTube breaks); the Files media bar uses `ffplay`/`ffmpeg`.
All are manual installs — Mainframe Settings → Features → Media player shows what is
present and what is missing, and the player degrades softly without them. macOS is
untested; Windows is unsupported for the media mods.

```sh
P=~/.config/herdr-app/mods/pkg/pkg.py

# 0. clone this repo — post-install.py and the theme ship in it
git clone https://github.com/balaianu/herdr-mainframe ~/dev/herdr-mainframe

# 1. mainframe itself — 22 mods, the layout, the keys
python3 $P install balaianu/herdr-mainframe/packages/mainframe --yes

# 2. leaf dependencies from upstream Power Tools (unedited, self-updating)
for p in file-editor editor-links go-to-file back-and-forward; do
  python3 $P install stefanoginella/herdr-powertools/packages/$p --yes
done

# 3. post-install: wires file-editor's four integration constants
#    and downloads the theme into ~/.config/herdr-app/themes/
python3 ~/dev/herdr-mainframe/docs/post-install.py
```

Then `ctrl-shift-l` or `layout.switch` to **mainframe**.

## Claude Code limits

The usage widget reads Claude Code's limits from a small cache that a status line helper writes, so Claude Code needs that `statusLine` entry. In Herdr, open Mainframe Settings → Agent Usage → Subscriptions → Claude Code, copy the JSON and merge its `statusLine` entry into `~/.claude/settings.json`. If you already have a status line, choose **Custom statusline** there to keep your display.

Coming from Power Tools, or wrapping the helper in your own script, check the path: it is now `mods/mainframe-agent-usage/claude-statusline.mjs`. A script that skips a missing helper fails without an error, and the widget keeps showing old figures.

## Optional: honest power readings on Linux

CPU power counters are root-only by default. One udev rule makes them readable
(single line, then reboot or re-trigger):

```sh
echo "ACTION==\"add\", SUBSYSTEM==\"powercap\", KERNEL==\"intel-rapl:0\", RUN+=\"/bin/sh -c 'chmod o+r /sys/class/powercap/intel-rapl:0/energy_uj'\"" | sudo tee /etc/udev/rules.d/99-rapl-readable.rules
sudo chmod o+r /sys/class/powercap/intel-rapl:0/energy_uj
```

Without it the power figure shows GPU-only watts; everything else works regardless.

## Updates

```sh
python3 $P update                                    # mainframe's mods and the leaf dependencies
git -C ~/dev/herdr-mainframe pull                    # the post-install script itself
python3 ~/dev/herdr-mainframe/docs/post-install.py   # the theme, and file-editor's wiring
```

`pkg.py` does not carry themes, so re-run `post-install.py` after every update. It is safe
to repeat: it fetches the current theme from GitHub (or uses this clone's copy, and says so,
when GitHub is unreachable) and restores file-editor's four constants if an update dropped
them. It replaces `themes/mainframe.json`; keep your own color changes in a theme with
another name. `--theme` takes a URL or a file to use instead.

Upstream Power Tools movement is selectively ported (the signal: `git log` in the upstream
clone, the ritual in [PORTING.md](PORTING.md)).

## Repository layout

- `packages/mainframe/` — the installable package (mods, layout, theme, keys, recipe)
- `docs/check-shared.py` — the shared-file invariant guard; run after any edit
- `PORTING.md` — provenance ledger: what descends from what, to which upstream commit
- `LICENSE`, `NOTICE` — Apache 2.0, attribution chain
