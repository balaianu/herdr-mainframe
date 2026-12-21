#!/usr/bin/env python3
"""Mainframe post-install: place the theme and wire file-editor to the mainframe family.

Run after installing the package and leaf dependencies, and again after every update.
Safe to re-run. Each step completes on its own, so an upstream change to file-editor
costs one feature and not the install.

  python3 docs/post-install.py [--home PATH] [--theme URL|FILE]

Exit status: 0 when everything is in place, 1 when any step is incomplete.
"""
import argparse, json, os, sys, urllib.request

# The clone's copy, so a pinned checkout installs the theme of its own release.
CLONE_THEME = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "packages", "mainframe", "themes", "mainframe.json"))

# (pristine, wired, what stays broken without it)
EDITOR_EDITS = [
    ('const DIFF = "git-diff", DIFF_OPEN = "git-diff.open";',
     'const DIFF = "mainframe-git-diff", DIFF_OPEN = "mainframe-git-diff.open";',
     "file history from the editor does not use Mainframe's diff pane"),
    ('const SEARCH = "project-search", ASK = "project-search.toggle-ask";',
     'const SEARCH = "mainframe-project-search", ASK = "mainframe-project-search.toggle-ask";',
     "project search from the editor does not open Mainframe's Search panel"),
    ('node?.content?.mod === "file-explorer"',
     'node?.content?.mod === "mainframe-file-explorer"',
     "Reveal in Files does not find Mainframe's Files panel"),
    ('setShared("file-explorer.reveal"',
     'setShared("mainframe-file-explorer.reveal"',
     "Reveal in Files does not select the file"),
]

def read_theme(source):
    if source.startswith(("https://", "http://")):
        with urllib.request.urlopen(source, timeout=20) as r:
            data = r.read()
    else:
        with open(os.path.expanduser(source), "rb") as f:
            data = f.read()
    # A proxy or login page can answer 200 with HTML; never install that as a theme.
    if not isinstance(json.loads(data), dict):
        raise ValueError("not a theme")
    return data

def install_theme(home, source):
    target = os.path.join(home, "themes", "mainframe.json")
    try:
        data = read_theme(source)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as f:
            f.write(data)
    except (OSError, ValueError) as e:
        print(f"theme: NOT installed from {source} ({e})")
        return False
    print(f"theme: written {target} (from {source})")
    return True

def wire_editor(home):
    editor = os.path.join(home, "mods", "file-editor", "main.js")
    try:
        # newline="" keeps the file's line endings, which pkg.py compares on update.
        with open(editor, encoding="utf-8", newline="") as f:
            text = f.read()
    except (OSError, ValueError) as e:
        print(f"file-editor: NOT wired, cannot read {editor} ({e})")
        print("  install it (stefanoginella/herdr-powertools/packages/file-editor), then run this again")
        return False

    applied, already, missed = 0, 0, []
    for old, new, effect in EDITOR_EDITS:
        if new in text:
            already += 1
        elif old in text:
            text = text.replace(old, new)
            applied += 1
        else:
            missed.append((old, effect))
    if applied:
        try:
            with open(editor, "w", encoding="utf-8", newline="") as f:
                f.write(text)
        except OSError as e:
            print(f"file-editor: NOT wired, cannot write {editor} ({e})")
            return False
    print(f"file-editor: {applied} wired, {already} already in place, {len(missed)} not matched")
    for old, effect in missed:
        print(f"file-editor: NOT wired: {old}")
        print(f"  effect: {effect}")
    return not missed

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--home", default=os.environ.get("HERDR_APP_HOME", os.path.expanduser("~/.config/herdr-app")))
    ap.add_argument("--theme", default=CLONE_THEME, help="URL or file (default: this clone's copy)")
    args = ap.parse_args()

    theme_ok = install_theme(args.home, args.theme)
    editor_ok = wire_editor(args.home)
    if theme_ok and editor_ok:
        print("done. Switch with ctrl-shift-l or layout.switch mainframe")
        return 0
    print("incomplete: see the NOT lines above. Everything else is in place.")
    return 1

if __name__ == "__main__":
    sys.exit(main())
