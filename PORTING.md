# Porting ledger

Each forked mod descends from an upstream Power Tools package. This file is the
record of what was ported, when, and up to which upstream commit. The upstream
reference clone lives beside this repo (`herdr-powertools-upstream`, or fetch
https://github.com/stefanoginella/herdr-powertools).

**Baseline: upstream commit `4121537` (2026-12). All ports current to this commit.**

| mainframe mod | upstream source | relationship | notes |
|---|---|---|---|
| mainframe-spaces-sidebar | packages/spaces-sidebar | heavy fork | structure/typography/geometry rewrite; NODE rows, SIGNAL LOST badges |
| mainframe-machine-stats | packages/machine-stats | light fork | stats-row.js display edits only — MUST stay in sync with sidebar copy |
| mainframe-agent-usage | packages/agent-usage | medium fork | visual + settings wiring; Devin CLI agent (collector, registry, daily window, `devin.svg`, `devin.test.mjs`) is ours, carry it across upstream ports; usage panel copies are canonical HERE |
| mainframe-file-explorer | packages/file-explorer | medium fork | visual |
| mainframe-git-diff | packages/git-diff | light fork | visual |
| mainframe-git-panel | packages/git-panel | medium fork | visual |
| mainframe-hide-names | packages/hide-names | light fork | visual |
| mainframe-mark-agents-unread | packages/mark-agents-unread | medium fork | visual |
| mainframe-pane-menu | packages/pane-menu | light fork | visual; powertools' Equalize panes preserved |
| mainframe-project-search | packages/project-search | light fork | visual |
| mainframe-quick-actions | packages/quick-actions | light fork | visual + action tabs move to last position (local patch) |
| mainframe-side-names | packages/hide-names (nested) | light fork | visual |
| mainframe-tabs-names | packages/hide-names (nested) | light fork | visual; editor/git toggle commands |
| mainframe-toast-names | packages/hide-names (nested) | light fork | visual |
| mainframe-settings | packages/powertools-settings | medium fork | detection probes + shared keys repointed; usage panels synced from mainframe-agent-usage |
| mainframe-menu, mainframe-pane, mainframe-status, mainframe-strip | — | original | born in mainframe, no upstream |

## file-editor: the tracked exception

`file-editor` is NOT vendored. It installs from upstream and carries exactly
four constant-line local edits that pkg.py's three-way update merges cleanly:

1. `DIFF`/`DIFF_OPEN` constants → `mainframe-git-diff` channel
2. `SEARCH`/`ASK` constants → `mainframe-project-search` channel
3. `content.mod` comparison → `mainframe-file-explorer`
4. reveal channel → `mainframe-file-explorer.reveal`

If a pkg update conflicts, re-apply those four lines.

## Port-forward ritual (monthly or after upstream movement)

1. `git -C ../herdr-powertools-upstream fetch && git log <baseline>..HEAD` — read what moved
2. Per commit touching a forked package: skip / port / absorb — record choice here
3. After any port: `python3 docs/check-shared.py`, `herdr-app check` per touched mod
4. Update the baseline commit above
