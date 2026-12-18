# mainframe-image-viewer

Shows one image file: fit to the pane, or zoomed with scrollbars. Opened by the Files panel. Light fork of `image-viewer-plus` in [ondrapopik/herdr-files-plus](https://github.com/ondrapopik/herdr-files-plus) @ `21e77c47` — Apache-2.0, Copyright 2026 Ondra Popelář (diacritics matter), attribution in the repo NOTICE. The fork namespaces the data dir; behavior is upstream's.

## Behavior to preserve (upstream's, verified in the port)

Images on another machine load in 7 MiB chunks with `hc exec --on <machine> -- dd`. Pixel size is probed per-platform (sips on macOS, `file` on Linux) — and the Linux parse must be LAST-match, not first: `file -b` prints `density 1x1` before the real dimensions on some JPEGs, and first-match parsing reads the density as the size. Regression-tested in the repo. `image()` only loads paths inside the app folder, so the viewer copies through its data dir rather than loading in place. SVGs are not images here — they open in the editor, not the viewer (a `.svg` is text you edit, not a picture you frame).

## Trying it

Regression tests cover the JPEG-density parse and the svg-routing invariant. Viewer interactions (scroll, zoom drag) are shell-impossible and were hand-verified in the port.
