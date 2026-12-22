# Uninstalling Mainframe

Switch to another layout first (`ctrl-shift-l`). Then:

```sh
P=~/.config/herdr-app/mods/pkg/pkg.py
for m in mainframe-agent-usage mainframe-file-explorer mainframe-git-diff mainframe-git-panel mainframe-hide-names mainframe-image-viewer mainframe-machine-stats mainframe-mark-agents-unread mainframe-menu mainframe-now-playing mainframe-pane mainframe-pane-menu mainframe-player mainframe-project-search mainframe-quick-actions mainframe-settings mainframe-side-names mainframe-spaces-sidebar mainframe-status mainframe-strip mainframe-tabs-names mainframe-toast-names; do
  python3 $P remove "$m"
done
python3 $P remove mainframe --kind layout --force
```

`pkg.py` moves everything to `data/removed/` rather than deleting, unbinds the
keys it bound, and leaves the rest for you to keep or clean:

- `themes/mainframe.json` (delete by hand if unwanted)
- the mods' `data/` directories — your quick-actions library lives at
  `data/quick-actions.json`; rescue it first if you filled it
- the leaf dependencies (`file-editor` and friends), if you only installed them
  for Mainframe — remove them the same way. file-editor's four wiring constants
  become inert once the mainframe mods are gone
- the scan caches at `~/.cache/herdr-agent-usage` on machines you linked
- the Claude Code `statusLine` entry in `~/.claude/settings.json`, if you added
  it (harmless — the helper simply stops being read)
- the udev rule, if you added it
