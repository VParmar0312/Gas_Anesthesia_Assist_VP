/**
 * S-821 (D-07): a fatal error's text goes into the phone's crash report and, with the next update check, to Expo. So what
 * leaves JavaScript is the kind of error and where in the code, never its words. Every name here is invented.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { withholdWords, withoutWords } from "../services/crashText";
import { phone } from "./helpers/installedErrors";
import { throwSites } from "./helpers/throwSites";

const root = join(__dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const all = (e: Error) => JSON.stringify([e.name, e.message, e.stack, (e as { componentStack?: string }).componentStack, String(e), Object.entries(e)]);
const TYPED = "Quillfeather, MRN 7654321, difficult airway";
const SECRET = /quillfeather|7654321|airway/i;
const GATE = "services/crashGate.native.ts";
const HANDLERS = "src/private/renderer/errorhandling/ErrorHandlers.js";
const HERMES = `SyntaxError: JSON Parse error: Unexpected token: ${TYPED}
    at parse (native)
    at readNote (address at /var/containers/Bundle/Application/0A1B/Gas.app/main.jsbundle:1:2345)
    ... skipping 12 frames
    at anonymous (address at /var/containers/Bundle/Application/0A1B/Gas.app/main.jsbundle:1:99)`;

/** An error as Hermes makes it: the parser quotes what it was given. */
const parseError = () => Object.assign(new SyntaxError(`JSON Parse error: Unexpected token: ${TYPED}`), { stack: HERMES });

test("S-821: the kind and the place go on, and none of the words", () => {
  const e = parseError();
  const safe = withoutWords(e);
  assert.ok(safe instanceof Error);
  assert.equal(safe.name, "SyntaxError");
  assert.equal(safe.message, "at readNote (address at main.jsbundle:1:2345), at anonymous (address at main.jsbundle:1:99)");
  assert.doesNotMatch(all(safe), SECRET);
  assert.match(e.message, SECRET, "the error itself is as it was: a screen that catches it still reads it");
  assert.equal(e.stack, HERMES);
  assert.equal(all(withoutWords(safe)), all(safe), "a second gate changes nothing");
});

test("S-821: words are left out wherever an error can hold them", () => {
  const odd = (more: object) => Object.assign(new Error(TYPED), more);
  const cases: [string, unknown][] = [
    ["lines that look like code", new Error(`${TYPED}\n    at Quillfeather (note.js:1:2)\nQuillfeather\n   at Quillfeather`)],
    ["the name", odd({ name: TYPED })],
    ["a name that ends as a kind does", odd({ name: "Quillfeather MRN 7654321 Error" })],
    ["a field", odd({ note: TYPED, code: "7654321", cause: new Error(TYPED) })],
    ["React's stack", odd({ componentStack: `\n${TYPED}\n    at Capture (address at /x/main.jsbundle:1:20)` })],
    ["a place's own words", odd({ stack: `Error: ${TYPED}\n    at Quillfeather, MRN 7654321 (/x/Quillfeather 7654321.js:1:2)` })],
    ["a stack that is only words", odd({ stack: TYPED })],
    ["words of a message changed since", odd({ message: "x", stack: `Error: ${TYPED}\n    at Quillfeather (Quillfeather.js:1:2)\nand more\n    at save (main.jsbundle:1:3)` })],
    ["a string", TYPED],
    ["an object", { message: TYPED, name: TYPED, stack: TYPED }],
    ["a list", [TYPED]],
    ["words React Native asks to have shown", odd({ jsEngine: TYPED, preventSymbolication: true, isComponentError: true })],
  ];
  for (const [what, e] of cases) assert.doesNotMatch(all(withoutWords(e)), SECRET, what);
  assert.equal(withoutWords(TYPED).message, "not an Error but string");
  assert.equal(withoutWords(null).message, "not an Error but null");
  assert.equal(withoutWords(undefined).message, "not an Error but undefined");
  assert.match((withoutWords(cases.find(([what]) => what === "React's stack")![1]) as { componentStack?: string }).componentStack!, /^\n    at Capture \(address at main\.jsbundle:1:20\)$/);
  assert.equal((withoutWords(odd({ type: "warn" })) as { type?: string }).type, "warn", "React Native keeps such an error out of its reports");
});

