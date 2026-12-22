#!/usr/bin/env python3
"""Install, update or uninstall Mainframe by copying this checkout into the Herdr app home.

Nothing is downloaded. Anything you changed is saved aside before it is replaced or removed.

  python3 mainframe.py install     # also updates: get the newer checkout first
  python3 mainframe.py uninstall
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, time

PACKAGE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "packages", "mainframe")
# Releases up to 0.4 used these as separate Power Tools mods, without the prefix.
ADOPTED = ("file-editor", "editor-links", "go-to-file", "back-and-forward")
OLD_NAME = re.compile(r"(?<![\w-])(%s)(?![\w-])" % "|".join(ADOPTED))
# The install record names what gets moved or deleted, so it may only name these.
UNIT = re.compile(r"mods/mainframe-[\w-]+|layouts/mainframe\.json|themes/mainframe\.json")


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


def read_keys(path):
    keys = read_json(path, {})
    if not (isinstance(keys, dict) and all(isinstance(v, dict) for v in keys.values())):
        raise ValueError(f"{path} is not a table of key sections; nothing was changed")
    return keys


def read_record(path):
    record = read_json(path, None)
    if record is None:
        return None
    try:
        ok = (all(UNIT.fullmatch(u) and isinstance(f, dict) for u, f in record["units"].items())
              and all({"section", "key", "action", "previous"} <= set(r) for r in record["keys"])
              and all(len(pair) == 2 for pair in record.get("offered", [])))
    except (AttributeError, KeyError, TypeError):
        ok = False
    if not ok:
        raise ValueError(f"{path} is damaged; nothing was changed. Move it aside and install again")
    return record


def write_json(path, value):
    # A linked file (dotfiles) is written where it lives, not replaced by a plain one.
    path = os.path.realpath(path)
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
        stamp = os.path.join(self.state, "backup", time.strftime("%Y%m%d-%H%M%S"))
        self.backup, n = stamp, 1
        while os.path.exists(self.backup):
            n += 1
            self.backup = f"{stamp}-{n}"
        self.saved = []

    def path(self, unit):
        return os.path.join(self.root, *unit.split("/"))

    def take_away(self, unit, recorded):
        """Remove a unit, keeping a copy unless it is exactly what was installed."""
        target = self.path(unit)
        if not os.path.lexists(target):
            return
        if files_of(target) != recorded:
            kept = os.path.join(self.backup, *unit.split("/"))
            os.makedirs(os.path.dirname(kept), exist_ok=True)
            shutil.move(target, kept)
            self.saved.append(unit)
        elif os.path.islink(target):
            os.unlink(target)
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


def renamed(value, adopting):
    """A binding or section name, with the mods we took over under their new or old names."""
    text = json.dumps(value)
    if adopting:
        return json.loads(OLD_NAME.sub(r"mainframe-\1", text))
    for name in ADOPTED:
        text = text.replace("mainframe-" + name, name)
    return json.loads(text)


def bind(keys, wanted, ours, offered):
    """Merge the package's bindings into `keys`. A binding is offered once: what the person
    then changes or deletes stays theirs.
    Returns the records of what is ours now, everything offered so far, and the keys left alone."""
    previous = {(r["section"], r["key"]): r for r in ours}
    seen = {tuple(pair) for pair in offered}
    records, kept = [], []

    def put(section, key, action, before, carried=False):
        keys.setdefault(section, {})[key] = action
        records.append({"section": section, "key": key, "action": action, "previous": before,
                        **({"carried": True} if carried else {})})

    # What the person had under the old mod names, copied over the first time. The old
    # sections stay for the Power Tools mods they still belong to.
    for section, binds in wanted.items():
        old_section = renamed(section, adopting=False)
        if old_section == section:
            continue
        for key, action in keys.get(old_section, {}).items():
            theirs = renamed(action, adopting=True)
            if (section, key) in seen or key in keys.get(section, {}) or theirs == binds.get(key):
                continue
            seen.add((section, key))
            put(section, key, theirs, None, carried=True)
    for (section, key), r in list(previous.items()):
        if r.get("carried"):
            del previous[(section, key)]
            if keys.get(section, {}).get(key) == r["action"]:
                records.append(r)

    for section, binds in wanted.items():
        for key, action in binds.items():
            if any(r["section"] == section and r["key"] == key for r in records):
                continue
            old = previous.pop((section, key), None)
            first = (section, key) not in seen
            seen.add((section, key))
            current = keys.get(section, {}).get(key)
            if old and current == old["action"]:
                put(section, key, action, old["previous"])
            elif current is None:
                if first:
                    put(section, key, action, None)
            elif current == action:
                # Identical and not ours to remove, unless it names our mods.
                if "mainframe-" in json.dumps(action):
                    put(section, key, action, old["previous"] if old else None)
            elif first and current == renamed(action, adopting=False):
                put(section, key, action, current)
            else:
                kept.append(f"{key} ({section})")
    unbind(keys, previous.values())
    return records, sorted(list(pair) for pair in seen), kept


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
    record = read_record(home.record) or {"units": {}, "keys": []}
    keys_path = os.path.join(home.root, "keys.json")
    keys = read_keys(keys_path)
    wanted_keys = read_json(os.path.join(PACKAGE, "keys.json"), {})

    done, written = {}, []
    for unit in units():
        source = os.path.join(PACKAGE, *unit.split("/"))
        done[unit] = shipped(source)
        if home.put(unit, source, done[unit], record["units"].get(unit)):
            written.append(unit)
    for unit in set(record["units"]) - set(done):
        home.take_away(unit, record["units"][unit])

    records, offered, kept = bind(keys, wanted_keys, record["keys"], record.get("offered", []))
    write_json(keys_path, keys)
    write_json(home.record, {"version": version(), "units": done, "keys": records, "offered": offered})
    shutil.rmtree(os.path.join(home.state, "staging"), ignore_errors=True)

    print(f"Mainframe {version()}: {len(written)} of {len(done)} pieces written to {home.root}")
    report(home)
    if kept:
        print("kept your own key bindings for: " + ", ".join(kept))
    failed = []
    app = shutil.which("herdr-app")
    if check and app:
        for unit in written:
            if not unit.startswith("mods/"):
                continue
            try:
                bad = subprocess.run([app, "check", home.path(unit)], capture_output=True, timeout=60).returncode
            except subprocess.TimeoutExpired:
                bad = True
            if bad:
                failed.append(unit)
        if failed:
            print("FAILED herdr-app check (is your Herdr app up to date?): " + ", ".join(failed))
    print("Switch to it: ctrl-shift-l, or layout.switch mainframe")
    return 1 if failed else 0


def uninstall(home):
    record = read_record(home.record)
    if record is None:
        print(f"nothing to uninstall: no install record in {home.root}")
        return 1
    keys_path = os.path.join(home.root, "keys.json")
    keys = read_keys(keys_path)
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
