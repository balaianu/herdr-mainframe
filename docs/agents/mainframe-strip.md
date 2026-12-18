# mainframe-strip

Thin HUD strips for the Mainframe layout — original work, born in mainframe (no upstream source). The ticker under the tab bar: where you are, what just happened, and a hairline that breathes with the machine's load. Carries the activity ticker (Claude Code and Devin tokens over the last 30 minutes), the machine readout behind the barcode, and the boot line.

## Files and state

- `main.js` renders the strip and owns the readouts. `collect.js` gathers machine stats per machine; `parse.js` tokenizes. `burn.mjs` is the token-burn rate calculator for the activity ticker.
- `version.js` is a shared copy of `MF_VERSION` (canonical in `mainframe-settings`) — shown in the barcode-click LOCAL readout, which leads with the version: `LOCAL // v<version> · CPU 12% · …`. Exact-output pins in `strip.test.mjs` interpolate the constant — any format change breaks them on purpose.
- The boot line reads `MF·2049 // BOOT · …` — `MF·2049` is the package's brand string; the settings footer echoes it.
- `alias.js` is a check-shared copy; `sh.js` the Windows-shimmed exec.

## Behavior to preserve

Hide Names covers the strip's readouts (made-up names while `names.hidden` is set — see `mainframe-hide-names`). Strip output formats are exact-match tested; treat any formatting change as a test change too. The barcode click is the strip's only interaction surface besides the ticker click (which opens Agent Usage).
