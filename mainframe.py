#!/usr/bin/env python3
"""Install, update or uninstall Mainframe by copying this checkout into the Herdr app home.

Nothing is downloaded. Anything you changed is saved aside before it is replaced or removed.

  python3 mainframe.py install     # also updates: get the newer checkout first
  python3 mainframe.py uninstall
"""
import argparse, hashlib, json, os, shutil, subprocess, sys, time

PACKAGE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "packages", "mainframe")
# Releases up to 0.4 used these as separate Power Tools mods, without the prefix.
ADOPTED = ("file-editor", "editor-links", "go-to-file", "back-and-forward")


def generated(name):
    # The app writes these into a mod folder itself: not the person's edit, not ours to ship.
    return name == "jsconfig.json" or name.endswith(".d.ts")


def files_of(path):
    """{relative path: sha256} of a file, or of every file under a folder ("" names a lone file)."""
    def digest(p):
        with open(p, "rb") as f:
            return hashlib.sha256(f.read()).hexdigest()
    if os.path.isfile(path):
        return {"": digest(path)}
    out = {}
    for root, dirs, names in os.walk(path):
        dirs[:] = [d for d in dirs if d != "__pycache__"]
        for n in names:
            if generated(n):
                continue
            p = os.path.join(root, n)
            out[os.path.relpath(p, path).replace(os.sep, "/")] = digest(p)
    return out


def shipped(source):
    """What a user gets of a unit: everything but the tests."""
    return {r: d for r, d in files_of(source).items() if not r.endswith(".test.mjs")}


def units():
    """Every file or folder the package puts in the home, by its path there."""
    mods = sorted(os.listdir(os.path.join(PACKAGE, "mods")))
    return [f"mods/{m}" for m in mods] + ["layouts/mainframe.json", "themes/mainframe.json"]


def read_json(path, fallback):
    if not os.path.exists(path):
        return fallback
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
        f.write("\n")
    os.replace(path + ".tmp", path)


class Home:
    def __init__(self, root):
        self.root = root
        self.state = os.path.join(root, "data", "mainframe")
        self.record = os.path.join(self.state, "install.json")
        self.backup = os.path.join(self.state, "backup", time.strftime("%Y%m%d-%H%M%S"))
        self.saved = []

    def path(self, unit):
        return os.path.join(self.root, *unit.split("/"))

    def take_away(self, unit, recorded):
        """Remove a unit, keeping a copy unless it is exactly what was installed."""
        target = self.path(unit)
        if not os.path.exists(target):
            return
        if files_of(target) != recorded:
            kept = os.path.join(self.backup, *unit.split("/"))
            os.makedirs(os.path.dirname(kept), exist_ok=True)
            shutil.move(target, kept)
            self.saved.append(unit)
        elif os.path.isdir(target):
            shutil.rmtree(target)
        else:
            os.remove(target)

    def put(self, unit, source, wanted, recorded):
        target = self.path(unit)
        if os.path.exists(target) and files_of(target) == wanted:
            return False
        # Built beside and renamed in, so the app never loads half a mod.
        staged = os.path.join(self.state, "staging", unit.replace("/", "-"))
        if os.path.isdir(staged):
            shutil.rmtree(staged)
        for rel in wanted:
            src = os.path.join(source, *rel.split("/")) if rel else source
            dst = os.path.join(staged, *rel.split("/")) if rel else staged
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(src, dst)
        self.take_away(unit, recorded)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        os.replace(staged, target)
        return True


def before_adoption(action):
    text = json.dumps(action)
    for name in ADOPTED:
        text = text.replace("mainframe-" + name, name)
    return json.loads(text)