test("S-821: an error that cannot be read is still reported, and a long one costs no time", () => {
  const hostile = new Proxy({}, { get: () => { throw new Error(TYPED); } });
  assert.doesNotMatch(all(withoutWords(hostile)), SECRET);
  assert.equal(withoutWords(hostile).message, "no place known");
  for (const text of [" ".repeat(2_000), "a".repeat(10_000), `    at ${" (".repeat(5_000)}`, "    at x (y:1:1".repeat(800), "\n".repeat(10_000), "    at a (b:1:2)\n".repeat(700)]) {
    const e = Object.assign(new Error(text), { name: text, componentStack: text });
    for (const stack of [text, `Error: ${text}\n${text}`]) {
      e.stack = stack;
      // The processor's own time, the quickest of three: a clock would count the waiting on a busy computer (S-826).
      const took = Math.min(...[1, 2, 3].map(() => {
        const from = process.cpuUsage();
        withoutWords(e);
        const { user, system } = process.cpuUsage(from);
        return (user + system) / 1000;
      }));
      assert.ok(took < 100, `${text.slice(0, 20)} took ${took} ms`);
    }
  }
});

test("S-821: each way still ends where it did, with the same fatal mark", () => {
  const got: [string, unknown, unknown][] = [];
  let global: (e: unknown, f?: boolean) => void = (e, f) => void got.push(["global", e, f]);
  const reporter = { handleException: (e: unknown, f?: boolean) => void got.push(["reporter", e, f]) };
  const console = { error: (...a: unknown[]) => void got.push(["error", a, undefined]), warn: (...a: unknown[]) => void got.push(["warn", a, undefined]) };
  withholdWords({ errorUtils: { getGlobalHandler: () => global, setGlobalHandler: (h) => (global = h) }, reporter, console });
  global(parseError(), true);
  reporter.handleException(parseError(), false);
  console.error(TYPED, parseError(), { note: TYPED }, 7654321);
  console.warn(TYPED);
  assert.deepEqual(got.map(([way, , fatal]) => [way, fatal]), [["global", true], ["reporter", false], ["error", undefined], ["warn", undefined]]);
  for (const [way, e] of got.slice(0, 2)) assert.doesNotMatch(all(e as Error), SECRET, way);
  const [words, error, thing, number] = got[2][1] as [string, Error, string, string];
  assert.deepEqual([words, thing, number], ["(string left out)", "(object left out)", "(number left out)"]);
  assert.equal(error.name, "SyntaxError");
  assert.doesNotMatch(all(error), SECRET);
  assert.doesNotThrow(() => withholdWords({}), "a runtime without them starts all the same");
});

/** Each way an uncaught error reaches the native side, through React Native's own installed code. */
const ways: Record<string, (p: ReturnType<typeof phone>) => void> = {
  "a timer, a press or a file that fails to load": (p) => p.world.ErrorUtils.reportFatalError(parseError()),
  "a render or an effect no boundary catches": (p) => p.rn(HANDLERS).onUncaughtError(parseError(), { componentStack: `\n    at ${TYPED} (x.js:1:2)` }),
  "a string thrown in a render": (p) => p.rn(HANDLERS).onUncaughtError(TYPED, { componentStack: "" }),
  "one a boundary caught": (p) => p.rn(HANDLERS).onCaughtError(parseError(), { componentStack: "" }),
  "one React can go on from": (p) => p.rn(HANDLERS).onRecoverableError(parseError(), { componentStack: "" }),
  "console.error with an error": (p) => p.console.error(parseError()),
  "console.error with words": (p) => p.console.error("Could not keep", TYPED, { note: TYPED }),
};
const FATAL = Object.keys(ways).slice(0, 3);
const attempt = (way: (p: ReturnType<typeof phone>) => void, p: ReturnType<typeof phone>) => {
  try {
    way(p);
  } catch {
    // In Release the native side ends the app here; the stand-in does not.
  }
  return p;
};

