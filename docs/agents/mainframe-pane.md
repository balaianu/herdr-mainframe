# mainframe-pane

HUD pane header for the Mainframe layout: an index plate, the program in caps, a `//` path readout and a bracketed status lamp; a hairline under the header lights in the accent on focus. Derived from the powertools `pane-names` mod (itself from Herdr's `sheet-pane`, Apache-2.0); keeps its hidden-names support and Back/Forward target. Agent glyphs live here too (`agent-glyph.js` — a shape for each agent state, also used in the agents list and spaces; the glyphs toggle in Mainframe Settings → Features).

## Files

`chamfer.svg` is the canonical copy shared into `mainframe-player` (governed by `docs/check-shared.py`); the svgs for zoom/split/close are the header keys. `fonts/` carries the embedded font assets. Shows a made-up folder, branch and name while `names.hidden` is set.

Behavior to preserve: the git-branch readout in the header, the focus hairline, and the glyph states. The deck (`mainframe-player`) drops its AUDIO header label where a minimise key now sits — header space is budgeted, not free.

## Motion

`motion.js` is the canonical copy of the family's one-shot motions (`decode`, `roll`), shared into strip, status and issues. The path and the branch settle out of noise when they change.

When the focus moves between two panes of a tab, the accent line drains out of the first toward the second and fills that one. Herdr gives no pane geometry, only reading order, so `heading()` knows forward from back and nothing more. Focus that comes from another tab keeps the corner-tick lock-on.

Resting plates warm with shared `mainframe-ticker.heat`, by at most 18% of the accent, so that none passes for the focused one. With the burn ticker off they stay cold.
