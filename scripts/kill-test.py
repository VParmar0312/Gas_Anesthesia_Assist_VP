#!/usr/bin/env python3
"""S-345: the kill tests of ops/guides/DEVICE-SMOKE.md on an iPhone simulator, with the development build only.

    python3 scripts/kill-test.py note   <simulator id>            a note typed in Start a case, not started
    python3 scripts/kill-test.py log    <simulator id> [--on log] the first write of that part after Log case
    python3 scripts/kill-test.py submit <simulator id>            as the mock ACGME server receives Submit
    python3 scripts/kill-test.py state  <simulator id>            only print what is stored (or --dir <folder>)

Metro with the mock runs first (cd expo && npm run sim:metro). Each kill point loads the synthetic demo scene, in place of
what the development build holds, opens the screen and says what to tap: simctl cannot tap. It kills the app, reads the
app's storage folder, opens the app again, reads the folder again, prints both and compares them with the guide.

--on      the part whose first write kills the app: pages, log, trash, filing, or any (default: log). The lines printed as
          OK or FAIL are written for log; with another part, read the stored state yourself
--metro   the development server (default http://localhost:8081)
--mock    the mock ACGME server (default http://127.0.0.1:8137)
--wait    seconds to wait for the taps (default 180)

Exit 0: as expected. Exit 1: something differs or cannot be read, or nothing was seen to kill on. Exit 2: bad arguments.
Which key holds what is asked of scripts/case-storage.js, so this file names no key.
"""
import argparse
import glob
import hashlib
import json
import os
import signal
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
APP = "app.rork.anesthassist-medical-suite.dev"
PAGE = "case-demo-lap-chole"  # the planned case of the demo scene (expo/content/devScenes.ts)
PARTS = ("pages", "log", "trash", "filing")


def node(command, text=""):
    run = subprocess.run(["node", os.path.join(HERE, "case-storage.js"), command], input=text, text=True, capture_output=True)
    if run.returncode:
        sys.exit(f"case-storage.js {command}: {run.stderr.strip()}")
    return json.loads(run.stdout)


def simctl(*args, check=True):
    run = subprocess.run(["xcrun", "simctl", *args], text=True, capture_output=True)
    if check and run.returncode:
        sys.exit(f"simctl {' '.join(args)}: {run.stderr.strip()}")
    return run.stdout


# ---- the storage folder (AsyncStorage on iOS: a value of 1,024 characters or less is inside manifest.json) ----
def file_of(key):
    return hashlib.md5(key.encode()).hexdigest()


