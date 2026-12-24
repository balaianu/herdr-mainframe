# mainframe-player

A small retro music window — "the deck". Everything plays through mpv: YouTube, Spotify links (each song found on YouTube, no Spotify app or account), and local files. The window is the remote: mpv runs in herdr-core as `mainframe-player`. Heavy fork of [dogebonker/herdr-player](https://github.com/dogebonker/herdr-player) @ `5c437715` (MIT, LICENSE in the mod folder). Conceived upstream for macOS; the fork is linux-first.

## Files and state

- `main.js` owns the window lifecycle, the mpv IPC bridge (`mpvctl.py` over the unix socket `~/.cache/mainframe-player/mpv.sock` on linux, `~/Library/Caches` on macOS), the queue, search/submit input handling, capability probes and command handling. The header comment is the architecture contract — read it first.
- `classic.js` draws the built-in chrome: mainframe theme tokens, chamfered frame (`chamfer.svg`), barcode decoration (`barcode.svg` — both shared copies governed by `docs/check-shared.py`). `mf.js` holds the mainframe visual helpers. The upstream hardcoded-retro-green look is gone: green is `ansi2` (live readouts), accent is the theme accent (switches on).
- `skin.js` plays real Winamp `.wsz` skins: `skin.py` converts a skin zip into sheets + manifest, and the classic winamp geometry (the offsets table in `skin.js`) drives the layout. The winamp minimise hotspot `[9,0]/[9,9]` at (244,3) is wired to real minimise — upstream had it as a duplicate shade button.
- `panels.js` shares the playlist and equalizer panels between both chromes. `EQ_FREQS`/`EQ_PRESETS` drive mpv's equalizer filter.
- `store.js` is the built-in skin store (downloads `.wsz` from the museum). `.wsz` skins keep their own colours; only the built-in look is theme-driven.
- `spotify.js` drives the optional spotify_player tier: `spotify_player` (rust binary, `cargo install`) plus the user's own Spotify developer app. OAuth needs the redirect URI `http://127.0.0.1:8989/login` registered in the Spotify dashboard — exact string, no trailing slash. Playback requires Spotify Premium; free accounts silently fall back to the yt-match path. Port 8989 is single-tenant during login: two concurrent Connect flows race and the second dies with EADDRINUSE.

## Behavior to preserve

**The window-end contract is deliberate and changed from upstream.** Only the deliberate x gesture ends the music: `close()` quits mpv (`quit` via mpvctl) and stops spotify (`hc kill`). Everything else — minimise, window replacement via `mod.open`, layout switches, app quits — leaves mpv playing in herdr-core. Reopening reattaches through the socket: queue, position, volume and equalizer are mpv's own memory, so nothing is rebuilt and no second mpv is ever spawned. Minimise exists because there is no hide primitive in the overlay-window API: minimise IS close-window-keep-music. Regression-covered in `player.test.mjs` — do not "simplify" this back.

**The cx-expiry rule bites here hardest.** A click's cx expires when the handler returns; fire-and-forget async in click handlers silently never runs. `act()` must await `fn(cx)`; `control()` wraps async work in `cx.spawn`. The +Dir button, drop handling, YouTube-via-Spotify and the now-playing buttons all failed before this was understood. Applies to all mod work in this repo, not just this mod.

**YouTube path.** YouTube refuses mpv's own stream request (403), so yt-dlp downloads each track to the cache first and mpv plays the file — seek, pause and queue all work. yt-dlp resolution prefers `~/.local/bin/yt-dlp` over PATH (distro packages go stale and produce exactly these 403s), passes `--js-runtimes node`, retries 3 times, and surfaces yt-dlp's own ERROR line instead of failing silently. The capability probe must match the download preference or the settings row lies.

**Capability degradation is soft.** Probes mpv/yt-dlp/spotify_player at init; missing pieces gate their features off with a message, never crash. Windows is unsupported in docs (mpv IPC uses unix sockets); not gated in code — capability failure is the degradation path. brew guidance became apt/cargo guidance in the fork.

**Untrusted input.** Filenames flow to exec carefully — magic-byte content sniffing runs before ffmpeg, pledit colours are sanitized before use, and the art cache is capped (8 files) because the disk is small.

## Keys

`cmd-shift-m` opens/toggles the deck (`mod.open` toggles — a repeat open hides the deck with music playing, which is fine). `cmd-alt-p/n` transport keys exist only while the mod is loaded; while minimised they go dead and the now-playing strip's keys (`ctrl-cmd-*`) are the live control surface.

## Trying it

`node --test` covers the close-semantics contract and deck identification. Mechanical verification done in the port: hc-spawned mpv with exact flags, mpvctl IPC, loadfile, decode, the .wsz pipeline end to end. Shell-impossible, verified by hand: search-box typing, slider drags, store clicks, minimise/reattach on both chromes, x ending playback. The settings "Media player" dependency rows in `mainframe-settings` probe the same binaries the player uses.

## The barcode

`liner.js` (canonical here, shared into `mainframe-now-playing`) types a line about what plays into the `OUT` row on a click on the barcode, with the number of queued tracks left, then clears after five seconds. The built-in look only: skins have no barcode. The deck and the skin store both open with `frame: "none"` and draw their own square borders.
