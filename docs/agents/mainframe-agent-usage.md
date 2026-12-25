# mainframe-agent-usage

AI agent limits and usage — dialog, settings and sidebar widget. Medium fork of upstream `packages/agent-usage` (upstream note: `docs/agents/usage.md`). Tracks upstream's agents (Claude Code, Codex, Copilot, Mistral Vibe, OpenCode, Antigravity) and Devin CLI, which is ours.

## The delta and the invariant

Visual + settings wiring apart, the **Devin CLI collector is ours entirely** — collector, registry entry, the daily-window model, `devin.svg`, `devin.test.mjs`. It must be carried across any upstream port of this package; upstream has no equivalent. The usage settings panels (`usage-*.js`, `settings-*.js`, `model-rules.js`, `subscriptions.js`, `usage-icon.js`) are canonical HERE: edit them in this mod only and copy into `mainframe-settings` — never edit the settings copies. `alias.js` is NOT in that group (it's a check-shared copy like the others).

## Behavior to preserve

Upstream's usage accounting, plus: the activity ticker in `mainframe-strip` reads the 30-minute token burn from this mod's collection and clicking it opens the Agent Usage dialog. The Claude Code limits cache flow (statusLine helper → cache → widget) is documented in the README — a fresh install needs the `statusLine` entry merged into `~/.claude/settings.json`.

Ported to upstream `6ab0184`: one row per subscription whichever app reported it, Agy limits by model group, forecast hours (`forecast-schedule.js`, `settings-forecast.js`, copied into mainframe-settings), WSL collector launch (`local-run.js`), and the upstream status line fix for idle sessions, which replaces our own. Since then also Mistral Vibe, omp's recorded limits, Claude's weekly Fable limit, and separate limits and history for each Claude account. Devin stays ours: its history is its own (`OWN_HISTORY`), and its one-day window goes by the clock, not by the forecast schedule.
