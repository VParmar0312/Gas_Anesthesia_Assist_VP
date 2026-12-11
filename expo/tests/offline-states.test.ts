import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { acgmeLoadErrorText } from "../content/acgme/webError";
import { authFailureText } from "../content/account";

// B-20c: every network feature says plainly when the phone is offline, in the same words: what cannot happen now and
// that the resident's cases stay on the phone. The case builder's offline wait is E-25 (tests/case-build-call.test.ts).
test("B-20c: the ACGME tab names an offline load and any other failed load, with no error codes shown", () => {
  for (const code of [-1009, -1001, -1004, -1005, -2, -6, -8])
    assert.match(acgmeLoadErrorText(code), /^No connection/);
  for (const code of [-1202, 500, undefined]) {
    const t = acgmeLoadErrorText(code);
    assert.match(t, /did not load/);
    assert.doesNotMatch(t, /-?\d{3,}/);
  }
});

test("B-20c: the ACGME web view shows the words and a Try again button instead of a blank page", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "features", "filing", "AcgmeTab.tsx"), "utf8");
  assert.match(src, /renderError=\{\(_domain, code\) =>/);
  assert.match(src, /acgmeLoadErrorText\(code\)/);
  assert.match(src, /title="Try again" onPress=\{\(\) => view\.current\?\.reload\(\)\}/);
});

test("B-20c: sign-in offline says so and that the phone still works", () => {
  assert.match(authFailureText({ status: 0 }), /^No connection\. Everything on this phone still works/);
  assert.match(authFailureText({ message: "TypeError: Failed to fetch" }), /^No connection/);
});
