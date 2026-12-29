/**
 * S-858 (1), S-144: a failing `assert.ok(x)` with no message is reported at once, in every process that loads this.
 *
 * Given no message, Node (read in 22.18) writes one by reading the call back from the test file at the call's line and
 * column (internal/assert/utils getCode, findColumn, parseCode). tsx runs a test file as one long line, so Node looks
 * thousands of characters along line 2 of a file that has short lines. findColumn means to give up once it holds more
 * than 2,500 characters past the column, but past its first 16 KB it reads exactly 2,500, so when nothing parses there it
 * asks for 0 more bytes and parses the same text again, for as long as the stack lasts: minutes at 99% CPU with
 * nothing printed. A stale assertion about 14,000 characters or more into a file then looks like a hung run. (Where the
 * parse happens to succeed, it prints some other call.)
 *
 * So the message is written here: the file, the line and that line's own text. An assertion with a message, and every
 * passing one, is as it was. `npm test` (package.json) and scripts/gate.sh load this module before every test file; for a file
 * run by itself, the helpers load it, and a long test file that uses none of them imports it. Plain JavaScript, so that `node --require` can load it. Checked by
 * tests/assert-guard.test.ts.
 */
const assert = require("node:assert");
const { readFileSync } = require("node:fs");
const { fileURLToPath } = require("node:url");

/** The longest piece of a source line put in a message. */
const SHOWN = 400;
/** Marks a guarded ok, so that loading this twice (the gate's --require, then a helper) wraps once. */
const MARK = Symbol.for("gas.assertGuard");

/** "assert.ok failed at tests/x.test.ts:12: assert.ok(...)" for the first frame of a stack. */
function calledAt(stack) {
  const frame = /\(?((?:file:\/\/)?\/[^()\n]+?):(\d+):\d+\)?(?=\n|$)/.exec(stack);
  if (!frame) return "assert.ok failed (it has no message, and its line is not known)";
  const file = frame[1].startsWith("file:") ? fileURLToPath(frame[1]) : frame[1];
  const line = Number(frame[2]);
  let text = "";
  try {
    text = (readFileSync(file, "utf8").split("\n")[line - 1] ?? "").trim();
  } catch {
    // Not on disk under that name: the place alone is said.
  }
  if (text.length > SHOWN) text = `${text.slice(0, SHOWN)}…`;
  return `assert.ok failed at ${file.replace(/^.*\/(?=tests\/)/, "")}:${line}${text ? `: ${text}` : ""}`;
}

for (const module of [assert, assert.strict]) {
  const node = module.ok;
  if (node[MARK]) continue;
  module.ok = function ok(...args) {
    // Passing, with a message, or called with nothing: Node reads no source, so its own words and error are kept.
    if (args[0] || args.length !== 1) return node(...args);
    const at = {};
    Error.captureStackTrace(at, ok);
    throw new assert.AssertionError({ message: calledAt(at.stack), actual: args[0], expected: true, operator: "==", stackStartFn: ok });
  };
  module.ok[MARK] = true;
}

module.exports = { calledAt };
