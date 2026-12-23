/** D-23: where the fill script may run, and what the script text contains. No browser needed. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFillScript,
  canInjectFill,
  FillSite,
  liveSite,
  parseFillMessage,
} from "../content/acgme/fillScript";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { AcgmeCase } from "../content/acgme/caseModel";

const site: FillSite = {
  hosts: ["apps.example.test"],
  entryPaths: ["/CaseLogs/CaseEntry"],
};

test("the script is allowed only on an exact host and an exact case entry path over https", () => {
  assert.ok(
    canInjectFill("https://apps.example.test/CaseLogs/CaseEntry", site),
  );
  assert.ok(
    canInjectFill("https://apps.example.test/CaseLogs/CaseEntry?x=1#f", site),
  );
  for (const url of [
    "http://apps.example.test/CaseLogs/CaseEntry",
    "https://evil.example.test/CaseLogs/CaseEntry",
    "https://apps.example.test.evil.test/CaseLogs/CaseEntry",
    "https://user:pw@apps.example.test/CaseLogs/CaseEntry",
    "https://apps.example.test/CaseLogs/CaseEntry/",
    "https://apps.example.test/CaseLogs/List",
    "https://apps.example.test/",
    "not a url",
  ])
    assert.equal(canInjectFill(url, site), false, url);
});

test("sign-in and account pages are refused even if someone lists them", () => {
  for (const path of [
    "/Account/SignIn",
    "/login",
    "/Logon.aspx",
    "/mfa/verify",
    "/auth/callback",
    "/sso/saml",
    "/Profile/Password",
  ]) {
    const open = { ...site, entryPaths: [...site.entryPaths, path] };
    assert.equal(
      canInjectFill(`https://apps.example.test${path}`, open),
      false,
      path,
    );
  }
});

test("filling is off on the live ACGME site until the entry path is recorded by the live-form check (D-31)", () => {
  assert.deepEqual(liveSite.entryPaths, []);
  assert.equal(
    canInjectFill("https://apps.acgme.org/anything", liveSite),
    false,
  );
});

test("the script never submits, never names a password value, and carries only form values", () => {
  const c: AcgmeCase = {
    caseId: "G-7K3Q9",
    date: "2027-03-04",
    yearInProgram: 2,
    ageBand: "12 to <65 years",
    site: "Main OR",
    attending: "Attending A",
    kind: "procedure",
    asa: 2,
    emergency: false,
    anesthesia: ["General"],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
    note: "private note text",
    procedure: "private label",
  };
  const s = buildFillScript(fieldMap, intendedValues(c), site);
  assert.ok(
    !/\.submit\s*\(|requestSubmit|type="submit"|type=submit/i.test(s),
    "no submit in the fill script",
  );
  assert.ok(
    !/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage/.test(
      s,
    ),
    "no network or storage access",
  );
  assert.ok(!s.includes("private"), "private fields never reach the page");
  assert.ok(
    s.includes('input[type="password"]'),
    "refuses pages with a password field",
  );
  assert.ok(
    s.trim().endsWith("true;"),
    "react-native-webview needs the script to end with a value",
  );
});

test("messages from the page are parsed strictly", () => {
  assert.deepEqual(parseFillMessage('{"type":"refused","reason":"path"}'), {
    type: "refused",
    reason: "path",
  });
  assert.equal(parseFillMessage('{"type":"refused","reason":"other"}'), null);
  assert.equal(parseFillMessage('{"type":"filled"}'), null);
  assert.equal(parseFillMessage("not json"), null);
  const ok = {
    type: "filled",
    mapVersion: 1,
    readBack: { caseId: "G-7K3Q9" },
    notFound: [],
    notOffered: {},
  };
  assert.deepEqual(parseFillMessage(JSON.stringify(ok)), ok);
});

test("S-357: the list of names the page repeats is optional, and anything but a list is ignored", () => {
  const base = {
    type: "filled",
    mapVersion: 1,
    readBack: {},
    notFound: [],
    notOffered: {},
  };
  const twice = { ...base, twice: ["attending"] };
  assert.deepEqual(parseFillMessage(JSON.stringify(twice)), twice);
  assert.equal(
    parseFillMessage(JSON.stringify({ ...base, twice: "attending" })),
    null,
  );
});
