"""Test the Mac handoff without a login, deployment or submission."""
import json
import os
import shutil
import subprocess
import sys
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
        with patch.object(tf, "installed", return_value=True):
            self.invoke("check")
        self.assertEqual(self.calls, [
            (("git", "rev-parse", "--short", "HEAD"), tf.ROOT),
            (("git", "status", "--porcelain", "--untracked-files=all"), tf.ROOT),
            (("npm", "run", "release:mock-check"), tf.ROOT / "expo")])

    def test_deploy(self):
        for flag in ["--remote", "--project-ref"]:
            self.help = flag
            self.invoke("deploy")
            self.assertEqual(self.calls[-1], (("supabase", "functions", "deploy", "case-build",
                                              flag + "=" + tf.DEV, "--no-verify-jwt"), tf.ROOT))

    def test_real_eas_json_passes(self):
        # Regression: the real eas.json has production on gas-prod (D-68); the helper must still accept it.
        self.invoke("check")
        self.assertTrue(self.calls)

    def test_build(self):
        self.invoke("build")
        self.assertEqual(self.calls[-4:], [
            (("npm", "ci"), tf.ROOT / "expo"), (("npm", "run", "check"), tf.ROOT / "expo"),
            (("git", "status", "--porcelain", "--untracked-files=all"), tf.ROOT),
            (("eas", "build", "--platform", "ios", "--profile", "testflight", "--auto-submit-with-profile", "testflight"),
             tf.ROOT / "expo")])

    def test_edits_during_checks_stop_upload(self):
        with patch.object(tf, "run", side_effect=["abc", "", "", "", " M expo/app.json"]) as run:
            with self.assertRaisesRegex(SystemExit, "expo/app.json"):
                self.invoke("build")
            self.assertEqual([call.args[0] for call in run.call_args_list], ["git", "git", "npm", "npm", "git"])

    def test_dirty(self):
        with patch.object(tf, "run", side_effect=["abc", " M file"]), self.assertRaisesRegex(SystemExit, "Local changes"):
            self.invoke("deploy")

    def test_missing_or_wrong_target(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(tf, "ROOT", Path(tmp)):
            with self.assertRaisesRegex(SystemExit, "Missing"):
                self.invoke("deploy")
        with patch.object(json, "loads", return_value={"build": {"testflight": {}, "base": {"env": {}}}}):
            with self.assertRaisesRegex(SystemExit, "gas-dev"):
                self.invoke("build")
        # A testflight profile that overrides the URL to another project must also stop (D-68).
        prod = {"build": {"base": {"env": {"EXPO_PUBLIC_SUPABASE_URL": f"https://{tf.DEV}.supabase.co"}},
                          "testflight": {"extends": "base", "env": {"EXPO_PUBLIC_SUPABASE_URL": "https://other.supabase.co"}}}}
        with patch.object(json, "loads", return_value=prod):
            with self.assertRaisesRegex(SystemExit, "gas-dev"):
                self.invoke("build")
        self.assertFalse(self.calls)


class CheckoutTest(unittest.TestCase):
    """Exercise the helper from outside a real Git checkout with offline stand-ins for all cloud tools."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home = Path(temp.name)
        self.root = home / "Gas TestFlight"
        self.root.mkdir()
        self.bin = home / "bin"
        self.bin.mkdir()
        self.calls = home / "commands"
        self.env = {**os.environ, "HOME": str(home), "GIT_CONFIG_NOSYSTEM": "1",
                    "PATH": str(self.bin) + os.pathsep + os.environ["PATH"], "CALLS": str(self.calls)}
        for key in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_CONFIG_GLOBAL"):
            self.env.pop(key, None)
        for name in (".gitignore", "scripts/testflight.py", "expo/eas.json"):
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(tf.ROOT / name, target)
        for name in ("supabase/functions/case-build/index.ts", "supabase/functions/_shared/caseBuild.json",
                     "expo/package-lock.json"):
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text('{"version":"test"}')
        self.git("init", "--quiet")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
        for tool in ("npm", "eas", "supabase"):
            stub = self.bin / tool
            stub.write_text("""#!/bin/sh
set -eu
echo "${0##*/} $*" >> "$CALLS"
case "${0##*/}" in
  supabase)
    test -f supabase/functions/case-build/index.ts
    if [ "$3" = --help ]; then echo --remote; exit 0; fi
    mkdir -p supabase/.temp
    echo latest > supabase/.temp/cli-latest
    echo '{}' > supabase/.temp/linked-project.json
    ;;
  npm|eas) test -f eas.json
    if [ "$*" = "${NPM_FAILS-}" ]; then echo "stub: FAIL"; exit 1; fi
    if [ "$*" = ci ]; then mkdir -p node_modules; echo '{}' > node_modules/.package-lock.json; fi
    ;;
