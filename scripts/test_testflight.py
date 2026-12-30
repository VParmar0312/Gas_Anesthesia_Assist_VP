"""Test the Mac handoff without a login, deployment or submission."""
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
from pathlib import Path
import testflight as tf


class TestFlight(unittest.TestCase):
    def setUp(self):
        self.calls = []

        def fake(*args, cwd=tf.ROOT, capture=False, env=None):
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


class EngineTest(unittest.TestCase):
    """What a bundle's bytes say about its motion engine (craft program C0a step 3)."""

    def test_engine_is_read_from_the_bundle(self):
        legacy = b"\x00code " + tf.LEGACY_MARK + b" more"
        self.assertEqual(tf.engine_of(legacy), "legacy")
        for mark in tf.ENGINE_MARKS:
            self.assertEqual(tf.engine_of(b"code " + mark + b" more"), "reanimated")
            # The stand-in beside the engine's own code is neither: refuse it rather than guess.
            self.assertIsNone(tf.engine_of(legacy + mark))
        self.assertIsNone(tf.engine_of(b"no mark at all"))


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
        for name in (".gitignore", "scripts/testflight.py", "expo/eas.json", "expo/app.json"):
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(tf.ROOT / name, target)
        for name in ("supabase/functions/case-build/index.ts", "supabase/functions/_shared/caseBuild.json",
                     "expo/package-lock.json"):
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text('{"version":"test"}')
        # The Metro config as it is before the motion engine switch (craft unit C3.1) exists.
        (self.root / "expo/metro.config.js").write_text("module.exports = {};\n")
        self.git("init", "--quiet", "--initial-branch=main")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
        for tool in ("npm", "eas", "supabase", "npx", "bash", "node"):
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
    if [ "${0##*/} ${1-}" = "eas update" ]; then echo "eas saw profile=${EAS_BUILD_PROFILE-unset} variant=${APP_VARIANT-unset} mock=${EXPO_PUBLIC_ACGME_MOCK_ORIGIN-unset} dotenv=${EXPO_NO_DOTENV-unset} hash=${EAS_BUILD_GIT_COMMIT_HASH-unset}" >> "$CALLS"; fi
    if [ "$*" = "${NPM_FAILS-}" ]; then echo "stub: FAIL"; exit 1; fi
    if [ "$*" = ci ]; then mkdir -p node_modules; echo '{}' > node_modules/.package-lock.json; fi
    ;;
  bash)
    # The gate (scripts/gate.sh), run from the repository root.
    test -f expo/eas.json
    if [ -n "${GATE_FAILS-}" ]; then echo "stub: RED 12 of 13"; exit 1; fi
    ;;
  node)
    # The offline crisis check, run from the repository root on the gate's web export.
    test -f expo/eas.json
    if [ -n "${CRISIS_FAILS-}" ]; then echo "stub: OFFLINE CRISIS CHECK: FAIL"; exit 1; fi
    ;;
  npx) test -f eas.json
    echo "with profile=${EAS_BUILD_PROFILE-unset} engine=${GAS_MOTION_ENGINE-unset} mock=${EXPO_PUBLIC_ACGME_MOCK_ORIGIN-unset} variant=${APP_VARIANT-unset} url=${EXPO_PUBLIC_SUPABASE_URL-unset} probe=${EXPO_PUBLIC_GAS_CRASH_PROBE-unset} dotenv=${EXPO_NO_DOTENV-unset} hash=${EAS_BUILD_GIT_COMMIT_HASH-unset}" >> "$CALLS"
    if [ -n "${EXPORT_WRITES-}" ] && [ "$1 $2" = "expo export" ]; then echo changed >> eas.json; fi
    if [ -n "${MOCK_CHECK_WRITES-}" ] && [ "$1 $2" = "tsx scripts/release-mock-check.ts" ]; then echo late > "$4/written-during-the-check.txt"; fi
    if [ -n "${EXPORT_COMMITS-}" ] && [ "$1 $2" = "expo export" ]; then git -c user.name=Test -c user.email=test@example.invalid commit -q --allow-empty -m "a commit made while the checks ran"; fi
    if [ "$1 $2" = "expo export" ]; then
      out=
      while [ $# -gt 0 ]; do if [ "$1" = --output-dir ]; then out=$2; fi; shift; done
      mkdir -p "$out"
      printf '%s' '{"version":0,"bundler":"metro","fileMetadata":{"ios":{"bundle":"entry.hbc","assets":[]}}}' > "$out/metadata.json"
      printf 'bytecode %s bytecode' "${BUNDLE_HOLDS-Not installed in Gas (B-06i)}" > "$out/entry.hbc"
    fi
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
        for action in ("check", "deploy", "build", "update"):
            result = self.invoke(action)
            self.assertNotEqual(result.returncode, 0)
            for name in ("expo/extra.ts", "expo/staged.ts", "supabase/functions/case-build/index.ts"):
                self.assertIn(name, result.stderr)
            self.assertNotIn("not printed", result.stderr)
        self.assertFalse(self.calls.exists())

    # ---- update: over-the-air updates (craft program C0a step 3). It checks and prints; only the owner publishes.

    def update(self, *extra, **variables):
        self.calls.unlink(missing_ok=True)
        return subprocess.run([sys.executable, str(self.root / "scripts/testflight.py"), "update", *extra],
                              cwd=self.root.parent, env={**self.env, **variables}, text=True, capture_output=True)

    def out_dir(self, engine="legacy"):
        commit = self.git("rev-parse", "--short", "HEAD").strip()
        return self.root.resolve() / "scratch" / "updates" / f"{commit}-{engine}"

    def test_update_gates_checks_one_export_and_prints_the_command_without_publishing(self):
        # The caller's shell holds things an update must never carry: the mock origin, the variant, a stray
        # EXPO_PUBLIC_ switch, and a commit hash left by another tool.
        result = self.update(EXPO_PUBLIC_ACGME_MOCK_ORIGIN="http://127.0.0.1:8137", APP_VARIANT="development",
                             EXPO_PUBLIC_GAS_CRASH_PROBE="1", EAS_BUILD_GIT_COMMIT_HASH="f" * 40)
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.out_dir()
        seen = (f"with profile=testflight engine=legacy mock=unset variant=unset url=https://{tf.DEV}.supabase.co "
                "probe=unset dotenv=1 hash=unset")
        self.assertEqual(self.calls.read_text().splitlines(), [
            "npm ci",
            f"bash scripts/gate.sh . {out / 'gate'} legacy",
            "node scripts/offline-crisis-check.js expo/dist",
            f"npx expo export --output-dir {out / 'export.unchecked'} --dump-assetmap --platform ios --clear", seen,
            f"npx tsx scripts/release-mock-check.ts --dir {out / 'export.unchecked'}", seen])
        # The export takes the name the command uses only after every check passed.
        self.assertFalse((out / "export.unchecked").exists())
        runtime = json.loads((self.root / "expo/app.json").read_text())["expo"]["runtimeVersion"]
        head = self.git("rev-parse", "HEAD").strip()
        checked = json.loads((out / "checked.json").read_text())
        self.assertEqual((checked["commit"], checked["engine"], checked["runtimeVersion"], checked["channel"]),
                         (head, "legacy", runtime, "testflight"))
        self.assertRegex(checked["exportSha256"], "^[0-9a-f]{64}$")
        # It never runs eas: it prints one command for the owner, which publishes that export and bundles nothing.
        self.assertIn("Nothing was published.", result.stdout)
        command = result.stdout.strip().splitlines()[-1]
        self.assertIn("eas update --channel testflight --environment production --platform ios --skip-bundler "
                      f"--input-dir {shlex.quote(str(out / 'export'))} ", command)
        self.assertIn(f"runtime {runtime}", command)
        self.assertEqual(self.git("status", "--porcelain"), "")
        return command, out

    def publish(self, command):
        """Run the printed command as the owner would, against the stand-in eas. Returns (exit code, eas lines)."""
        self.calls.unlink(missing_ok=True)
        done = subprocess.run(["sh", "-c", command], cwd=self.root.parent, text=True, capture_output=True,
                              env={**self.env, "APP_VARIANT": "development", "EAS_BUILD_GIT_COMMIT_HASH": "f" * 40,
                                   "EXPO_PUBLIC_ACGME_MOCK_ORIGIN": "http://127.0.0.1:8137"})
        lines = self.calls.read_text().splitlines() if self.calls.exists() else []
        return done.returncode, lines, done.stdout

    def test_the_printed_command_publishes_only_what_was_checked(self):
        command, out = self.test_update_gates_checks_one_export_and_prints_the_command_without_publishing()
        # On the checked commit, with a clean tree and the checked bytes: eas runs once, as a testflight build's
        # config, with nothing of the caller's variant, mock origin or stray commit hash.
        code, lines, _ = self.publish(command)
        self.assertEqual(code, 0)
        self.assertEqual(len([c for c in lines if c.startswith("eas update ")]), 1)
        self.assertIn("eas saw profile=testflight variant=unset mock=unset dotenv=1 hash=unset", lines)
        # A new file in the checkout: refused, eas not run.
        (self.root / "expo/new.ts").write_text("x")
        code, lines, said = self.publish(command)
        self.assertEqual((code, lines), (1, []))
        self.assertIn("changed since the checks", said)
        (self.root / "expo/new.ts").unlink()
        # The export's bytes changed after the checks (the tree is clean: scratch/ is ignored): refused.
        bundle = out / "export" / "entry.hbc"
        kept = bundle.read_bytes()
        bundle.write_bytes(kept + b" one more byte")
        self.assertEqual(self.publish(command)[:2], (1, []))
        bundle.write_bytes(kept)
        self.assertEqual(self.publish(command)[0], 0)
        # Any other file of the export changed (the list of what to upload), or a file added: refused too.
        meta = out / "export" / "metadata.json"
        text = meta.read_text()
        meta.write_text(text + " ")
        self.assertEqual(self.publish(command)[:2], (1, []))
        meta.write_text(text)
        (out / "export" / "extra.bin").write_bytes(b"x")
        self.assertEqual(self.publish(command)[:2], (1, []))
        (out / "export" / "extra.bin").unlink()
        self.assertEqual(self.publish(command)[0], 0)
        # Another commit: refused.
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-q", "--allow-empty", "-m", "moved")
        self.assertEqual(self.publish(command)[:2], (1, []))

    def test_a_failed_second_run_leaves_nothing_an_older_command_can_publish(self):
        command, out = self.test_update_gates_checks_one_export_and_prints_the_command_without_publishing()
        result = self.update(BUNDLE_HOLDS="ReanimatedModule")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((out / "export").exists(), "the failed run's export never takes the published name")
        self.assertEqual(self.publish(command)[:2], (1, []))

    def test_update_stops_when_the_checkout_changes_while_the_checks_run(self):
        # A tracked file written during the export: the tree is no longer the one that was gated.
        result = self.update(EXPORT_WRITES="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Local changes found", result.stderr)
        self.assertNotIn("eas update", result.stdout)
        self.git("checkout", "--", "expo/eas.json")
        # A commit made during the export: the gate ran on another commit.
        result = self.update(EXPORT_COMMITS="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("moved to another commit", result.stderr)
        self.assertNotIn("eas update", result.stdout)
        self.assertFalse((self.out_dir() / "export").exists())

    def test_update_stops_when_the_export_changes_while_it_is_checked(self):
        # S-827: a file written into the export after its digest was taken means the checks did not see these bytes.
        result = self.update(MOCK_CHECK_WRITES="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("The export changed while it was being checked", result.stderr)
        self.assertNotIn("eas update", result.stdout)
        self.assertFalse((self.out_dir() / "checked.json").exists())

    def test_update_stops_when_the_offline_crisis_check_fails(self):
        result = self.update(CRISIS_FAILS="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("node stopped (exit 1)", result.stderr)
        self.assertFalse([c for c in self.calls.read_text().splitlines() if c.startswith("npx")])
        self.assertNotIn("eas update", result.stdout)

    def test_update_is_made_from_main_only(self):
        self.git("checkout", "-q", "-b", "claude/craft-c4")
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("from main only", result.stderr)
        self.assertFalse(self.calls.exists())

    def test_update_stops_on_a_red_gate(self):
        result = self.update(GATE_FAILS="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("bash stopped (exit 1)", result.stderr)
        self.assertFalse([c for c in self.calls.read_text().splitlines() if c.startswith("npx")])
        self.assertNotIn("eas update", result.stdout)

    def test_update_stops_when_the_export_is_not_the_engine_asked_for(self):
        result = self.update(BUNDLE_HOLDS="ReanimatedModule")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Engine check failed", result.stderr)
        self.assertIn("reads as reanimated", result.stderr)
        self.assertNotIn("eas update", result.stdout)
        self.assertFalse((self.out_dir() / "checked.json").exists())

    def test_update_refuses_the_reanimated_engine_until_the_switch_exists(self):
        result = self.update("--engine", "reanimated")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("C3.1", result.stderr)
        self.assertFalse(self.calls.exists())
        # With the switch in the Metro config, the engine is asked for, exported with it and read back from the bundle.
        (self.root / "expo/metro.config.js").write_text("// reads process.env.GAS_MOTION_ENGINE\nmodule.exports = {};\n")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qam", "the engine switch")
        result = self.update("--engine", "reanimated", BUNDLE_HOLDS="ReanimatedModule")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("engine=reanimated", self.calls.read_text())
        self.assertIn("GAS_MOTION_ENGINE=reanimated ", result.stdout)
        # A legacy bundle offered as reanimated is refused the same way.
        result = self.update("--engine", "reanimated")
        self.assertIn("reads as legacy", result.stderr)

    def test_update_needs_a_hand_set_runtime_string(self):
        app = json.loads((self.root / "expo/app.json").read_text())
        app["expo"]["runtimeVersion"] = {"policy": "appVersion"}
        (self.root / "expo/app.json").write_text(json.dumps(app))
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qam", "a policy object")
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("runtimeVersion", result.stderr)
        self.assertFalse(self.calls.exists())


class GateTest(unittest.TestCase):
    """scripts/gate.sh itself, run for real with stand-ins for npm, npx and node (no step does any work)."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home = Path(temp.name)
        self.checkout = home / "Gas checkout"
        (self.checkout / "expo/node_modules").mkdir(parents=True)
        (self.checkout / "expo/package.json").write_text("{}")
        self.out = home / "out dir"
        bin_dir = home / "bin"
        bin_dir.mkdir()
        for tool in ("npm", "npx", "node"):
            stub = bin_dir / tool
            stub.write_text("""#!/bin/sh
case "${0##*/} $*" in
  "$FAIL_STEP") echo "stub: failed"; exit 1 ;;
  "$SLOW_STEP") sh -c "sleep 4; echo late > '$LATE_MARK'" ;;
  "$TRAP_STEP") trap 'exit 0' TERM; sleep 30 & wait ;;
esac
case "$*" in *review-journeys*) if [ -n "${STOPS-}" ]; then echo "STOP at step 3"; fi ;; esac
exit 0
""")
            stub.chmod(0o755)
        self.env = {**os.environ, "PATH": str(bin_dir) + os.pathsep + os.environ["PATH"], "FAIL_STEP": "", "SLOW_STEP": "", "TRAP_STEP": "",
                    "LATE_MARK": str(home / "late-mark")}

    def gate(self, *args, **variables):
        return subprocess.run(["bash", str(tf.ROOT / "scripts/gate.sh"), *args], text=True, capture_output=True,
                              env={**self.env, **variables})

    def test_green_only_when_all_thirteen_steps_pass(self):
        result = self.gate(str(self.checkout), str(self.out), "legacy")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("GREEN 13 of 13", result.stdout)
        self.assertIn("engine: legacy", result.stdout)
        self.assertEqual(len([l for l in result.stdout.splitlines() if " rc=0 " in l]), 13)
        self.assertFalse((self.out / ".running").exists())
        # One failing step: red, with that step named.
        result = self.gate(str(self.checkout), str(self.out), FAIL_STEP="npm test")
        self.assertEqual(result.returncode, 1)
        self.assertIn("test rc=1", result.stdout)
        self.assertIn("RED 12 of 13", result.stdout)
        self.assertNotIn("GREEN", result.stdout)
        # C1.3: the budget step is two checks; either one failing fails the step, and the count stays thirteen.
        for check in ("node scripts/surface-budget.js expo/dist", "node scripts/unit-wrap-check.js expo/dist --port 0"):
            result = self.gate(str(self.checkout), str(self.out), FAIL_STEP=check)
            self.assertEqual(result.returncode, 1, check)
            self.assertIn("budget rc=1", result.stdout)
            self.assertIn("RED 12 of 13", result.stdout)
        # C3.1, C3.5: so are the flow and ios steps: the walk, the motions and the swipes; the export and what its bundle holds.
        for step, check in (("flow", "node scripts/flow-audit.js expo/dist --port 8312"),
                            ("flow", "node scripts/motion-check.js expo/dist --port 0"),
                            ("flow", "node scripts/swipe-check.js expo/dist"),
                            ("ios", f"npx expo export --platform ios --output-dir {self.out}/dist-ios"),
                            ("ios", f"node {self.checkout}/scripts/engine-check.js {self.out}/dist-ios")):
            result = self.gate(str(self.checkout), str(self.out), FAIL_STEP=check)
            self.assertEqual(result.returncode, 1, check)
            self.assertIn(f"{step} rc=1", result.stdout)
            self.assertIn("RED 12 of 13", result.stdout)
        # Thirteen green steps and a stopped journey are still red.
        result = self.gate(str(self.checkout), str(self.out), STOPS="1")
        self.assertEqual(result.returncode, 1)
        self.assertIn("RED: 13 steps green, but 1 journey STOP lines", result.stdout)

    def test_a_step_over_its_time_limit_fails_the_gate(self):
        result = self.gate(str(self.checkout), str(self.out), SLOW_STEP="npm run lint", GATE_STEP_SECONDS="1")
        self.assertEqual(result.returncode, 1)
        self.assertRegex(result.stdout, r"lint rc=(?!0 )\d+ ")
        self.assertIn("RED 12 of 13", result.stdout)
        # The step's children stop with it: nothing the slow step would have written later appears.
        time.sleep(5)
        self.assertFalse((self.out.parent / "late-mark").exists())

    def test_a_step_that_exits_0_when_stopped_at_the_limit_still_fails(self):
        result = self.gate(str(self.checkout), str(self.out), TRAP_STEP="npm run lint", GATE_STEP_SECONDS="1")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("lint rc=124 ", result.stdout)
        self.assertIn("RED 12 of 13", result.stdout)

    def test_wrong_arguments_and_a_second_gate_on_one_folder_are_refused(self):
        self.assertEqual(self.gate().returncode, 2)
        self.assertEqual(self.gate(str(self.checkout), str(self.out), "fast").returncode, 2)
        self.assertEqual(self.gate(str(self.checkout / "none"), str(self.out)).returncode, 2)
        (self.out / ".running").mkdir(parents=True)
        result = self.gate(str(self.checkout), str(self.out))
        self.assertEqual(result.returncode, 2)
        self.assertIn("another gate is writing", result.stderr)
        self.assertFalse((self.out / "summary.txt").exists())


if __name__ == "__main__":
    unittest.main()
