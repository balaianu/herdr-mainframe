#!/bin/sh
# Move a pinned Mainframe install to a new release.
#
#   sh docs/update.sh vX.Y.Z
#
# Run it from a clone checked out at that release (git fetch && git checkout vX.Y.Z),
# after reviewing the release notes. It re-pins every tracked piece to the tag, lets
# pkg.py's three-way update move them, and re-runs post-install so the file-editor
# wiring and the theme follow. Pieces you never installed are skipped with a line;
# pieces you edited locally are three-way-merged by pkg.py, never overwritten.

set -u

PKG="${PKG:-$HOME/.config/herdr-app/mods/pkg/pkg.py}"
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)

# The upstream Power Tools commit the leaf dependencies are pinned to at this release.
# Bumped deliberately when the ports move forward (PORTING.md); a moving branch is
# never a pin.
UPSTREAM_SHA=4121537c5b59a4ec02b8a81826afa686c9388a47

MAINFRAME_MODS="mainframe-agent-usage mainframe-file-explorer mainframe-git-diff mainframe-git-panel mainframe-hide-names mainframe-image-viewer mainframe-machine-stats mainframe-mark-agents-unread mainframe-menu mainframe-now-playing mainframe-pane mainframe-pane-menu mainframe-player mainframe-project-search mainframe-quick-actions mainframe-settings mainframe-side-names mainframe-spaces-sidebar mainframe-status mainframe-strip mainframe-tabs-names mainframe-toast-names"
LEAF_MODS="file-editor editor-links go-to-file back-and-forward"

if [ $# -ne 1 ]; then
    echo "usage: sh docs/update.sh vX.Y.Z" >&2
    exit 2
fi
TAG=$1

if [ ! -f "$PKG" ]; then
    echo "pkg.py not found at $PKG — set PKG to its path." >&2
    exit 2
fi

# pkg.py exits 0 even when it refuses, so only its JSON tells a pin from a skip.
PINNED=""
pin() {
    out=$(python3 "$PKG" --json pin "$1" "$2" 2>&1)
    case $out in
        *'"ok": true'*) echo "pin: $1 -> $2"; PINNED="$PINNED $1" ;;
        *) echo "pin: $1 SKIPPED ($out)" ;;
    esac
}

for m in $MAINFRAME_MODS; do pin "$m" "$TAG"; done
pin mainframe "$TAG"
for m in $LEAF_MODS; do pin "$m" "$UPSTREAM_SHA"; done

echo
echo "updating (three-way; local edits are merged, never overwritten):"
# A bare `update` would move every package the user tracks, not only Mainframe's.
if [ -z "$PINNED" ]; then
    echo "nothing pinned, so nothing updated" >&2
    exit 1
fi
# shellcheck disable=SC2086
python3 "$PKG" update $PINNED || echo "update reported problems — read its output before continuing"

echo
python3 "$HERE/post-install.py"