esac
""")
            stub.chmod(0o755)

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.root, env=self.env, text=True)

    def invoke(self, action):
        return subprocess.run([sys.executable, str(self.root / "scripts/testflight.py"), action],
                              cwd=self.root.parent, env=self.env, text=True, capture_output=True)

    def test_build_after_deploy(self):
        for step in ("check", "deploy", "build"):
            result = self.invoke(step)
            self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((self.root / "supabase/.temp/cli-latest").is_file())
        self.assertTrue((self.root / "supabase/.temp/linked-project.json").is_file())
        self.assertEqual(self.git("status", "--porcelain"), "")
        self.assertEqual(self.calls.read_text().splitlines()[-3:], [
            "npm ci", "npm run check",
            "eas build --platform ios --profile testflight --auto-submit-with-profile testflight"])

    def test_check_fails_when_the_mock_check_fails(self):
        # S-222: a release bundle that carries the mock ACGME origin fails `check`, with the check's own lines shown.
        self.env["NPM_FAILS"] = "run release:mock-check"
        result = self.invoke("check")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("stub: FAIL", result.stdout)
        self.assertIn("npm stopped (exit 1)", result.stderr)

    def check_calls(self):
        self.calls.unlink(missing_ok=True)
        result = self.invoke("check")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git("status", "--porcelain"), "")
        return self.calls.read_text().splitlines()

    def test_check_installs_when_the_install_does_not_match_the_lockfile(self):
        # The guide's step 1 clones or pulls main, then runs `check`, before anything else has run npm ci.
        install, no_install = ["npm ci", "npm run release:mock-check"], ["npm run release:mock-check"]
        self.assertEqual(self.check_calls(), install, "a fresh clone")
        self.assertEqual(self.check_calls(), no_install, "already installed")
        (self.root / "expo/package-lock.json").write_text('{"version":"pulled"}')
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qam", "a pull")
        self.assertEqual(self.check_calls(), install, "the pull changed the lockfile")
        self.assertEqual(self.check_calls(), no_install, "installed again")

    def test_check_installs_over_an_unfinished_install(self):
        # An npm ci that was stopped leaves node_modules without the file npm writes last.
        (self.root / "expo/node_modules/some-package").mkdir(parents=True)
        self.assertEqual(self.check_calls(), ["npm ci", "npm run release:mock-check"])

    def test_real_edits_still_stop_every_action(self):
        (self.root / "expo/extra.ts").write_text("not printed")
        (self.root / "supabase/functions/case-build/index.ts").write_text("not printed")
        (self.root / "expo/staged.ts").touch()
        self.git("add", "expo/staged.ts")
        self.git("config", "status.showUntrackedFiles", "no")
        for action in ("check", "deploy", "build"):
            result = self.invoke(action)
            self.assertNotEqual(result.returncode, 0)
            for name in ("expo/extra.ts", "expo/staged.ts", "supabase/functions/case-build/index.ts"):
                self.assertIn(name, result.stderr)
            self.assertNotIn("not printed", result.stderr)
        self.assertFalse(self.calls.exists())


if __name__ == "__main__":
    unittest.main()
