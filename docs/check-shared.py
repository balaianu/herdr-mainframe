#!/usr/bin/env python3
"""Verify files that must stay identical across mainframe mods.

A mod can only import from its own folder, so shared helpers exist as copies.
Copies that drift are bugs (the stats-row divergence of 2026-12-15). Whitelist
of known shared files — same model as upstream's check-shared.py. Exit 1 names
every divergent set. Run after any port or edit touching a shared file.
"""
import os, sys, hashlib

MODS = os.path.join(os.path.dirname(__file__), "..", "packages", "mainframe", "mods")

# Files upstream Power Tools keeps identical across mods (docs/check-shared.py),
# adapted to the mainframe family. A file is checked only across the mods that HAVE it.
SHARED = [
    "alias.js", "sh.js", "shortcut.js", "fieldkeys.js", "remote.js",
    "external-apps.js", "agent-glyph.js", "parse.js", "collect.js", "app-config.js", "git-guard.js", "stats-row.js",
    "usage-agents.js", "usage-mode.js", "model-rules.js", "usage-icon.js",
    "subscriptions.js", "settings.js", "settings-ui.js", "settings-collection.js",
    "settings-models.js", "settings-subscriptions.js", "forecast-schedule.js", "settings-forecast.js", "local-run.js",
    "chamfer.svg", "barcode.svg", "version.js",
    "agent-row.js", "agent-menu.js", "agent-pins.js", "unread.js", "read.svg", "unread.svg",
    "tasks.js", "task-data.js", "task-processes.mjs", "motion.js", "quip.js", "liner.js",
]
# Copies inside mainframe-settings are canonical in mainframe-agent-usage (upstream rule).
# settings.js in the settings dialog is allowed to differ in dialog-frame code only if upstream does;
# treat strict-identity as the target — upstream syncs them byte-identical.

def digest(path):
    return hashlib.sha1(open(path, "rb").read()).hexdigest()

def main():
    bad = 0
    for fn in SHARED:
        paths = []
        for mod in sorted(os.listdir(MODS)):
            p = os.path.join(MODS, mod, fn)
            if os.path.isfile(p):
                paths.append(p)
        if len(paths) < 2:
            continue
        hashes = {p: digest(p) for p in paths}
        if len(set(hashes.values())) > 1:
            bad += 1
            print(f"DIVERGED: {fn}")
            for p, h in sorted(hashes.items()):
                print(f"  {h[:8]}  {p.replace(MODS+'/','')}")
    print("ok: all shared copies identical" if not bad else f"{bad} diverged shared file(s)")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
