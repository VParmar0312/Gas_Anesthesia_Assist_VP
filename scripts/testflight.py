"""Run from any folder. Explicit commands only. No credentials or deployments during 'check'."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DEV = "ahcrfvhhxblbvpfqkjov"
PROFILE = "testflight"


def run(*args, cwd=ROOT, capture=False):
    return subprocess.run(args, cwd=cwd, check=True, text=True, stdout=subprocess.PIPE if capture else None).stdout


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


def require_clean():
    # Include untracked sources even if the user's Git config normally hides them.
    changes = run("git", "status", "--porcelain", "--untracked-files=all", capture=True).splitlines()
    if not changes:
        return
    extra = f"\n... and {len(changes) - 10} more" if len(changes) > 10 else ""
    sys.exit("Local changes found in the TestFlight checkout:\n" +
             "\n".join(changes[:10]) + extra +
             "\nKeep your edits. See ops/guides/TESTFLIGHT-LOOP.md for a separate clean checkout.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check", "deploy", "build"])
    action = parser.parse_args().action
    preflight()
    require_clean()
    if action == "check":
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
