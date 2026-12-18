# mainframe-quick-actions

The quick-actions launcher — light fork of upstream `packages/quick-actions` (upstream note: `docs/agents/quick-actions.md`). Visual delta, plus one deliberate local patch: action tabs queue at the LAST position rather than where upstream puts them. This patch is load-bearing for the mainframe workflow — do not lose it in ports (the repo AGENTS.md calls it out).

The data path exception matters here: `data/quick-actions.json` keeps its upstream name because it is the person's real library — renaming orphans user data. It is on the never-rename list.
