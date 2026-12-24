# mainframe-now-playing

An MPRIS now-playing strip and player for the status row. Original work — a Linux-native port of the powertools `spotify-mini` *concept*: where that mod drove the macOS Spotify app through osascript, this one speaks the freedesktop MPRIS standard over the session bus, covering Spotify desktop, browsers, VLC and any other conforming player. Fills the inherited `spotify-status` ghost slot in the layout. Linux-only.

## Files and state

- `main.js` owns polling (2s), transport commands, the deck-aware open logic and command handling. Transport is synchronous and authoritative: send command, re-read. None of powertools' macOS intent-holding/confirmation machinery — deliberately dropped, documented in the file header.
- `mpris.js` is the bus client: `busctl --user ... --json=short` for everything (GetAll per player per poll; discovery via `busctl --user list`, which already carries each player's pid for free). No dependencies beyond systemd's busctl.
- `views.js` draws the strip and the overlay (rethemed to mainframe chrome 2026-12-17). powertools geometry: 320px playing / 32px idle launcher, layout.resize by the mod. Marquee machinery adapted from powertools (measure natural vs clip, transition-based scroll). Theme-driven colours — no hardcoded brand green.
- Art is cached to `data/mainframe-now-playing/art/` (8-file cap, file:// cp / https fetch). Volume slider is set-property on release. Player switcher appears with multiple MPRIS players. Progress bar is display-only — no seek yet (deferred, see PORTING.md optionals).

## Behavior to preserve

**Deck identification is exact-argv, never name-matching.** The deck (`mainframe-player`) is on the bus too when mpv-mpris is installed. Clicking the strip opens the deck itself when its mpv plays — but only the deck's OWN mpv, never one the user started. The first mpv takes the plain bus name `org.mpris.MediaPlayer2.mpv` and a second mpv gets a random suffix (`mpv.instance-XXXX`), so names cannot identify anything. The test that works: the exact argv element `--input-ipc-server=~/.cache/mainframe-player/mpv.sock` in `/proc/<pid>/cmdline` (split on `\0`). Substring matching is a trap — `/path` matches `/path2` — and is regression-tested against in `deck.test.mjs`. `readTextFile` is used for the /proc read (platform-blessed path).

**Offline recovery.** A transient bus error must not freeze the strip on "media bus offline" — the read path degrades per-poll, not per-session. Regression-tested.

**Keys are repurposed dead spotify-mini bindings** in keys.json: `ctrl-cmd-m` (mod.open object form), `ctrl-cmd-p` toggle, `ctrl-cmd-left/right` previous/next, `ctrl-cmd-up/down` volume. `ctrl-cmd-l` (Like) was removed — Like has no MPRIS concept. `ctrl-cmd-m` stays literal (generic overlay even for deck music); only the strip click is deck-aware.

**Autoplay invariant** — the family rule: playback never starts without explicit user action.

## Feature wiring

Feature key `now_playing` in shared `powertools.features` (renamed from `spotify_mini` 2026-12-17, with legacy-fallback migration — never break existing installs). The layout block stays `hidden:true` in the file; the feature machinery unhides it. `syncBlocks` must treat empty `{}` prefs as absent, not as "no blocks" — the fresh-install regression is regression-tested in feature-blocks tests.

## Trying it

`node --test` covers deck identification (own mpv matches, user's mpv never matches, near-miss socket paths don't match) and player lifecycle. Verified live in the port: read path against real firefox, write path round-tripped real volume, marquee animating across frames, strip opens the deck for its own mpv and the generic overlay for the user's own mpv.

## The barcode

A click on the footer's barcode types a line about what plays, then clears after five seconds: time left, when it ends, a word that fits. `liner.js` is a check-shared copy, canonical in `mainframe-player`. A length of a day or more counts as a stream: some players report one that way.

The overlay opens with `frame: "none"` and draws its own square border, because Herdr's own frame is rounded.
