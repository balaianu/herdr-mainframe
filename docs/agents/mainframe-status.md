# mainframe-status

Status-bar HUD for the Mainframe layout — original work. A pulsing alert when an agent needs input, a clickable tally of agents by status (each click cycles through that group), and a clock. `barcode.svg` is the canonical copy shared into `mainframe-player` (check-shared governed). Honors Hide Names (`names.test.mjs`).

No upstream source. IBM Plex Mono is the HUD face. Behavior to preserve: the click-to-cycle interaction per status group and the pulse-only-when-needed alert — an idle mainframe is a silent mainframe.

The clock and the tallies roll their digits (`motion.js`, a check-shared copy, canonical in `mainframe-pane`). Two things here are unmarked on purpose: a click on the barcode types the machine readout into the strip, and the clock held for 600 ms plays the session's tape there (shared `mainframe-egg.dump` and `mainframe-egg.tape`). The barcode itself stays still.
