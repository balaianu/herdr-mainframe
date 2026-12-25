# Mainframe

A complete mainframe-style workspace: deep green-black surfaces, warm-gray phosphor text, amber accents, square HUD corners, machine sensors in the sidebar, and a full tool set — files, search, git, quick actions, usage tracking — drawn as one coherent system. Built for a fleet: every machine gets its own NODE section with live vitals.

![Mainframe](preview.png)

## What you see

The window in Iosevka Term SS08 (terminals) and IBM Plex Mono (chrome), on `#0a0c0b` — black with a green bias, not pure black.

**Sidebar, top to bottom.** The Agent Usage widget first: the week figure as `CLAUDE WEEK` with a remaining-time estimate and a `HEADING FOR` projection. Then `SPACES // NN` — the count in amber. Each machine is a `NODE` row: label in small caps dim type, the machine name uppercased and semibold, then a live stats row — CPU%, GPU%, RAM%, disk% with tiny bar meters — and a power figure. Machines you're connected to draw in phosphor green; a dropped machine keeps its rows, dimmed, with a pulsing amber-bordered `SIGNAL LOST` badge. Under each machine its spaces, marked with amber squares. Below the machines, `AGENTS // NN` with pinned agents first, each agent row carrying its status color: amber for working, clay red for blocked, dim for idle.

**Tab bar.** Numbered tabs (`01 LORE`) with amber active underline; small editor/files/search/git quick icons at the right.

**Agent glyphs.** Beside each agent's icon, each shape moving a little: bouncing equalizer bars while working; a solid block with `!` cut out, breathing, for input needed; a block stamped with a check for done, crossed now and then by a glint (it grows out of whatever was there); the same with an amber dot, breathing, for one marked unread; a resting cursor for idle. The same shapes sit in pane-header lamps, and beside a space's mark for its most urgent agent.

**Activity ticker.** In the top strip, `BURN`, a 30-bar graph (a minute each) and the last 5 minutes' tokens a minute, all kinds counted, cache reads included; this computer's Claude Code and Devin only. A click opens Agent Usage.

**Small touches.** When the last working agent has stayed quiet for five seconds, a green line crosses the top strip and it reads `ALL QUIET`. A token rate well past the session's best flashes the graph white, `NEW PEAK`. From midnight to six the `MF·2049` stamp reads `NIGHT SHIFT`. A click on the barcode reads this computer once and types a line into the strip: CPU, GPU, RAM, disk, temperature, power and uptime, with a parting word that fits the readings, the agents or the hour. The line also comes up by itself after time away, at the end of a long shift, on a new peak and at lunch, dinner and sleep time, at most once in 20 minutes and never while an agent waits. It works with Machine stats off, on Linux, macOS and Windows.

A new pane's header is scanned in once (switch: Pane power-on). Every change of agent state is a short morph: three columns move from the old shape to the new one.

**Motion.** Each runs once, on a change. The accent line drains from the pane left and fills the one entered; a changed path, branch or space name settles out of noise; the clock, tallies, burn rate and issue count roll their digits; resting pane plates warm slightly with the burn rate. An agent that starts to wait lights its row, then a red pulse runs along the tab bar to its tab. A commit from the Git panel stamps its hash into the header.

**Unmarked.** The barcode in the deck and in Now Playing types what is left of the track and when it ends. The clock, held, plays the session back as a tape of agents at work. One empty list in 50 has something to add.

**The panel.** Files (icon-rich explorer), Search, or Changes (git graph) beside the terminals, one at a time.

**Status strip, bottom right** — `MF-2049` with the clock, input/working/done/idle agent counts as small colored numerals.

Everything corners at `rounded(2)` — square HUD joints, no candy rounding anywhere. Accents are amber (`#ff8a2a` cursor, `#4a3312` selection); body text is warm gray-green `#c5ccc7`, never saturated green.

## How it behaves

Every agent status (working, blocked, done, idle) keeps the powertools semantics; only the drawing changed. The machine-stats collector reads every machine every 10 seconds while Herdr is the active window (Mainframe Settings → Features → Stats refresh stretches it to 30 or 60; the Machine stats switch stops collection entirely and removes the rows — the supported way to run sensor-free sometimes). A machine whose read fails keeps its last figures dimmed and is re-asked less often. Power is CPU+GPU watts when the host can read RAPL (see Watch out), GPU-only otherwise.