def read_folder(folder):
    """{key: text}, None for a key that is listed but whose file is gone."""
    with open(os.path.join(folder, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    texts = {}
    for key, value in manifest.items():
        if value is None:
            try:
                with open(os.path.join(folder, file_of(key)), encoding="utf-8") as f:
                    value = f.read()
            except FileNotFoundError:
                pass
        texts[key] = value
    return texts


def stamps(folder):
    out = {}
    with os.scandir(folder) as entries:
        for e in entries:
            try:
                s = e.stat()
                out[e.name] = (s.st_mtime_ns, s.st_ino, s.st_size)
            except FileNotFoundError:
                pass
    return out


def record_of(text):
    try:
        value = json.loads(text)
        return value if isinstance(value, dict) else {}
    except (TypeError, ValueError):
        return {}


class Watch:
    """Sees which case parts are written: an old store by its key, a record by the part of it that changed."""

    def __init__(self, folder):
        self.folder, self.keys = folder, node("keys")
        self.parts = {key: part for part, key in self.keys["old"].items()}
        numbers = (f"{self.keys['record']}{n:06d}" for n in range(1, 5001))
        self.known = {*self.parts, *numbers}
        self.names = {file_of(k): k for k in self.known}
        self.texts, self.stamps = read_folder(folder), stamps(folder)

    def changed(self):
        """[(key, parts)] written since the last call."""
        now = stamps(self.folder)
        names = [n for n, s in now.items() if self.stamps.get(n) != s]
        self.stamps, found = now, {self.names[n] for n in names if n in self.names}
        texts = {}
        for key in found:
            try:
                with open(os.path.join(self.folder, file_of(key)), encoding="utf-8") as f:
                    texts[key] = f.read()
            except FileNotFoundError:
                pass
        if "manifest.json" in names:  # short values are written there
            try:
                with open(os.path.join(self.folder, "manifest.json"), encoding="utf-8") as f:
                    texts.update({k: v for k, v in json.load(f).items() if v is not None and k in self.known and v != self.texts.get(k)})
            except (FileNotFoundError, ValueError):
                self.stamps.pop("manifest.json", None)  # caught while it was replaced: look again
        out = []
        for key, text in texts.items():
            if key in self.parts:
                out.append((key, [self.parts[key]]))
            else:
                new, old = record_of(text), record_of(self.texts.get(key))
                out.append((key, [p for p, field in self.keys["fields"].items() if new.get(field) != old.get(field)]))
            self.texts[key] = text
        return out


def wait_for_write(folder, on, seconds, kill):
    """Kills on the first write of the part. Returns the writes seen, the last one being the one killed on; [] if none."""
    watch, seen, end = Watch(folder), [], time.time() + seconds
    say("armed")
    while time.time() < end:
        for key, parts in watch.changed():
            seen.append((key, parts))
            if parts and (on == "any" or on in parts):
                kill()
                return seen
        time.sleep(0.001)
    return []


# ---- the simulator ----
class Simulator:
    def __init__(self, udid, metro):
        self.udid, self.metro = udid, metro
        simctl("boot", udid, check=False)
        simctl("bootstatus", udid, "-b")
        data = simctl("get_app_container", udid, APP, "data").strip()
        self.where = os.path.join(data, "Library", "Application Support", "*", "RCTAsyncLocalStorage_V1")

    def folder(self):
        found = glob.glob(self.where)
        if not found:
            sys.exit(f"no storage folder at {self.where}")
        return found[0]

    def pid(self):
        for line in simctl("spawn", self.udid, "launchctl", "list").splitlines():
            if APP in line and line.split()[0].isdigit():
                return int(line.split()[0])
        return None

    def runs(self):
        """Gas's JavaScript is running on this simulator: Metro lists it. False for the development launcher or a white screen."""
        name = next(d["name"] for ds in json.loads(simctl("list", "devices", "-j"))["devices"].values() for d in ds if d["udid"] == self.udid)
        with urllib.request.urlopen(self.metro + "/json/list", timeout=5) as r:
            return any(e.get("appId") == APP and e.get("deviceName") == name for e in json.load(r))

    def notify(self, *args):
        simctl("spawn", self.udid, "notifyutil", *args, check=False)

    def unlock(self, seconds):
        """The app lock asks for Face ID; answer it with a match while the app starts."""
        end = time.time() + seconds
        while time.time() < end:
            self.notify("-p", "com.apple.BiometricKit_Sim.pearl.match")
            time.sleep(2)

    def open(self, link):
        simctl("openurl", self.udid, link)

    def start(self):
        self.notify("-s", "com.apple.BiometricKit.enrollmentChanged", "1")
        self.notify("-p", "com.apple.BiometricKit.enrollmentChanged")
        simctl("terminate", self.udid, APP, check=False)
        simctl("launch", self.udid, APP)
        time.sleep(3)
        self.open("exp+anesthassist-medical-suite://expo-development-client/?url=" + urllib.parse.quote(self.metro, safe=""))
        self.unlock(15)

    def seed(self):
        """The demo scene. It is in when the folder was written, has been quiet for about 6 s and holds the planned case."""
        was = last = stamps(self.folder())
        self.open("gas-anesthesia://dev/seed?scene=demo")
        quiet = 0
        for _ in range(60):
            self.unlock(1)
            now = stamps(self.folder())
            quiet, last = (quiet + 1 if now == last and now != was else 0), now
            if quiet >= 3:
                s = summary(self.folder())
                if [(p["id"], p["logged"]) for p in s["pages"]] == [(PAGE, False)] and len(s["filing"]) == len(s["log"]) - 1:
                    return
        sys.exit("the demo scene was not stored within 2 minutes")


def summary(folder):
    return node("summary", json.dumps(read_folder(folder)))


def submits(mock):
    with urllib.request.urlopen(mock + "/mock/state", timeout=2) as r:
        return json.load(r)["submits"]


# ---- what is expected ----
def say(line):
    print(line, flush=True)


def show(title, s):
    states = {}
    for state in s["filing"].values():
        states[state] = states.get(state, 0) + 1
    pages = ", ".join(f"{p['label']} {'logged' if p['logged'] else 'planned'}" for p in s["pages"]) or "none"
    say(f"{title}: {s['source']}; case pages: {pages}; log {len(s['log'])} ({len(set(s['log']))} labels); "
        f"Trash {len(s['trash'])}; filings {states or 'none'}; not readable {len(s['unread'])}"
        + (f" ({', '.join(map(str, s['unread']))})" if s["unread"] else ""))


def judge(point, before, at_kill, after, label=None, sent=None):
    """[(ok, line)]. `sent`: the mock's submits before, at the kill and after reopening."""
    rest = lambda s, *without: {k: v for k, v in s.items() if k not in without}
    if point == "note":
        return [(at_kill == before, "at the kill: no case, log entry or receipt was added or changed"),
                (after == before, "after reopening: the same")]
    if point == "log":
        page = lambda s: [p["logged"] for p in s["pages"] if p["label"] == label]
        whole = before["source"] == "records"  # the four old stores are written one after the other
        return [(at_kill["log"] == [*before["log"], label], f"at the kill: {label} is in the log once, after the others"),
                (page(at_kill) == [True], "at the kill: its page is marked logged too, in the same write") if whole else
                (page(at_kill) == [False] and at_kill["pages"] == before["pages"], "at the kill: its page still says Planned"),
                (rest(at_kill, "log", "pages") == rest(before, "log", "pages"), "at the kill: Trash and receipts unchanged"),
                (rest(after, "pages") == rest(at_kill, "pages"), "after reopening: log, Trash and receipts are as at the kill"),
                (page(after) == [True], "after reopening: its page is marked logged" if whole else "S-252 repair after reopening: its page is marked logged")]
    held = {**before["filing"], label: "submitted"}
    return [(at_kill["filing"] == held, f"at the kill: {label} is saved as submitted, no other receipt changed"),
            (rest(at_kill, "filing") == rest(before, "filing"), "at the kill: pages, log and Trash unchanged"),
            (sent[1] == sent[0] + 1, f"at the kill: the mock has one more submit ({sent[0]} to {sent[1]})"),
            (after == at_kill, "after reopening: the same"),
            (sent[2] == sent[1], f"after reopening: no second submit ({sent[2]})")]


def run(args):
    sim = Simulator(args.udid, args.metro)
    sim.start()
    sim.seed()
    before, was = summary(sim.folder()), read_folder(sim.folder())
    show("before", before)
    pid = sim.pid()
    if not pid:
        sys.exit("the app is not running")
    kill = lambda: os.kill(pid, signal.SIGKILL)
    label, sent = None, None
    if args.point == "note":
        sim.open("gas-anesthesia://case/new")
        say("Type a synthetic note in Start a case. Do not start the case. Then press Return here.")
        if not sys.stdin.readline():
            sys.exit("no Return came, so nothing was killed")
        kill()
        say(f"killed pid {pid} with the note typed")
    elif args.point == "log":
        label = next(p["label"] for p in before["pages"] if p["id"] == PAGE)
        sim.open(f"gas-anesthesia://case/{PAGE}")
        say(f"Tap Case done · log it, then Log case, within {args.wait} s. The app is killed on the first write of: {args.on}")
        seen = wait_for_write(sim.folder(), args.on, args.wait, kill)
        if not seen:
            sys.exit(f"no write of {args.on} seen in {args.wait} s, so nothing was killed")
        say(f"killed pid {pid} on {args.on}; writes seen: " + "; ".join(f"{k} ({', '.join(p) or 'no part changed'})" for k, p in seen))
    else:
        label = next((c for c in before["log"] if before["filing"].get(c, "ready") == "ready"), None)
        first = submits(args.mock)
        sim.open(f"gas-anesthesia://file/{label}")
        say(f"File {label} on the mock and tap Submit, within {args.wait} s. The app is killed as the mock receives it.")
        end = time.time() + args.wait
        while submits(args.mock) == first:
            if time.time() > end:
                sys.exit(f"no submit reached the mock in {args.wait} s, so nothing was killed")
            time.sleep(0.002)
        kill()
        sent = [first, submits(args.mock)]
        say(f"killed pid {pid} as the mock received a submit")
    time.sleep(1)
    if sim.pid() == pid:
        sys.exit("the app is still running")
    at_kill = summary(sim.folder())
    show("at the kill", at_kill)
    keys = read_folder(sim.folder())
    say("keys changed since the scene was loaded: " + (", ".join(sorted(k for k in {**keys, **was} if keys.get(k) != was.get(k))) or "none"))
    sim.start()
    sim.open("gas-anesthesia://today")
    sim.unlock(10)
    if not sim.pid():
        sys.exit("the app did not open again")
    loaded = sim.runs()
    after = summary(sim.folder())
    show("after reopening", after)
    shot = os.path.join(tempfile.gettempdir(), f"gas-kill-{args.point}.png")
    simctl("io", args.udid, "screenshot", shot, check=False)
    say(f"look at {shot}: Gas is open on Today")
    if sent:
        sent.append(submits(args.mock))
    results = [(loaded, "after reopening: Gas itself runs, not only its process"), *judge(args.point, before, at_kill, after, label, sent),
               (not at_kill["unread"] and not after["unread"], "at the kill and after reopening: everything can be read")]
    for ok, line in results:
        say(f"{'OK  ' if ok else 'FAIL'} {line}")
    return 0 if all(ok for ok, _ in results) else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("point", choices=("note", "log", "submit", "state"))
    p.add_argument("udid", nargs="?")
    p.add_argument("--on", choices=(*PARTS, "any"), default="log")
    p.add_argument("--dir")
    p.add_argument("--metro", default="http://localhost:8081")
    p.add_argument("--mock", default="http://127.0.0.1:8137")
    p.add_argument("--wait", type=int, default=180)
    args = p.parse_args()
    if not args.udid and not (args.point == "state" and args.dir):
        p.error("the simulator id is needed (xcrun simctl list devices)")
    if args.point == "state":
        folder = args.dir or Simulator(args.udid, args.metro).folder()
        stored = summary(folder)
        show("stored", stored)
        return 1 if stored["unread"] else 0
    return run(args)


if __name__ == "__main__":
    sys.exit(main())
