/** D-39: Gas submits only a case the resident confirmed, as it stands (D-13). Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { matchCard } from "../content/acgme/matchCard";
import {
  buildSubmitScript,
  confirmationFor,
  parseSubmitMessage,
} from "../content/acgme/submitGate";
import { buildFillScript } from "../content/acgme/fillScript";
import { AcgmeCase } from "../content/acgme/caseModel";

const site = { hosts: ["x.test"], entryPaths: ["/entry"] };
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
};
const intended = intendedValues(c);
const filled = (readBack: Record<string, string | string[] | null>) =>
  matchCard(intended, {
    type: "filled",
    mapVersion: 1,
    readBack,
    notFound: [],
    notOffered: {},
  });
const ready = filled(Object.fromEntries(intended.map((v) => [v.id, v.value])));

test("no confirmation, or a card that is not ready, gives no submit script", () => {
  assert.equal(
    buildSubmitScript(fieldMap, c.caseId, intended, ready, null, site),
    null,
  );
  const notReady = filled({
    ...Object.fromEntries(intended.map((v) => [v.id, v.value])),
    asa: "3",
  });
  assert.equal(
    buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      notReady,
      confirmationFor(c.caseId, intended, notReady),
      site,
    ),
    null,
  );
});

test("a confirmation for another case, other values or another card gives no submit script", () => {
  const ok = confirmationFor(c.caseId, intended, ready);
  assert.ok(buildSubmitScript(fieldMap, c.caseId, intended, ready, ok, site));
  assert.equal(
    buildSubmitScript(fieldMap, "G-7K3Q8", intended, ready, ok, site),
    null,
  );
  const edited = intendedValues({ ...c, asa: 3 });
  assert.equal(
    buildSubmitScript(fieldMap, c.caseId, edited, ready, ok, site),
    null,
  );
  assert.equal(
    buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      ready,
      { ...ok, summary: "All 8 match" },
      site,
    ),
    null,
  );
});

test("only the submit script presses Submit; the fill script never does", () => {
  const sub = buildSubmitScript(
    fieldMap,
    c.caseId,
    intended,
    ready,
    confirmationFor(c.caseId, intended, ready),
    site,
  )!;
  assert.match(sub, /type="submit"/);
  assert.ok(!/type="submit"/.test(buildFillScript(fieldMap, intended, site)));
  assert.ok(
    !/fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|localStorage/.test(
      sub,
    ),
  );
});

test("submit messages are parsed strictly", () => {
  assert.deepEqual(
    parseSubmitMessage('{"type":"submitClicked","mapVersion":1}'),
    { type: "submitClicked", mapVersion: 1 },
  );
  assert.deepEqual(
    parseSubmitMessage(
      '{"type":"submitStopped","differs":["asa"],"reason":"changed"}',
    ),
    {
      type: "submitStopped",
      differs: ["asa"],
      reason: "changed",
    },
  );
  assert.equal(
    parseSubmitMessage(
      '{"type":"submitStopped","differs":[1],"reason":"changed"}',
    ),
    null,
  );
  assert.equal(parseSubmitMessage('{"type":"submitClicked"}'), null);
});

test("D-31e: a fresh tap cannot authorize a stale card with the same match count", () => {
  for (const change of [
    { date: "2027-03-05" },
    { asa: 3 as const },
    { caseId: "G-7K3Q8" },
    { attending: "Attending B" },
  ]) {
    const edited: AcgmeCase = { ...c, ...change };
    const current = intendedValues(edited);
    const tap = confirmationFor(edited.caseId, current, ready);
    assert.ok(
      !buildSubmitScript(fieldMap, edited.caseId, current, ready, tap, site),
      Object.keys(change)[0],
    );
  }
  const tap = confirmationFor(c.caseId, intended, ready);
  assert.equal(
    buildSubmitScript(
      { ...fieldMap, version: 2 },
      c.caseId,
      intended,
      ready,
      tap,
      site,
    ),
    null,
  );
});
