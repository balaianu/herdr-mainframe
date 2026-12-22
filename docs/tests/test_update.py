import json, os, shutil, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "update.sh")

# Refuses like pkg.py does (exit 0, ok false) and logs what `update` was asked to move.
FAKE = """import json, os, sys
args = [a for a in sys.argv[1:] if a != "--json"]
if args[0] == "pin":
    ok = args[1] in os.environ["TRACKED"].split()
    print(json.dumps({"ok": ok}, indent=2))
else:
    open(os.environ["LOG"], "w").write(json.dumps(args))
"""


@unittest.skipIf(sys.platform == "win32" or not shutil.which("sh"), "POSIX shell script")
class Update(unittest.TestCase):
    def run_update(self, tracked):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        pkg, log = os.path.join(tmp.name, "pkg.py"), os.path.join(tmp.name, "log")
        with open(pkg, "w") as f:
            f.write(FAKE)
        env = {**os.environ, "PKG": pkg, "LOG": log, "TRACKED": tracked, "HERDR_APP_HOME": tmp.name}
        r = subprocess.run(["sh", SCRIPT, "v9.9.9"], env=env, capture_output=True, text=True)
        moved = None
        if os.path.exists(log):
            with open(log) as f:
                moved = json.load(f)
        return r, moved

    def test_updates_only_the_pieces_it_pinned(self):
        r, moved = self.run_update("mainframe-pane file-editor someone-elses-mod")
        self.assertEqual(moved, ["update", "mainframe-pane", "file-editor"])
        self.assertIn("pin: mainframe-menu SKIPPED", r.stdout)

    def test_nothing_tracked_updates_nothing(self):
        r, moved = self.run_update("")
        self.assertEqual(r.returncode, 1)
        self.assertIsNone(moved)


if __name__ == "__main__":
    unittest.main()
