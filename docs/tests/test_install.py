import json, os, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "mainframe.py")


class Install(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = tmp.name

    def path(self, *parts):
        return os.path.join(self.home, *parts)

    def run_script(self, command):
        return subprocess.run([sys.executable, "-B", SCRIPT, command, "--home", self.home, "--no-check"],
                              capture_output=True, text=True)

    def write(self, rel, text):
        p = self.path(*rel.split("/"))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)

    def read(self, rel):
        with open(self.path(*rel.split("/")), encoding="utf-8") as f:
            return f.read()

    def keys(self):
        return json.loads(self.read("keys.json"))

    def test_install_rerun_uninstall_leaves_the_home_as_it_was(self):
        mine = {"global": {"alt-z": "mine"}}
        self.write("keys.json", json.dumps(mine))
        self.write("mods/other/main.js", "x")
        self.assertEqual(self.run_script("install").returncode, 0)
        self.assertTrue(os.path.isfile(self.path("layouts", "mainframe.json")))
        self.assertTrue(os.path.isfile(self.path("themes", "mainframe.json")))
        self.assertFalse([n for n in os.listdir(self.path("mods", "mainframe-strip")) if n.endswith(".test.mjs")])
        self.write("mods/mainframe-strip/jsconfig.json", "{}")
        self.write("mods/mainframe-strip/herdr.d.ts", "")
        self.assertIn("0 of", self.run_script("install").stdout)
        self.assertEqual(self.run_script("uninstall").returncode, 0)
        self.assertEqual(os.listdir(self.path("mods")), ["other"])
        self.assertEqual(self.keys(), mine)
        self.assertFalse(os.path.exists(self.path("data", "mainframe", "backup")))

    def test_an_edited_mod_is_saved_before_it_is_replaced(self):
        self.run_script("install")
        self.write("mods/mainframe-strip/main.js", "my edit")
        r = self.run_script("install")
        self.assertIn("mods/mainframe-strip", r.stdout)
        self.assertNotEqual(self.read("mods/mainframe-strip/main.js"), "my edit")
        backup = self.path("data", "mainframe", "backup")
        with open(os.path.join(backup, os.listdir(backup)[0], "mods", "mainframe-strip", "main.js")) as f:
            self.assertEqual(f.read(), "my edit")

    def test_own_bindings_win_and_the_old_leaf_bindings_move_and_come_back(self):
        self.run_script("install")
        package = self.keys()["global"]
        leaf = next(k for k, a in package.items() if "mainframe-go-to-file" in json.dumps(a))
        self.run_script("uninstall")
        old = json.loads(json.dumps(package[leaf]).replace("mainframe-", ""))
        before = {"global": {leaf: old, "alt-q": "mine"}}
        self.write("keys.json", json.dumps(before))
        r = self.run_script("install")
        self.assertEqual(self.keys()["global"][leaf], package[leaf])
        self.assertEqual(self.keys()["global"]["alt-q"], "mine")
        self.assertIn("alt-q", r.stdout)
        self.run_script("uninstall")
        self.assertEqual(self.keys(), before)

    def test_what_the_person_changes_or_deletes_stays_theirs(self):
        self.run_script("install")
        keys = self.keys()
        ours = [k for k, a in keys["global"].items() if "mainframe-go-to-file" in json.dumps(a) or "mainframe-back-and-forward" in json.dumps(a)]
        rebound, deleted = ours[0], ours[1]
        keys["global"][rebound] = json.loads(json.dumps(keys["global"][rebound]).replace("mainframe-", ""))
        del keys["global"][deleted]
        self.write("keys.json", json.dumps(keys))
        for _ in range(2):
            self.run_script("install")
            self.assertEqual(self.keys(), keys)

    def test_customised_sections_of_the_old_mods_are_carried_over(self):
        before = {"mod:file-editor": {"alt-9": "file-editor.save"}}
        self.write("keys.json", json.dumps(before))
        self.run_script("install")
        self.run_script("install")
        self.assertEqual(self.keys()["mod:mainframe-file-editor"]["alt-9"], "mainframe-file-editor.save")
        self.assertEqual(self.keys()["mod:file-editor"], before["mod:file-editor"])
        self.run_script("uninstall")
        self.assertEqual(self.keys(), before)

    def test_a_damaged_file_stops_before_anything_is_written(self):
        for rel, text in [("keys.json", "{"), ("keys.json", "[]"), ("keys.json", '{"global": []}'),
                          ("data/mainframe/install.json", '{"units": []}'),
                          ("data/mainframe/install.json", '{"units": {"../victim": {}}, "keys": []}')]:
            with self.subTest(rel=rel, text=text):
                self.write(rel, text)
                r = self.run_script("install")
                self.assertEqual(r.returncode, 1)
                self.assertNotIn("Traceback", r.stderr)
                self.assertFalse(os.path.exists(self.path("mods")))
                os.remove(self.path(*rel.split("/")))

    @unittest.skipIf(sys.platform == "win32", "needs symlinks")
    def test_links_survive_and_their_targets_are_untouched(self):
        self.write("dotfiles/keys.json", "{}")
        os.symlink(self.path("dotfiles", "keys.json"), self.path("keys.json"))
        self.run_script("install")
        self.assertTrue(os.path.islink(self.path("keys.json")))
        os.rename(self.path("mods", "mainframe-strip"), self.path("checkout"))
        os.symlink(self.path("checkout"), self.path("mods", "mainframe-strip"))
        r = self.run_script("uninstall")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertFalse(os.path.lexists(self.path("mods", "mainframe-strip")))
        self.assertTrue(os.path.isfile(self.path("checkout", "main.js")))


if __name__ == "__main__":
    unittest.main()
