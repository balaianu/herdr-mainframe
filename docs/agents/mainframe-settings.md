# mainframe-settings

The preferences dialog — medium fork of upstream `packages/powertools-settings` (upstream note: `docs/agents/powertools-settings.md`): Features, External Apps, Quick Actions, Agent Usage and tab labels.

## The delta

- Feature-detection probes point at mainframe-* mods; shared keys are repointed per the family exceptions list (see the repo AGENTS.md — those keys are never renamed).
- The usage panels are copies synced FROM `mainframe-agent-usage` — never edit them here.
- **Media dependency rows**: a "Media player" group in Features probes mpv/yt-dlp/spotify_player with the same resolution order the player uses (`~/.local/bin/yt-dlp` preferred) so the row never lies about what the deck will find.
- **The nav footer** shows `MF·2049 · v<MF_VERSION>` — compact-width safe (truncate, nowrap, padding collapses). `version.js` is the canonical copy of the version constant; `version.test.mjs` pins it to the CHANGELOG's newest entry so the bump ritual is battery-enforced.

## The feature-blocks invariant

`syncBlocks` treats empty `{}` prefs as ABSENT — `importFeatures` seeds exactly `{}` on fresh installs, and all optional blocks ship `hidden:true`, so reading `{}` as "no blocks" hides everything forever for every new user. Regression-tested; the guard is `!shared(KEY)`, not `!Object.keys(prefs).length`.
