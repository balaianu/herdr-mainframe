# mainframe-file-explorer

The Files panel — medium fork of upstream `packages/file-explorer` (upstream note: `docs/agents/files-actions.md`), plus the media transplant from [ondrapopik/herdr-files-plus](https://github.com/ondrapopik/herdr-files-plus) @ `21e77c47` (Apache-2.0, NOTICE honored). Upstream documents icons, the right-click menu, drag-to-move, drops and undo; this note covers the fork's additions.

## The media bar

`media.js` is wholesale-close to files-plus on purpose — future upstream syncs must stay trivial diffs, so dormant upstream code (diagram/PDF/transfer slices) is NOT trimmed. The transplant: double-click or Enter on a media file acts; audio plays in the panel's media bar, video in the system player or ffplay, images in `mainframe-image-viewer`. Single-click only ever selects.

**The autoplay invariant is the family rule** (written 2026-12-17): playback NEVER starts as a selection side effect — always an explicit gesture. Encoded in the `release()` interception and Enter routing. Guard it in every future port.

Extension classification is deliberate in a dev cockpit: `.ts` is TypeScript, not a video transport stream — regression-tested. `.svg` opens in the editor, not the image viewer. ffmpeg content-sniffing (magic bytes) precedes format assumptions. Audio extensions: mp3/flac/ogg/opus/m4a/aac/wav/aiff/webm/wma.

## Behavior to preserve

Upstream's file actions, plus: `close()` stops the media player; the media bar renders below the tree only while a player is active. Data dirs are namespaced `data/mainframe-file-explorer-media` (and `-diagrams` for the dormant slices).

An open folder that something else deletes is taken out of the tree instead of stopping every load before git is read (upstream `fc7c81f`; `refresh.test.mjs`).
