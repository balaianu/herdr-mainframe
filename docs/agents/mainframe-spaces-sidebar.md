# mainframe-spaces-sidebar

The spaces sidebar — heavy fork of upstream `packages/spaces-sidebar` (upstream note: `docs/agents/spaces-sidebar.md` in the reference clone). Upstream documents the folders-of-spaces model, the containers rows and the machine stats plumbing; this note covers only the fork's delta.

## The delta

Structure, typography and geometry are rewritten for the mainframe look: `NODE` label rows per machine, `SIGNAL LOST` badges with pulse animation on disconnected machines, dimmed disconnected-machine rows. IBM Plex Mono is hardcoded inline here as in most of the family. `stats-row.js` is a check-shared copy in exactly two mods — this one and `mainframe-machine-stats` — change both or `docs/check-shared.py` fails.

## Behavior to preserve

Upstream's, plus: the fold state per machine group is the person's; agent glyphs appear per agent state when enabled in Mainframe Settings → Features. Hide Names covers every space/machine name this mod draws.

Ported to upstream `6ab0184`: a helper whose pane is in another space is listed under that space (`treeHere()`), and agents under their spaces (the Agents layout option), agent tasks, custom colors and icons, next-attention (`cmd-alt-a`; upstream uses `cmd-alt-p`, which is the player here), and the git state switch. `agent-row.js` draws the row for both lists and carries the family look. Every space mark sits in one 18 px slot followed by a count and glyph column of one width, where upstream sets a badge on the mark. The `go-to` package is not carried.
