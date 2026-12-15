#!/usr/bin/env python3
"""Mainframe post-install: wire file-editor to the mainframe family and place the theme.

Run once after installing the package and leaf dependencies. Idempotent: safe to
re-run, and re-apply after any `pkg.py update file-editor` (the update's three-way
merge usually preserves the edits; when upstream touches those exact lines, this
restores them).

  python3 docs/post-install.py [--home PATH] [--theme URL|FILE]

The theme comes from GitHub, like the mods pkg.py installs, so a stale clone cannot
pair an old theme with new mods. The clone's copy is the fallback.
"""
import argparse, json, os, sys, urllib.request

THEME_URL = "https://raw.githubusercontent.com/balaianu/herdr-mainframe/main/packages/mainframe/themes/mainframe.json"
CLONE_THEME = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "packages", "mainframe", "themes", "mainframe.json")

EDITOR_EDITS = [
    ('const DIFF = "git-diff", DIFF_OPEN = "git-diff.open";',
     'const DIFF = "mainframe-git-diff", DIFF_OPEN = "mainframe-git-diff.open";'),
    ('const SEARCH = "project-search", ASK = "project-search.toggle-ask";',
     'const SEARCH = "mainframe-project-search", ASK = "mainframe-project-search.toggle-ask";'),
    ('node?.content?.mod === "file-explorer"',
     'node?.content?.mod === "mainframe-file-explorer"'),
    ('setShared("file-explorer.reveal"',
     'setShared("mainframe-file-explorer.reveal"'),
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

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--home", default=os.environ.get("HERDR_APP_HOME", os.path.expanduser("~/.config/herdr-app")))
    ap.add_argument("--theme", help="URL or file (default: GitHub, else this clone's copy)")
    args = ap.parse_args()
    home = args.home

    editor = os.path.join(home, "mods", "file-editor", "main.js")
    if not os.path.isfile(editor):
        print("file-editor not installed — install stefanoginella/herdr-powertools/packages/file-editor first")
        return 1
    text = open(editor, encoding="utf-8").read()
    applied, already = [], []
    for old, new in EDITOR_EDITS:
        if new in text:
            already.append(new)
        elif old in text:
            text = text.replace(old, new)
            applied.append(new)
        else:
            print(f"WARNING: neither pristine nor wired form found for: {old[:60]}")
            print("  upstream may have changed these lines — re-check PORTING.md")
            return 1
    if applied:
        open(editor, "w", encoding="utf-8").write(text)
    print(f"file-editor: {len(applied)} wirings applied, {len(already)} already in place")

    themes = os.path.join(home, "themes")
    os.makedirs(themes, exist_ok=True)
    target = os.path.join(themes, "mainframe.json")
    # A source the person named is never swapped for another one.
    data = None
    for source in [args.theme] if args.theme else [THEME_URL, CLONE_THEME]:
        try:
            data = read_theme(source)
            break
        except (OSError, ValueError) as e:
            print(f"WARNING: theme not read from {source} ({e})")
    if data is None:
        print(f"theme not installed; {target} is unchanged")
        return 1
    with open(target, "wb") as f:
        f.write(data)
    print(f"theme written: {target} (from {source})")
    print("done — switch with ctrl-shift-l or layout.switch mainframe")
    return 0

if __name__ == "__main__":
    sys.exit(main())
