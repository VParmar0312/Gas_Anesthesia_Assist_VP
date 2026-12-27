/**
 * S-858 (1), S-144: a failing assert.ok with no message is printed within seconds. Node writes the missing message by
 * reading the call back from the test file, and on a file tsx runs as one long line that read can go on for minutes
 * with nothing printed (tests/helpers/assertGuard.cjs says how). The guard writes the message itself.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileText, ROOT } from "./helpers/source";

const GUARD = join(ROOT, "tests/helpers/assertGuard.cjs");
const { calledAt } = createRequire(__filename)(GUARD) as { calledAt: (stack: string) => string };

/**
 * A test file with one stale line, over 16 KB in (Node reads that much first) and with many tokens, then a comment that the
 * read stops inside, so nothing it holds can be parsed. Without the guard this file prints nothing within 20 s.
 */
const STALE = `  assert.ok("const a = 1;".includes("const [room, onLayout] = useMeasuredRoom({ ...page, textWeight: gone });"));`;
const stale = (first: string) =>
  [
    'import { test } from "node:test";',
    'import assert from "node:assert/strict";',
    first,
    ...Array.from({ length: 240 }, (_, i) => `test("before ${i}", () => { assert.equal([${i}, 1, 2].length, 3, "three numbers"); });`),
    "/*",
    ...Array.from({ length: 300 }, (_, i) => ` * Line ${i} of a long comment, the kind these files explain a pinned line with.`),
    " */",
    'test("stale", () => {',
    STALE,
    "});",
    "",
  ].join("\n");

test("S-858: a stale assertion with no message, in a long test file, fails within seconds and names its line", () => {
  const dir = mkdtempSync(join(tmpdir(), "gas-assert-guard-"));
  const run = (name: string, first: string, options: string) => {
    const file = join(dir, name);
    const text = stale(first);
    writeFileSync(file, text);
    // Its own environment: a run inside the test runner would otherwise report to the runner, not to its output.
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_OPTIONS: options };
    delete env.NODE_TEST_CONTEXT;
    const out = spawnSync(process.execPath, ["--import", "tsx", file], { cwd: ROOT, env, encoding: "utf8", timeout: 20_000, killSignal: "SIGKILL" });
    assert.equal(out.signal, null, `${name}: stopped after 20 s with nothing reported`);
    assert.equal(out.status, 1, `${name}: ${out.stderr}`);
    const line = text.split("\n").indexOf(STALE) + 1;
    assert.ok(out.stdout.includes(`${name}:${line}: ${STALE.trim()}`), `${name}: ${out.stdout.slice(-1500)}`);
    assert.match(out.stdout, /# fail 1\b/, name);
  };
  try {
    // As a helper loads it, and as scripts/gate.sh loads it for a file that uses no helper.
    run("imports.test.ts", `import ${JSON.stringify(GUARD)};`, "");
    run("required.test.ts", "", `--require "${GUARD}"`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("S-858: only the missing message changes: a pass passes, a given message is kept, a falsy value still throws", () => {
  assert.doesNotThrow(() => assert.ok("x"));
  assert.throws(() => assert.ok(false, "my words"), { name: "AssertionError", message: "my words" });
  const own = new RangeError("mine");
  assert.throws(() => assert.ok(0, own), own);
  for (const value of [false, 0, "", null, undefined, Number.NaN])
    assert.throws(() => assert.ok(value), { name: "AssertionError", code: "ERR_ASSERTION", actual: value, message: /^assert\.ok failed at tests\/assert-guard\.test\.ts:\d+: assert\.throws\(/ });
  // node:assert and node:assert/strict alike, and each is wrapped once however often the module is loaded.
  const loose = createRequire(__filename)("node:assert") as { ok: unknown; strict: { ok: unknown } };
  assert.equal((loose.ok as { name: string }).name, "ok");
  assert.equal(loose.strict.ok, assert.ok);
  assert.equal(calledAt("at nowhere"), "assert.ok failed (it has no message, and its line is not known)");
  assert.equal(calledAt("    at f (/gone/tests/a.test.ts:3:4)"), "assert.ok failed at tests/a.test.ts:3");
  assert.equal(calledAt("    at file:///gone/tests/a%20b.test.ts:3:4"), "assert.ok failed at tests/a b.test.ts:3");
});

test("S-858: every test helper and every long test file loads the guard, and the gate loads it before the suite", () => {
  const loads = (file: string, seen: string[] = []): boolean => {
    if (file === "assertGuard.cjs") return true;
    if (seen.includes(file)) return false;
    const src = fileText(`tests/helpers/${file}`);
    return [...src.matchAll(/^import (?!type )(?:[^;]*? from )?"\.\/([\w.]+)";/gm)].some((m) => loads(m[1].endsWith(".cjs") ? m[1] : `${m[1]}.ts`, [...seen, file]));
  };
  const helpers = readdirSync(join(ROOT, "tests/helpers")).filter((f) => f.endsWith(".ts"));
  assert.ok(helpers.length >= 9, `helpers read: ${helpers.length}`);
  assert.deepEqual(helpers.filter((f) => !loads(f)), []);
  // A test file long enough for the fault (over 13,000 characters) loads it through a helper or itself: add
  // `import "./helpers/assertGuard.cjs";` to a file named here. Four files whose pins no builder edits are left alone: the gate
  // covers the first two, and since S-868 item 7 `npm test` and `npm run test:e2e` load it before every file.
  const LEFT = ["app-lock.test.ts", "deid-golden.test.ts", "e2e/filing-run.e2e.ts", "e2e/filing-safety.e2e.ts"];
  const long = ["tests", "tests/e2e"].flatMap((dir) => readdirSync(join(ROOT, dir)).filter((f) => /\.(test|e2e)\.ts$/.test(f)).map((f) => `${dir}/${f}`));
  const bare = long.filter((f) => {
    const src = fileText(f);
    return src.length > 13_000 && src.includes("assert.ok(") && !/from "\.{1,2}\/helpers\/\w+"|import "\.{1,2}\/helpers\/assertGuard\.cjs"/.test(src);
  });
  assert.deepEqual(bare, LEFT.map((f) => `tests/${f}`), `over 13,000 characters: add import "./helpers/assertGuard.cjs" after node:assert/strict in: ${bare.filter((f) => !LEFT.includes(f.slice(6))).join(", ")}`);
  const gate = readFileSync(join(ROOT, "../scripts/gate.sh"), "utf8");
  assert.ok(gate.includes('GUARD="$R/expo/tests/helpers/assertGuard.cjs"'), "the gate names it");
  assert.ok(gate.includes('step test env NODE_OPTIONS="$GUARDED" npm test'), "the gate's test step loads it");
});

test("S-868 (7): npm test and npm run test:e2e load the guard themselves, from any folder a test starts a process in", () => {
  const { scripts } = JSON.parse(fileText("package.json")) as { scripts: Record<string, string> };
  for (const name of ["test", "test:e2e"]) {
    // The path is absolute ($PWD is expo/ under npm): a child process started in another folder inherits NODE_OPTIONS.
    assert.ok(scripts[name].startsWith('NODE_OPTIONS="$NODE_OPTIONS --require \\"$PWD/tests/helpers/assertGuard.cjs\\"" tsx --test '), `${name}: ${scripts[name]}`);
  }
});
