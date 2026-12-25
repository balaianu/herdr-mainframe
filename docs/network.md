# What runs where, and what goes over the network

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

- **Install and update**: `git` fetches this repository (or your agent does);
  `mainframe.py` itself downloads nothing.
- **Usage quotas**: off by default. Turning on an online quota check in the
  Agent Usage settings lets that agent's own CLI (Claude Code, Codex, Copilot,
  Mistral Vibe, Antigravity, Devin) contact its service with your account.
  omp's recorded limits are read by default where `omp` is installed. That
  contacts no service, only your omp login server if you have one. Its separate
  online check contacts every service omp has a login for.
- **Git panel** — the CI failure-review features shell out to the `gh` CLI
  (`glab` for a GitLab remote) with *your* credentials, only when you use them.
- **Issues** — reads the focused repository's issues through `gh` while the panel
  is on screen, every five minutes and when the project or branch changes. Writes
  only what you change in an issue's card. Starting an agent on an issue gives
  it that issue's text. Switch: Settings → Features.
- **Commit messages** — the Git panel's writer (Claude Code, Codex or Copilot)
  gets your diff only when you ask for a message. Opening its picker asks the
  installed programs which models they offer.
- **Database Explorer** — connects to the databases you add or that Docker shows for
  the space's folders. Building its helper with `go` downloads the drivers.
- **Media playback** — YouTube/Spotify traffic is inherent to playing
  YouTube/Spotify. The Winamp skin museum (`api.webamp.org`) is contacted only
  if you browse skins. Album art is fetched with `curl` from the art URL the
  player itself advertises (http/https only, size-capped).
- **Nothing else.** No feature phones out as a side effect of the window being
  open.
