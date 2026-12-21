import os, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "post-install.py")

PRISTINE = [
    'const DIFF = "git-diff", DIFF_OPEN = "git-diff.open";',
    'const SEARCH = "project-search", ASK = "project-search.toggle-ask";',
    'node?.content?.mod === "file-explorer"',
    'setShared("file-explorer.reveal"',
]


class PostInstall(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = tmp.name
        self.editor = os.path.join(self.home, "mods", "file-editor", "main.js")
        self.theme = os.path.join(self.home, "themes", "mainframe.json")

    def write_editor(self, lines):
        os.makedirs(os.path.dirname(self.editor), exist_ok=True)
        with open(self.editor, "wb") as f:
            f.write("\n".join(lines).encode() + b"\n")

    def read(self, path):
        with open(path, "rb") as f:
            return f.read()

    def run_script(self, *args):
        return subprocess.run([sys.executable, "-B", SCRIPT, "--home", self.home, *args], capture_output=True, text=True)

    def test_wires_all_and_reruns_without_change(self):
        self.write_editor(PRISTINE)
        self.assertEqual(self.run_script().returncode, 0)
        wired = self.read(self.editor)
        self.assertEqual(wired.count(b"mainframe-"), 6)
        self.assertNotIn(b"\r", wired)
        self.assertTrue(os.path.isfile(self.theme))
        self.assertEqual(self.run_script().returncode, 0)
        self.assertEqual(self.read(self.editor), wired)

    def test_drifted_string_costs_only_itself(self):
        self.write_editor(['const DIFF = "renamed-upstream";', *PRISTINE[1:]])
        r = self.run_script()
        self.assertEqual(r.returncode, 1)
        self.assertIn("NOT wired: " + PRISTINE[0], r.stdout)
        self.assertNotIn("NOT wired: " + PRISTINE[1], r.stdout)
        self.assertIn(b"mainframe-project-search", self.read(self.editor))
        self.assertIn(b"mainframe-file-explorer.reveal", self.read(self.editor))
        self.assertTrue(os.path.isfile(self.theme))

    def test_missing_editor_still_installs_theme(self):
        self.assertEqual(self.run_script().returncode, 1)
        self.assertTrue(os.path.isfile(self.theme))

    def test_bad_theme_keeps_the_old_one_and_still_wires(self):
        self.write_editor(PRISTINE)
        os.makedirs(os.path.dirname(self.theme))
        with open(self.theme, "w") as f:
            f.write('{"old": true}')
        page = os.path.join(self.home, "login.html")
        with open(page, "w") as f:
            f.write("<html>")
        self.assertEqual(self.run_script("--theme", page).returncode, 1)
        self.assertEqual(self.read(self.theme), b'{"old": true}')
        self.assertIn(b"mainframe-git-diff", self.read(self.editor))


if __name__ == "__main__":
    unittest.main()