def bind(keys, wanted, ours):
    """Merge the package's bindings into `keys`, never over one the person chose.
    Returns the records of what is ours now, and the keys left alone."""
    previous = {(r["section"], r["key"]): r for r in ours}
    records, kept = [], []
    for section, binds in wanted.items():
        mine = keys.setdefault(section, {})
        for key, action in binds.items():
            old = previous.pop((section, key), None)
            current = mine.get(key)
            if current is None:
                before = None
            elif current == action:
                if not old and "mainframe-" not in json.dumps(action):
                    continue
                before = old["previous"] if old else None
            elif old and current == old["action"]:
                before = old["previous"]
            elif current == before_adoption(action):
                before = current
            else:
                kept.append(f"{key} ({section})")
                continue
            mine[key] = action
            records.append({"section": section, "key": key, "action": action, "previous": before})
    unbind(keys, previous.values())
    return records, kept


def unbind(keys, records):
    for r in records:
        mine = keys.get(r["section"], {})
        if mine.get(r["key"]) != r["action"]:
            continue
        if r["previous"] is None:
            del mine[r["key"]]
        else:
            mine[r["key"]] = r["previous"]
        if not mine:
            del keys[r["section"]]


def version():
    with open(os.path.join(PACKAGE, "mods", "mainframe-settings", "version.js"), encoding="utf-8") as f:
        return f.read().split('MF_VERSION = "')[1].split('"')[0]


def install(home, check):
    # Read both before touching anything: a broken keys.json must not leave half an install.
    record = read_json(home.record, {"units": {}, "keys": []})
    keys_path = os.path.join(home.root, "keys.json")
    keys = read_json(keys_path, {})
    wanted_keys = read_json(os.path.join(PACKAGE, "keys.json"), {})

    done, changed = {}, 0
    for unit in units():
        source = os.path.join(PACKAGE, *unit.split("/"))
        done[unit] = shipped(source)
        changed += home.put(unit, source, done[unit], record["units"].get(unit))
    for unit in set(record["units"]) - set(done):
        home.take_away(unit, record["units"][unit])

    records, kept = bind(keys, wanted_keys, record["keys"])
    write_json(keys_path, keys)
    write_json(home.record, {"version": version(), "units": done, "keys": records})
    shutil.rmtree(os.path.join(home.state, "staging"), ignore_errors=True)

    print(f"Mainframe {version()}: {changed} of {len(done)} pieces written to {home.root}")
    report(home)
    if kept:
        print("kept your own key bindings for: " + ", ".join(kept))
    failed = []
    app = shutil.which("herdr-app")
    if check and app:
        for unit in done:
            if unit.startswith("mods/") and subprocess.run([app, "check", home.path(unit)], capture_output=True).returncode:
                failed.append(unit)
        if failed:
            print("FAILED herdr-app check (is your Herdr app up to date?): " + ", ".join(failed))
    print("Switch to it: ctrl-shift-l, or layout.switch mainframe")
    return 1 if failed else 0


def uninstall(home):
    record = read_json(home.record, None)
    if record is None:
        print(f"nothing to uninstall: no install record in {home.root}")
        return 1
    keys_path = os.path.join(home.root, "keys.json")
    keys = read_json(keys_path, {})
    for unit, files in record["units"].items():
        home.take_away(unit, files)
    unbind(keys, record["keys"])
    write_json(keys_path, keys)
    os.remove(home.record)
    print("Mainframe removed. If it was the active layout, pick another with ctrl-shift-l.")
    report(home)
    print(f"Left in place: your data under {os.path.join(home.root, 'data')} (quick actions are data/quick-actions.json).")
    return 0


def report(home):
    if home.saved:
        print(f"saved your differing copy of {len(home.saved)} piece(s) in {home.backup}:")
        print("  " + ", ".join(home.saved))


def main():
    ap = argparse.ArgumentParser(description="Install, update or uninstall Mainframe.")
    ap.add_argument("command", choices=["install", "uninstall"])
    ap.add_argument("--home", default=os.environ.get("HERDR_APP_HOME", os.path.expanduser("~/.config/herdr-app")))
    ap.add_argument("--no-check", action="store_true", help="skip herdr-app check")
    args = ap.parse_args()
    home = Home(args.home)
    try:
        return install(home, not args.no_check) if args.command == "install" else uninstall(home)
    except (OSError, ValueError) as e:
        print(f"stopped: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
