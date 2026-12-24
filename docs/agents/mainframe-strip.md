# mainframe-strip

Thin HUD strips for the Mainframe layout — original work, born in mainframe (no upstream source). The ticker under the tab bar: where you are, what just happened, and a hairline that breathes with the machine's load. Carries the activity ticker (Claude Code and Devin tokens over the last 30 minutes), the machine readout behind the barcode, and the boot line.

## Files and state

- `main.js` renders the strip and owns the readouts. `collect.js` gathers machine stats per machine; `parse.js` tokenizes. `burn.mjs` is the token-burn rate calculator for the activity ticker.
- `version.js` is a shared copy of `MF_VERSION` (canonical in `mainframe-settings`) — shown in the barcode-click LOCAL readout, which leads with the version: `LOCAL // v<version> · CPU 12% · …`. Exact-output pins in `strip.test.mjs` interpolate the constant — any format change breaks them on purpose.
- The boot line reads `MF·2049 // BOOT · …` — `MF·2049` is the package's brand string; the settings footer echoes it.
- `endings.js` holds the readout's parting words. What brought the line up decides alone when it has a word (back, all quiet, a new peak, a new part of the day); a click gets any that fits the readings, the agents or the date, never the same one twice running.
- `tape.js` keeps the last 12 hours of how many agents worked and whether one waited, in this mod's `localStorage` (`tape`); `mainframe-status` asks for its playback through shared `mainframe-egg.tape`.
- `motion.js` is a check-shared copy (canonical in `mainframe-pane`): `decode` settles a changed text out of noise, `roll` rolls a figure's digits. Neither runs until what it draws has changed, and `decode` stays still when the layout's HUD option is `quiet`.
- Shared `mainframe-ticker.heat` (0 to 4) is the burn rate against the session's best; `mainframe-pane` warms its resting plates with it. It is written only when the step changes, because every shared write redraws every mod.
- `alias.js` is a check-shared copy; `sh.js` the Windows-shimmed exec.

## Behavior to preserve

Hide Names covers the strip's readouts (made-up names while `names.hidden` is set — see `mainframe-hide-names`). Strip output formats are exact-match tested; treat any formatting change as a test change too. The barcode click, the held clock and the ticker click (which opens Agent Usage) are the only interactions that reach the strip.

The readout comes up by itself after ten minutes away, when agents that worked ten minutes or more all go quiet, on a new peak, and when lunch, dinner or sleep time starts: at most once in 20 minutes, only in the active window, and never while an agent waits for an answer.
