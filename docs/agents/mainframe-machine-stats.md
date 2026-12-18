# mainframe-machine-stats

Machine load readouts in the sidebar — light fork of upstream `packages/machine-stats` (upstream note: `docs/agents/machine-stats.md`). Behavior is upstream's; the fork edits `stats-row.js` display only.

The load-bearing constraint: `stats-row.js` exists in exactly two mods — this one and `mainframe-spaces-sidebar` — and is governed by `docs/check-shared.py`. Change both copies or the check fails. See upstream's note for what the readouts mean and how remote-machine collection works.