for (const [name, way] of Object.entries(ways))
  test(`S-821, React Native as installed: ${name}`, () => {
    for (const loading of [false, true]) {
      const where = loading ? "while the bundle loads" : "in the running app";
      const old = attempt(way, phone({ loading }));
      assert.match(JSON.stringify([old.told, old.logged]), SECRET, `without the gate the words go on (${where})`);
      const p = phone({ loading });
      p.load(GATE);
      attempt(way, p);
      assert.doesNotMatch(JSON.stringify([p.told, p.logged]), SECRET, where);
      const fatal = (x: typeof p) => x.told.filter((t) => t.isFatal).length;
      assert.equal(fatal(p), fatal(old), `a crash is still a crash (${where})`);
      if (FATAL.includes(name)) assert.ok(fatal(old) >= 1, where);
    }
  });

test("S-821: a fatal one names its kind and place to the native side, so a crash can still be looked up", () => {
  const p = phone();
  p.load(GATE);
  p.world.ErrorUtils.reportFatalError(parseError());
  assert.equal(p.told.length, 1);
  assert.match(p.told[0].message, /^SyntaxError: at readNote \(address at main\.jsbundle:1:2345\)/);
  assert.equal(p.told[0].isFatal, true);
});

test("S-821: in development the whole message stays on the developer's screen", () => {
  const p = phone({ dev: true });
  p.load(GATE);
  p.world.ErrorUtils.reportFatalError(parseError());
  assert.match(JSON.stringify(p.told), SECRET);
});

