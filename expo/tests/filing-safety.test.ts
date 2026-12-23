/**
 * D-30: filing safety rules that can be checked without a browser (ADR-001 §10). The browser half is
 * tests/e2e/filing-safety.e2e.ts. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildShowScript,
  canInjectFill,
  liveSite,
  parseFillMessage,
  parseListMessage,
  parseStructureMessage,
} from "../content/acgme/fillScript";
import {
  buildSubmitScript,
  confirmationFor,
  parseSubmitMessage,
} from "../content/acgme/submitGate";
import { matchCard } from "../content/acgme/matchCard";
import { AcgmeCase } from "../content/acgme/caseModel";

const site = {
  hosts: ["x.test"],
  entryPaths: ["/entry"],
  listPaths: ["/list"],
};
const c: AcgmeCase = {
  caseId: "G-7K3Q9",
  date: "2027-03-04",
  yearInProgram: 1,
  ageBand: "≥65 years",
  site: "Main OR",
  attending: "Attending A",
  kind: "pain",
  pain: "Pain procedure",
};
const intended = intendedValues(c);
const card = matchCard(intended, {
  type: "filled",
  mapVersion: 1,
  readBack: Object.fromEntries(intended.map((v) => [v.id, v.value])),
  notFound: [],
  notOffered: {},
});
const scripts = {
  fill: buildFillScript(fieldMap, intended, site),
  show: buildShowScript("Case ID", site),
  list: buildListReadScript(fieldMap, site),
  submit: buildSubmitScript(
    fieldMap,
    c.caseId,
    intended,
    card,
    confirmationFor(c.caseId, intended, card),
    site,
  )!,
};

test("no injected script can reach the network, storage or cookies", () => {
  for (const [name, s] of Object.entries(scripts))
    assert.ok(
      !/fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|document\.cookie|localStorage|sessionStorage|indexedDB|window\.open|location\s*=|location\.href\s*=|\.action\s*=/.test(
        s,
      ),
      name,
    );
});

test("every injected script refuses a page with a password field, and none reads a password input's value", () => {
  for (const [name, s] of Object.entries(scripts)) {
    assert.ok(
      s.includes(`document.querySelector('input[type="password"]')`),
      name,
    );
    assert.ok(!/type="password"\][^)]*\)\.value/.test(s), name);
  }
});

test("only the submit script presses Submit, and only the submit gate builds it", () => {
  for (const [name, s] of Object.entries(scripts))
    assert.equal(/type="submit"/.test(s), name === "submit", name);
});

test("nothing is injected on the live ACGME site until the live-form check records its pages (D-31)", () => {
  for (const page of ["entry", "list"] as const)
    for (const path of ["/", "/ads/CaseLogs/CaseEntry", "/Account/SignIn"])
      assert.equal(
        canInjectFill(`https://apps.acgme.org${path}`, liveSite, page),
        false,
        `${page} ${path}`,
      );
});

test("only form values reach the page: no private label, note, tag or complication", () => {
  const withPrivate = {
    ...c,
    procedure: "PRIVATE-LABEL",
    note: "PRIVATE-NOTE",
    tags: ["Research" as const],
    complications: ["Awareness" as const],
  };
  const s = buildFillScript(fieldMap, intendedValues(withPrivate), site);
  for (const secret of [
    "PRIVATE-LABEL",
    "PRIVATE-NOTE",
    "Research",
    "Awareness",
  ])
    assert.ok(!s.includes(secret), secret);
});

/**
 * L-21: run each script against a stand-in page (Node vm, no browser) at a URL of our choosing. The page has the
 * right path and no password field, so only the host and scheme decide. Synthetic page only.
 */
function runAt(script: string, url: string) {
  const u = new URL(url);
  const posted: unknown[] = [];
  let touched = 0;
  const page = {
    location: {
      hostname: u.hostname,
      protocol: u.protocol,
      pathname: u.pathname,
    },
    document: {
      querySelector: () => null,
      querySelectorAll: () => {
        touched++;
        return [];
      },
      addEventListener: () => {},
    },
    performance: { navigation: { type: 0 } },
    window: {
      ReactNativeWebView: {
        postMessage: (s: string) => posted.push(JSON.parse(s)),
      },
    },
    setTimeout: () => 0,
  };
  vm.runInNewContext(script, page);
  return { posted, touched };
}

test("L-21: every script refuses, before touching the page, when the page is on another host or scheme", () => {
  for (const [name, s] of Object.entries(scripts)) {
    const path = name === "list" ? "/list" : "/entry";
    for (const url of [
      `https://evil.test${path}`,
      `https://x.test.evil.test${path}`,
      `http://x.test${path}`,
    ]) {
      const r = runAt(s, url);
      assert.equal(r.touched, 0, `${name} read the page at ${url}`);
      assert.deepEqual(
        r.posted,
        name === "show" ? [] : [{ type: "refused", reason: "host" }],
        `${name} at ${url}`,
      );
    }
    // The same script on its own host and path gets past the host guard (it reads the page or reports on it).
    const ok = runAt(s, `https://X.TEST${path}`);
    assert.ok(
      !ok.posted.some((m) => (m as { reason?: string }).reason === "host"),
      `${name} refused its own host`,
    );
  }
});

test("L-21: the host refusal is understood by every parser and the screen explains it", () => {
  const m = JSON.stringify({ type: "refused", reason: "host" });
  assert.deepEqual(parseFillMessage(m), { type: "refused", reason: "host" });
  assert.deepEqual(parseListMessage(m), { type: "refused", reason: "host" });
  assert.deepEqual(parseStructureMessage(m), {
    type: "refused",
    reason: "host",
  });
  assert.deepEqual(parseSubmitMessage(m), { type: "refused", reason: "host" });
  assert.equal(
    parseFillMessage(JSON.stringify({ type: "refused", reason: "other" })),
    null,
  );
});
