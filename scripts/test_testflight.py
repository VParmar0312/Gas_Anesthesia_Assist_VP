"""Test the Mac handoff without a login, deployment or submission."""
import json
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path
import testflight as tf


class TestFlight(unittest.TestCase):
    def setUp(self):
        self.calls = []

        def fake(*args, cwd=tf.ROOT, capture=False):
            self.calls.append((args, cwd))
            if args[0] == "supabase":
                return self.help
            return ""

        self.help = "--remote"
        for p in [patch.object(tf, "run", fake), patch.object(tf.shutil, "which", return_value=True),
                  patch.object(tf, "print", create=True)]:
            p.start()
            self.addCleanup(p.stop)

    def invoke(self, action):
        with patch("sys.argv", ["testflight.py", action]):
            tf.main()

    def test_check_is_local(self):
        self.invoke("check")
        self.assertEqual([a[0] for a, _ in self.calls], ["git"])

    def test_deploy(self):
        for flag in ["--remote", "--project-ref"]:
            self.help = flag
            self.invoke("deploy")
            self.assertEqual(self.calls[-1], (("supabase", "functions", "deploy", "case-build",
                                              flag + "=" + tf.DEV, "--no-verify-jwt"), tf.ROOT))

    def test_build(self):
        self.invoke("build")
        self.assertEqual(self.calls[-3:], [
            (("npm", "ci"), tf.ROOT / "expo"), (("npm", "run", "check"), tf.ROOT / "expo"),
            (("eas", "build", "--platform", "ios", "--profile", "production", "--auto-submit"), tf.ROOT / "expo")])

    def test_dirty(self):
        with patch.object(tf, "run", side_effect=["abc", " M file"]), self.assertRaisesRegex(SystemExit, "Local changes"):
            self.invoke("deploy")

    def test_missing_or_wrong_target(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(tf, "ROOT", Path(tmp)):
            with self.assertRaisesRegex(SystemExit, "Missing"):
                self.invoke("deploy")
        with patch.object(json, "loads", return_value={"build": {"production": {}, "base": {"env": {}}}}):
            with self.assertRaisesRegex(SystemExit, "gas-dev"):
                self.invoke("build")
        self.assertFalse(self.calls)


if __name__ == "__main__":
    unittest.main()
