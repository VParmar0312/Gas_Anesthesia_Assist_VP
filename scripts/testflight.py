"""Run from any folder. Explicit commands only. No credentials or deployments during 'check'.

  python3 scripts/testflight.py check                    verify the checkout and the release bundle (local only)
  python3 scripts/testflight.py deploy                   deploy case-build to gas-dev
  python3 scripts/testflight.py build                    build and upload the TestFlight build
  python3 scripts/testflight.py update [--engine legacy] check and export an over-the-air update, then print the one
                                                         command that publishes that export. It never publishes: only
                                                         the owner does (ops/guides/TESTFLIGHT-LOOP.md, "Updates").
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DEV = "ahcrfvhhxblbvpfqkjov"
PROFILE = "testflight"
# Over-the-air updates go to this channel only (craft program C0a step 3). The store profile has updates switched off.
CHANNEL = "testflight"
ENGINES = ("legacy", "reanimated")
# How a bundle shows its motion engine. Plain ASCII strings are stored as plain bytes in Hermes bytecode too.
# Legacy: the stand-in that gesture-handler's optional Reanimated requests resolve to (expo/shims/notInstalled.js,
# B-06i) is in the bundle, and the native module names that only Reanimated's and Worklets' own code holds are not.
LEGACY_MARK = b"Not installed in Gas (B-06i)"
ENGINE_MARKS = (b"ReanimatedModule", b"WorkletsModule")
MOCK_VARIABLE = "EXPO_PUBLIC_ACGME_MOCK_ORIGIN"
# Names taken out of the environment of every check and of the export, besides every EXPO_PUBLIC_ name.
LEFT_OUT = {"APP_VARIANT", "EAS_BUILD_GIT_COMMIT_HASH", "EAS_BUILD_PROFILE", "GAS_MOTION_ENGINE"}
# The EAS environment whose server-side variables `eas update` loads. A testflight build is a store build, and eas-cli
# gives a store build with no "environment" in its profile the production environment, so an update uses the same.
ENVIRONMENT = "production"


def run(*args, cwd=ROOT, capture=False, env=None):
    return subprocess.run(args, cwd=cwd, check=True, text=True, stdout=subprocess.PIPE if capture else None, env=env).stdout


def profile_env():
    """The variables the testflight build profile gives a build (eas.json: base, then testflight)."""
    config = json.loads((ROOT / "expo/eas.json").read_text())["build"]
    return {**config.get("base", {}).get("env", {}), **config.get(PROFILE, {}).get("env", {})}


def preflight():
    for name in ("supabase/functions/case-build/index.ts", "supabase/functions/_shared/caseBuild.json",
                 "expo/package-lock.json", "expo/eas.json"):
        if not (ROOT / name).is_file():
            sys.exit(f"Missing {name} in {ROOT}. Use a fresh copy of Gas main.")
    config = json.loads((ROOT / "expo/eas.json").read_text())["build"]
    # TestFlight builds use the `testflight` profile on gas-dev; `production` points at gas-prod (D-68, GAS2-PROD-2).
    testflight = config.get(PROFILE, {})
    env = {**config.get("base", {}).get("env", {}), **testflight.get("env", {})}
    if testflight.get("extends") != "base" or env.get("EXPO_PUBLIC_SUPABASE_URL") != f"https://{DEV}.supabase.co":
        sys.exit("The TestFlight profile no longer points at gas-dev. Review the target before continuing.")
    version = json.loads((ROOT / "supabase/functions/_shared/caseBuild.json").read_text())["version"]
    commit = run("git", "rev-parse", "--short", "HEAD", capture=True).strip()
    print(f"Gas {commit} · {ROOT}\nTestFlight → gas-dev ({DEV}) · {version}", flush=True)
    return commit


def require_clean():
    # Include untracked sources even if the user's Git config normally hides them.
    changes = run("git", "status", "--porcelain", "--untracked-files=all", capture=True).splitlines()
    if not changes:
        return
    extra = f"\n... and {len(changes) - 10} more" if len(changes) > 10 else ""
    sys.exit("Local changes found in the TestFlight checkout:\n" +
             "\n".join(changes[:10]) + extra +
             "\nKeep your edits. See ops/guides/TESTFLIGHT-LOOP.md for a separate clean checkout.")


def installed():
    # npm writes node_modules/.package-lock.json last, so a missing one is an install that never finished, and one older
    # than package-lock.json is an install from before the lockfile changed (a pull).
    marker = ROOT / "expo/node_modules/.package-lock.json"
    return marker.is_file() and marker.stat().st_mtime_ns >= (ROOT / "expo/package-lock.json").stat().st_mtime_ns


def engine_switch_built():
    """True once expo/metro.config.js reads GAS_MOTION_ENGINE (craft program C3.1). Until then every bundle is legacy."""
    return "GAS_MOTION_ENGINE" in (ROOT / "expo/metro.config.js").read_text()


def bundles_of(export):
    """The JavaScript bundles an export publishes, from its metadata.json."""
    meta = json.loads((export / "metadata.json").read_text())
    files = [export / platform["bundle"] for platform in meta.get("fileMetadata", {}).values() if platform.get("bundle")]
    if not files:
        sys.exit(f"The export in {export} names no bundle. Nothing to publish.")
    return files


def engine_of(data):
    """The engine a bundle was built with, read from its bytes: "legacy", "reanimated", or None when it is neither."""
    stand_in = LEGACY_MARK in data
    engine_code = any(mark in data for mark in ENGINE_MARKS)
    if stand_in and not engine_code:
        return "legacy"
    if engine_code and not stand_in:
        return "reanimated"
    return None


def assert_engine(export, engine):
    """Stop unless every bundle in the export was built with the engine asked for."""
    bundles = bundles_of(export)
    for bundle in bundles:
        found = engine_of(bundle.read_bytes())
        if found != engine:
            sys.exit(f"Engine check failed: {bundle.name} reads as {found or 'neither engine'}, "
                     f"but --engine {engine} was asked for. Nothing was published.")
    print(f"Engine in the export: {engine} (read from {len(bundles)} bundle)", flush=True)


# One line per file of an export ("<sha256>  ./<path>", paths in byte order), hashed again: the same string from the
# shell (in the printed command) and from Python (export_digest), so the command can prove the export is unchanged.
EXPORT_DIGEST_SH = 'find . -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | cut -d" " -f1'


def export_digest(export):
    files = sorted(("./" + p.relative_to(export).as_posix() for p in export.rglob("*") if p.is_file()),
                   key=lambda s: s.encode())
    listing = "".join(f"{hashlib.sha256((export / f).read_bytes()).hexdigest()}  {f}\n" for f in files)
    return hashlib.sha256(listing.encode()).hexdigest()


def update_runtime(engine):
    """What must hold before anything is installed, gated or exported. Returns the runtime string."""
    branch = run("git", "branch", "--show-current", capture=True).strip()
    if branch != "main":
        sys.exit(f"An update is made from main only; this checkout is on {branch or 'no branch'}. "
                 "Run step 1 of ops/guides/TESTFLIGHT-LOOP.md first: it puts this folder on the newest main.")
    if engine != "legacy" and not engine_switch_built():
        sys.exit("--engine reanimated is not available yet: the motion engine switch arrives with craft unit C3.1. "
                 "Until then every update is built with --engine legacy.")
    runtime = json.loads((ROOT / "expo/app.json").read_text())["expo"].get("runtimeVersion")
    if not isinstance(runtime, str):
        sys.exit("expo/app.json has no hand-set runtimeVersion string. An update without one could reach a build that "
                 "lacks a native module it needs.")
    return runtime


def known_env(extra=None):
    """The caller's environment without anything that could change what is checked or bundled: every EXPO_PUBLIC_
    value, the variant, and a commit, profile or engine left over from another tool. .env files are not read."""
    env = {k: v for k, v in os.environ.items() if not k.startswith("EXPO_PUBLIC_") and k not in LEFT_OUT}
    env["EXPO_NO_DOTENV"] = "1"
    env.update(extra or {})
    return env


def update(commit, engine):
    """Gate, export with the testflight variables, check that export, and print the command that publishes it."""
    runtime = update_runtime(engine)
    # The one commit everything below is about. If the checkout moves while the checks run, nothing is offered.
    head = run("git", "rev-parse", "HEAD", capture=True).strip()
    out = ROOT / "scratch" / "updates" / f"{commit}-{engine}"
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    # 1. The whole gate on this commit (13 steps). A red gate stops here.
    run("bash", "scripts/gate.sh", ".", str(out / "gate"), engine, env=known_env())
    # 2. On the web export the gate just made: every crisis protocol 2 taps from a cold start with the network refused.
    run("node", "scripts/offline-crisis-check.js", "expo/dist",
        env=known_env({"NODE_PATH": str(ROOT / "expo" / "node_modules")}))
    # 3. The export that will be published: the testflight profile's variables and the engine, nothing else from the
    #    shell. The flags are the ones `eas update` itself gives `expo export`, without source maps (they hold source
    #    text). It is made under another name, and takes the name the publish command uses only once it has passed.
    variables = {**profile_env(), "EAS_BUILD_PROFILE": PROFILE, "GAS_MOTION_ENGINE": engine}
    env = known_env({**variables, "NODE_ENV": "production"})
    unchecked = out / "export.unchecked"
    run("npx", "expo", "export", "--output-dir", str(unchecked), "--dump-assetmap", "--platform", "ios", "--clear",
        cwd=ROOT / "expo", env=env)
    before = export_digest(unchecked)
    # 4. That same export holds no mock ACGME origin (S-165, threat-model row T21).
    run("npx", "tsx", "scripts/release-mock-check.ts", "--dir", str(unchecked), cwd=ROOT / "expo", env=env)
    # 5. And it was built with the engine asked for.
    assert_engine(unchecked, engine)
    require_clean()
    if run("git", "rev-parse", "HEAD", capture=True).strip() != head:
        sys.exit("The checkout moved to another commit while the checks ran, so they were not all made on one commit. "
                 "Nothing was published. Run update again.")
    export = out / "export"
    unchecked.rename(export)
    digest = export_digest(export)
    if digest != before:
        sys.exit("The export changed while it was being checked, so the checks were not made on these bytes. "
                 "Nothing was published. Run update again.")
    (out / "checked.json").write_text(json.dumps(
        {"commit": head, "engine": engine, "runtimeVersion": runtime, "channel": CHANNEL,
         "environment": ENVIRONMENT, "exportSha256": digest}, indent=2) + "\n")
    # `eas update` reads the app config again when it publishes (the runtime string, the build profile and the commit
    # in the update come from that moment) and it does not refuse a changed tree. So the command first checks that
    # the commit, the tree and every file of the export are the ones checked here, and gives the config the same
    # variables.
    guard = " && ".join([
        f'[ "$(git rev-parse HEAD)" = {head} ]',
        '[ -z "$(git status --porcelain --untracked-files=all)" ]',
        f'[ "$(cd {shlex.quote(str(export))} && {EXPORT_DIGEST_SH})" = {digest} ]',
    ]) + ' || { echo "The checkout or the export changed since the checks. Run update again."; exit 1; }'
    publish = " ".join(
        ["env"] + [f"-u {name}" for name in sorted(LEFT_OUT - set(variables)) + [MOCK_VARIABLE]] +
        ["EXPO_NO_DOTENV=1"] + [f"{k}={shlex.quote(v)}" for k, v in sorted(variables.items())] +
        ["eas", "update", "--channel", CHANNEL, "--environment", ENVIRONMENT, "--platform", "ios", "--skip-bundler",
         "--input-dir", shlex.quote(str(export)), "--message", shlex.quote(f"{commit} {engine} runtime {runtime}")])
    command = f"(cd {shlex.quote(str(ROOT / 'expo'))} && {guard}; {publish})"
    print("\n".join([
        "",
        f"Checked: gate GREEN 13 of 13, crisis pages offline, no mock origin, engine {engine}. Export: {export}",
        f"Commit {commit} · runtime {runtime} · channel {CHANNEL} · export sha256 {digest[:16]}",
        "",
        "Nothing was published. Only you publish (ops/guides/TESTFLIGHT-LOOP.md, \"Updates\"). Before you do:",
        f"- the build on your phone has runtime {runtime} (ops/BATON.md names each build's runtime string; a build with",
        "  another string ignores this update);",
        "- this session made no native change and added no surface outside the app;",
        "- you are not in the middle of a case, a filing or a crisis event (the update loads at the next cold start);",
        f"- once, before your first update: `eas env:list {ENVIRONMENT}` (run in expo/) shows no APP_VARIANT, EAS_BUILD_PROFILE,",
        "  EAS_BUILD_GIT_COMMIT_HASH or EXPO_PUBLIC_ name. A value stored on EAS would override the ones in this command.",
        "",
        "To publish exactly this export (no second bundling), run:",
        "",
        command,
        "",
    ]), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("action", choices=["check", "deploy", "build", "update"])
    parser.add_argument("--engine", choices=ENGINES, default="legacy",
                        help="motion engine of the update's bundle (update only; default legacy)")
    args = parser.parse_args()
    action = args.action
    commit = preflight()
    require_clean()
    if action == "check":
        # S-222: a release export must not carry the mock ACGME origin (expo/scripts/release-mock-check.ts). The guide
        # runs `check` first, after a clone or a pull, so install when the packages do not match the lockfile.
        if not installed():
            run("npm", "ci", cwd=ROOT / "expo")
        run("npm", "run", "release:mock-check", cwd=ROOT / "expo")
        return
    if action == "update":
        update_runtime(args.engine)
        for tool in ("npm", "npx", "bash", "node"):
            if not shutil.which(tool):
                sys.exit(f"Missing {tool}. See ops/guides/TESTFLIGHT-LOOP.md.")
        if not installed():
            run("npm", "ci", cwd=ROOT / "expo")
        update(commit, args.engine)
        return
    for tool in (["supabase"] if action == "deploy" else ["npm", "eas"]):
        if not shutil.which(tool):
            sys.exit(f"Missing {tool}. See ops/guides/TESTFLIGHT-LOOP.md.")
    if action == "deploy":
        help_text = run("supabase", "functions", "deploy", "--help", capture=True)
        target = f"--remote={DEV}" if "--remote" in help_text else f"--project-ref={DEV}"
        # case-build checks the signed-in user itself. This helper targets gas-dev only.
        run("supabase", "functions", "deploy", "case-build", target, "--no-verify-jwt")
    else:
        run("npm", "ci", cwd=ROOT / "expo")
        run("npm", "run", "check", cwd=ROOT / "expo")
        require_clean()
        run("eas", "build", "--platform", "ios", "--profile", PROFILE, "--auto-submit-with-profile", PROFILE,
            cwd=ROOT / "expo")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as err:
        sys.exit(f"{err.cmd[0]} stopped (exit {err.returncode}). No further steps ran.")
