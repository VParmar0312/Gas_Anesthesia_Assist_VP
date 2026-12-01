/**
 * D-30: filing safety rules that can be checked without a browser (ADR-001 §10). The browser half is
 * tests/e2e/filing-safety.e2e.ts. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildShowScript,
  canInjectFill,
  liveSite,
} from "../content/acgme/fillScript";
import {
  buildSubmitScript,
  confirmationFor,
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
