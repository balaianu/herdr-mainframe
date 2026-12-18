# Changelog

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
