# mainframe-mark-agents-unread

The agents list — medium fork of upstream `packages/mark-agents-unread` (upstream note: `docs/agents/agents-unread.md`). Upstream documents the unread-marking model and the Helpers fold; the fork's delta is visual (mainframe chrome) plus agent glyphs beside each agent when enabled. Hide Names covers agent/space names. `alias.js` is a check-shared copy.

In `agent-row.js` (shared with the spaces sidebar) an agent that starts to wait lights a line along its row during the glyph morph; `mainframe-tabs-names` carries it on to the tab.