Quick Actions (`alt-q`) opens the picker for saved project commands — a fresh install has none; they are the person's own, stored in `data/quick-actions.json`. Action output tabs queue at the END of the tab strip rather than inserting near the front (a mainframe behavioral patch).

Files' "Find in Folder…" goes to the Search panel; the editor's diff and search integration targets the mainframe mods; clicking a file path in a terminal opens it in the editor (the `mainframe-editor-links` handler at the layout root).

Hide Names mode (`cmd-shift-h`) redraws names as made-up ones across tabs, sidebar, ticker, status bar, toasts, pane headers and the tab menu, for screenshots and sharing. Terminal, document and side-panel (Files, Search, Git) contents stay real.

Media lives in three cooperating pieces. The Now Playing strip (layout status row, `ctrl-cmd-m` for the overlay) follows whatever plays through MPRIS — Spotify desktop, browsers, VLC — with transport keys `ctrl-cmd-p` / arrows for previous/next/volume; it is Linux-only (MPRIS is a freedesktop standard) and its feature switch sits in Mainframe Settings → Features → Status bar. When the deck's own mpv is what plays, clicking the strip opens the deck itself rather than the overlay. The player (`cmd-shift-m`) is the retro deck: YouTube, Spotify links, local files and `.m3u`, real Winamp `.wsz` skins from the built-in store; it drives mpv in herdr-core and degrades softly — no mpv, no playback; no yt-dlp, local files only; no `spotify_player` (optional, Premium only), Spotify links play through YouTube matching. Its minimise button (the `–` key in the mainframe chrome, the winamp minimise hotspot in skins) closes the window but keeps the music; x ends it. Reopening reattaches to the running mpv with queue and position intact. In Files, audio plays in a bar at the panel bottom (ffplay), video opens in the system player, images in the viewer dialog — but ONLY on explicit double-click or Enter: single-click selects, always (the autoplay invariant, PORTING.md). Dependencies are manual installs, shown with status in Mainframe Settings → Features → Media player.

Both extras are on unless switched off (Mainframe Settings → Features → Mainframe; shared `mainframe-glyphs.enabled` and `mainframe-ticker.burn`). With glyphs off the square lamps are drawn as before. The ticker reads `burn.mjs` once a minute while the window is visible and nothing while off.

Mainframe Settings opens from menus in Files, Search, Spaces and Quick Actions, or the palette: feature switches (Agent Usage, Machine stats, container discovery, Now Playing on Linux), stats refresh, external apps, quick-action editor integration, usage models and prices, tab bar labels.

## Built from

One layout (`layouts/mainframe.json`) and 28 mods under `mods/`, all `mainframe-*`:

- `mainframe-spaces-sidebar`, `mainframe-side-names` — the sidebar and its top/foot chrome
- `mainframe-machine-stats` — the collector (0 px headless block in the sidebar column)
- `mainframe-agent-usage` — widget + dialog + settings canonical copies. Devin CLI is a Mainframe addition beside upstream's agents:
  - Limits: the day and week quota in the account status Devin saves when a session starts. By default no command runs and nothing goes online, so the reading is as old as the last session start. An unexpected format gives no reading. The optional online check runs `devin list --process-model in-process`; never drop that flag, because the default starts or replaces the background daemon and cuts off open sessions.
  - Usage: requests and tokens from Devin's `sessions.db`, opened read-only. Devin records no cost, so none is shown. The first scan reads the whole database; later scans read only new rows, with state in `devin.json`.
  - Sub-agent use: each agent's conversation is its own tree. A tree whose system prompt opens like one in `subagent_heads` is a sub-agent's, which also covers trees Devin no longer lists.