test("S-821: the gate is the first code of the app, and the web has none", () => {
  assert.equal(JSON.parse(read("package.json")).main, "index.ts");
  assert.deepEqual([...read("index.ts").matchAll(/^import "([^"]+)";$/gm)].map((m) => m[1]), ["./services/crashGate", "expo-router/entry"]);
  const from = (path: string) => [...read(path).matchAll(/\bfrom "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(from(GATE), ["react-native/Libraries/Core/ExceptionsManager", "./crashText"], "nothing else runs before it");
  assert.deepEqual(from("services/crashText.ts"), []);
  assert.deepEqual(read("services/crashGate.ts").match(/^(?!\s*(?:\/?\*|\/\/)).+$/gm), ["export {};"]);
});

test("S-821: React Native and expo-updates still work as the gate was written for", () => {
  const rn = "node_modules/react-native";
  const files = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? (/^(?:__\w+__|node_modules)$/.test(d.name) ? [] : files(`${dir}/${d.name}`)) : [`${dir}/${d.name}`]);
  const js = ["Libraries", "src"].flatMap((d) => files(`${rn}/${d}`)).filter((f) => f.endsWith(".js"));
  const having = (what: RegExp, from: string[]) => from.filter((f) => what.test(read(f))).map((f) => f.replace(`${rn}/`, "")).sort();
  assert.deepEqual(
    having(/\bhandleException\b/, js),
    ["Libraries/Core/ExceptionsManager.js", "Libraries/Core/ReactFiberErrorDialog.js", "Libraries/Core/setUpErrorHandling.js", "Libraries/LogBox/Data/LogBoxData.js", "Libraries/promiseRejectionTrackingOptions.js", HANDLERS].sort(),
    "a new way out needs the gate too",
  );
  for (const f of having(/\bhandleException\b/, js).filter((x) => !x.endsWith("Core/ExceptionsManager.js")))
    assert.doesNotMatch(read(`${rn}/${f}`), /(?<!ExceptionsManager\.)\bhandleException\(|\{\s*handleException/, `${f} reads the reporter's own property each time`);
  assert.deepEqual(having(/\.reportException\(/, js), ["Libraries/Core/ExceptionsManager.js", "src/private/specs_DEPRECATED/modules/NativeExceptionsManager.js"]);
  // Rejections nobody handles are followed in development alone.
  const inDev = (text: string) => text.split(/^\s*if \(__DEV__\) \{$/m);
  for (const f of [`${rn}/Libraries/Core/polyfillPromise.js`, `${rn}/Libraries/Promise.js`, "node_modules/@expo/metro-runtime/src/index.ts"]) {
    const [before, after] = inDev(read(f));
    assert.doesNotMatch(before, /rejection-tracking|RejectionTrack/, f);
    assert.match(after, /rejection-tracking|RejectionTrack/, f);
  }
  // The native reader of raw errors stays off.
  assert.match(read(`${rn}/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h`), /useAlwaysAvailableJSErrorHandling\(\) override \{\s*return false;/);
  assert.deepEqual(
    having(/useAlwaysAvailableJSErrorHandling\(\) override/, files(`${rn}/ReactCommon/react/featureflags`).filter((f) => f.endsWith(".h"))),
    ["ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h", "ReactCommon/react/featureflags/ReactNativeFeatureFlagsDynamicProvider.h"],
  );
  // What the gate is for: the text is still written down and still sent.
  assert.match(read("node_modules/expo-updates/ios/EXUpdates/AppLoader/FileDownloader.swift"), /forHTTPHeaderField: "Expo-Fatal-Error"/);
});

/**
 * What an error of Gas's own says beside words written in the code, each read at its source. None is a case, a note or
 * typed text. A new one is read before it is added here; one that would quote such text says it without.
 */
const READ: Record<string, [string, ...string[]]> = {
  // Names, limits and units written in the code.
  "app/attending/[id].tsx": ["to.problem: typedProblem's one sentence", "MAX_PREFS"],
  "app/my-checklists/[id].tsx": ["MAX_ITEMS"],
  "content/caseSetups.ts": ["s.id: a set-up of the index"],
  "content/cases.ts": ["id: a rule of ACGME's table"],
  "content/devScenes.ts": ["today: this day, in check builds"],
  "content/tools.ts": ["unit", 'fmt(pA, "mmHg"): a pressure the calculator worked out', "c.label.toLowerCase()"],
  "features/dev/crashProbe.ts": ["site: one of CRASH_SITES, in check builds"],
  "utils/anesthesiaMachine.ts": ["name", "min", "max"],
  "utils/calculations.ts": ["label", "min", "max", "name"],
  "utils/drip.ts": ["what"],
  "utils/electrolytes.ts": ["name", "min", "max"],
  "utils/neuraxial.ts": ["what"],
  "utils/opioids.ts": ["to.name: a drug of the table"],
  "utils/perfusion.ts": ["name", "min", "max"],
  "utils/respiratory.ts": ["name", "min", "max"],
  "utils/teg.ts": ["k: a field of the input"],
  // Sentences written elsewhere in the code.
  "app/account.tsx": ["r.text: authFailureText and services/account.ts, never the server's words or the address"],
  "features/AppLock.tsx": ["NOT_CHANGED"],
  "features/SiriInbox.tsx": ['r.problems.join(", "): the fields that are missing'],
  "features/case/AddToThisCase.tsx": ["problem: prefProblem's; the one word it quotes is on the list in toneRules.ts"],
  "features/filing/useSpellings.ts": ["NOT_CHANGED"],
  "features/log/StartingTotalsSheet.tsx": ["why: a requirement's title and a count of cases, or the day's own sentence", "titleOf(at): a requirement's title"],
  "features/preferences/useRestoreBackup.ts": [
    "caseText(problems)!: thrown only for the case records as a whole, so counts alone",
    '[...said, ...toCheckLine(), (e as Error).message].join(" "): counts, and an error of this list',
  ],
  "features/schedule/ConnectSchedule.tsx": ["r.message: scheduleFeedCore.ts, the calendar's host alone"],
  "services/attendingNotes.ts": ["no: prefProblem's, as above", "WHY[r.why]"],
  "services/backup.ts": ["storageText(names, caseRecords.problems())!: names of stores, counts, and a case's label (G-, five characters)"],
  "services/caseRecords.ts": ["UNREADABLE", "NOT_SAVED", "LIVE_AGAIN", "PAGE_AGAIN"],
  "services/gasStorage.ts": ["NOT_SAVED"],
  "services/logTrash.ts": ["LIVE_AGAIN", "RESTORE_CHANGED"],
  "services/pickText.ts": ["refused: refusePicked's, a size at most, not the file's name"],
  "services/store.ts": ["NOT_SAVED", "read.error: the phone's own words for a file it could not read", "OLDER_UNREAD", "NOT_COPIED"],
  "services/workspaceLog.ts": ["NOT_CHANGED"],
};
/** An error handed to a promise's catch, thrown on as it came. */
const THROWN_ON = new Set(["features/filing/useSpellings.ts", "services/caseChange.ts", "services/caseRecords.ts", "services/gasStorage.ts"]);

const unread = (file: string, text: string) =>
  throwSites(file, text).open.filter((s) => !(READ[file] ?? []).some((r) => r === s.of || r.startsWith(`${s.of}: `)) && !(s.of === "e" && THROWN_ON.has(file)));

test("S-821: no message of Gas's own errors holds a case, a note or typed text", () => {
  const dirs = ["app", "components", "constants", "content", "features", "modules", "services", "shims", "utils", "index.ts"];
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", ...dirs], { cwd: root, encoding: "utf8" })
    .split("\n").filter((f) => /\.(?:tsx?|js)$/.test(f) && !f.endsWith(".d.ts"));
  let sites = 0;
  const open: string[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const text = read(file);
    const found = throwSites(file, text);
    sites += found.all;
    found.open.forEach((s) => seen.add(`${file} ${s.of}`));
    unread(file, text).forEach((s) => open.push(`${s.file}:${s.line} ${s.of}`));
  }
  assert.ok(sites > 200, `the scan found ${sites} places`);
  assert.deepEqual(open, []);
  const gone = Object.entries(READ).flatMap(([file, list]) => list.filter((r) => ![...seen].some((s) => s.startsWith(`${file} `) && (r === s.slice(file.length + 1) || r.startsWith(`${s.slice(file.length + 1)}: `)))).map((r) => `${file} ${r}`));
  assert.deepEqual(gone, [], "read before, and no longer there");
});

test("S-821: the scan finds typed text however it gets into a message", () => {
  const found = (code: string) => unread("services/new.ts", code).map((s) => s.of);
  assert.deepEqual(found("throw Error(`Could not keep ${note}`)"), ["note"]);
  assert.deepEqual(found('throw new TypeError("Not a number: " + c.note.trim())'), ["c.note.trim()"]);
  assert.deepEqual(found('const e = new Error(ok ? "Fine" : typed); throw e'), ["typed", "e"]);
  assert.deepEqual(found("Promise.reject(typed); reject(new InputError(typed)); throw typed"), ["typed", "typed", "typed"]);
  assert.deepEqual(found('throw new Error("Not saved.", { cause: note })'), ["{ cause: note }"]);
  assert.deepEqual(found('try { f() } catch (e) { throw e } throw Error(ok ? "One" : "Two " + "three")'), []);
  // As the code was: a file's name, and an attending's.
  assert.deepEqual(unread("app/(tabs)/log/rotations.tsx", "throw Error(`${f.name} has no calendar events.`)").length, 1);
  assert.deepEqual(unread("services/attendingNotes.ts", "throw Error(WHY[r.why](name))").length, 1);
});