- `mainframe-mark-agents-unread` — the agents list with unread flags
- `mainframe-tabs-names`, `mainframe-pane-menu`, `mainframe-hide-names`, `mainframe-toast-names` — tab bar, terminal menu, status line, notifications
- `mainframe-file-explorer`, `mainframe-project-search`, `mainframe-git-panel`, `mainframe-git-diff` — the panel trio + diff pane
- `mainframe-quick-actions` — picker and runner
- `mainframe-issues`, `mainframe-database-explorer` — the right panel's Issues and Databases, from Power Tools. Both blocks are hidden in the layout file and shown by their feature switches. Issues can start an agent on an issue in a new tab or worktree, and asks first when an outsider wrote it. Databases needs `herdr-db`, built from `helper/database/` (Go 1.26)
- `mainframe-settings` — the settings dialog (usage panels synced FROM `mainframe-agent-usage`; edit there, never in the settings mod)
- `mainframe-menu`, `mainframe-pane`, `mainframe-status`, `mainframe-strip` — mainframe originals: tab context menu, pane header, quota header, status strip
- `mainframe-now-playing` — the MPRIS strip and overlay (Linux; original work after powertools' macOS spotify-mini concept)
- `mainframe-player` — the retro music deck (fork of dogebonker/herdr-player, MIT)
- `mainframe-image-viewer` — the image dialog (from ondrapopik/herdr-files-plus, Apache-2.0); the explorer's media bar comes from the same transplant

Fonts ship inside `mainframe-pane/fonts/` (Iosevka + IBM Plex Mono, OFL; Herdr loads mod `fonts/` dirs at start).

**Adding these files to a home:** copy `layouts/mainframe.json`, every folder in `mods/`, and `themes/mainframe.json` into the same places in the home (the layout needs the theme), then merge `keys.json`. With the whole repository cloned, `python3 mainframe.py install` at its root does all of this.

Layout root: `terminal_menu: mainframe-pane-menu`, `toast: mainframe-toast-names`, `link_handlers: [mainframe-editor-links]`, theme `mainframe`, fonts and padding set at root. The editor flow is `mainframe-file-editor`, `mainframe-editor-links` and `mainframe-go-to-file`, with `mainframe-back-and-forward` in the status row.

Shared state channels are namespaced `mainframe-<mod>.*` with deliberate exceptions, all inherited from upstream so integration keeps working — never rename these: keys shared with herdr itself (`layout`, `workspace.panels`, `sidebar.width`, `keybinds.showMac`) and keys shared with upstream Power Tools (`powertools.features` — the feature switches, `names.hidden`, `names.boot`, `space.folders`, `space.colors`, `agents.sort`, `agents.unread`, `kanban.panelDialog`, `herdr-mods.disabled`). Data paths are namespaced where upstream used the mod name (`data/mainframe-git-diff`); the exceptions are `data/quick-actions.json` (the person's own action library, kept at the upstream path) and the remote collection cache `.cache/herdr-agent-usage` on fleet hosts.

## Watch out

- `stats-row.js` exists in BOTH `mainframe-machine-stats` and `mainframe-spaces-sidebar` and must change in both — `docs/check-shared.py` verifies this and every other shared copy; run it after any edit
- The usage settings panels are edited ONLY in `mainframe-agent-usage` and copied to `mainframe-settings` — editing the settings copy directly is silently overwritten
- Power on Linux reads RAPL `/sys/class/powercap/intel-rapl:0/energy_uj`, root-only by default — without the udev rule in README the figure is GPU-only watts
- Key contexts use `mod == mainframe-X` expressions — renaming anything again must catch those, not just quoted strings
- Media dependencies are manual installs: `mpv`, `mpv-mpris` (Linux; without it the player is missing from the Now Playing strip and the system media keys) and `yt-dlp` for the player (prefer the yt-dlp binary in `~/.local/bin` — distro packages go stale and YouTube 403s), `ffplay`/`ffmpeg` for the Files media bar, optional `spotify_player` for the Spotify Premium tier (`cargo install spotify_player --locked`; on Debian/Ubuntu needs `libasound2-dev libdbus-1-dev cmake` first; login requires your own Spotify developer app with redirect URI exactly `http://127.0.0.1:8989/login` — and Premium). Windows is unsupported for the media mods (mpv IPC uses unix sockets); macOS is probable but untested
- The yt-dlp binary at `~/.local/bin/yt-dlp` self-updates (`yt-dlp -U`); YouTube breakage is almost always a stale yt-dlp
- The quick-actions tab-position patch is deliberate; porting upstream quick-actions changes must not lose it
- `MF_VERSION` in `version.js` (shared copy, canonical in mainframe-settings) is the runtime version truth — bump it with CHANGELOG and the README badge in one commit; the test battery enforces the match

## Done when

- `herdr-app check` passes for all 28 mods
- `python3 docs/check-shared.py` reports all shared copies identical
- The layout switches to mainframe with no `*.error` files in the home
- The sidebar shows NODE rows with live stats for the local machine within 10 seconds
- Mainframe Settings → Features shows Machine stats with a working toggle, not "Not installed"
- `alt-q` opens the quick actions picker, `cmd-shift-f` toggles project search
- Mainframe Settings → Features → Media player lists mpv/mpv-mpris/yt-dlp/spotify_player with truthful status
- `cmd-shift-m` opens the player; `ctrl-cmd-m` the now-playing overlay (Linux)
