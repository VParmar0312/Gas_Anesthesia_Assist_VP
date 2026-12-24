/** D-25: `filed` comes only from a list read that finds the case (ADR-001 §6). Every transition. Synthetic data. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FilingEvent,
  applyFilingEvents,
  FilingState,
  findOnList,
  fingerprint,
  foundAs,
  initialFiling,
  isFilingStates,
  nextFiling,
} from "../content/acgme/filingStatus";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { parseListMessage } from "../content/acgme/fillScript";
import { AcgmeCase } from "../content/acgme/caseModel";
import { row } from "./helpers/cases";

const at = "2027-03-04T20:00:00.000Z";
const draft: FilingState = { status: "draft" };
const ready: FilingState = { status: "ready" };
const submitted: FilingState = {
  status: "submitted",
  submittedAt: at,
  mapVersion: 1,
  fingerprint: "aaaa",
};
const filed: FilingState = {
  status: "filed",
  acgmeCaseNumber: "M-0001",
  filedAt: at,
  submittedAt: at,
  mapVersion: 1,
  fingerprint: "aaaa",
};
const changed: FilingState = { ...filed, status: "changed" };
const all = [draft, ready, submitted, filed, changed];

const events: FilingEvent[] = [
  { type: "saved", complete: true, fingerprint: "aaaa" },
  { type: "saved", complete: false, fingerprint: "bbbb" },
  { type: "submitted", at, mapVersion: 1, fingerprint: "aaaa" },
  { type: "listRead", at, found: null, mapVersion: 1 },
  { type: "listRead", at, found: "M-0001", mapVersion: 1 },
];

test("filed is reached only by a list read that finds a submitted case", () => {
  for (const s of all)
    for (const e of events) {
      const n = nextFiling(s, e);
      if (
        n.status === "filed" &&
        s.status !== "filed" &&
        s.status !== "changed"
      )
        assert.ok(
          s.status === "submitted" && e.type === "listRead" && e.found,
          `${s.status} + ${e.type}`,
        );
    }
});

test("the full table of transitions", () => {
  const table = all.map((s) => events.map((e) => nextFiling(s, e).status));
  assert.deepEqual(table, [
    // saved ok, saved incomplete, submitted, list (not found), list (found)
    ["ready", "draft", "draft", "draft", "draft"],
    ["ready", "draft", "submitted", "ready", "ready"],
    ["submitted", "submitted", "submitted", "submitted", "filed"],
    ["filed", "changed", "filed", "filed", "filed"],
    ["filed", "changed", "changed", "changed", "changed"],
  ]);
});

test("submit from anything but ready is ignored, and a found read keeps the number, time and map version", () => {
  assert.deepEqual(nextFiling(draft, events[2]), draft);
  const f = nextFiling(submitted, {
    type: "listRead",
    at: "2027-03-05T00:00:00.000Z",
    found: "M-0042",
    mapVersion: 2,
  });
  assert.deepEqual(f, {
    status: "filed",
    acgmeCaseNumber: "M-0042",
    filedAt: "2027-03-05T00:00:00.000Z",
    submittedAt: at,
    mapVersion: 1,
    fingerprint: "aaaa",
  });
  assert.deepEqual(initialFiling(true), ready);
  assert.deepEqual(initialFiling(false), draft);
});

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
  anesthesia: ["General", "Epidural"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};

test("the fingerprint follows the form values only: private fields and list order do not change it", () => {
  const a = fingerprint(intendedValues(c));
  assert.match(a, /^[0-9a-f]{8}$/);
  assert.equal(
    fingerprint(intendedValues({ ...c, note: "x", procedure: "y" })),
    a,
  );
  assert.equal(
    fingerprint(intendedValues({ ...c, anesthesia: ["Epidural", "General"] })),
    a,
  );
  assert.notEqual(fingerprint(intendedValues({ ...c, asa: 3 })), a);
});

test("the list match needs the exact Gas label, one row only, and an agreeing ISO date", () => {
  const row = (n: string, id: string, date = "2027-03-04") => ({
    caseNumber: n,
    cells: { "Case ID": id, "Case Date": date },
  });
  assert.equal(
    findOnList(
      "G-7K3Q9",
      "2027-03-04",
      [row("M-1", "G-7K3Q8"), row("M-2", "G-7K3Q9")],
      fieldMap,
    ),
    "M-2",
  );
  assert.equal(
    findOnList("G-7K3Q9", "2027-03-04", [row("M-2", "g-7k3q9")], fieldMap),
    null,
  );
  assert.equal(
    findOnList(
      "G-7K3Q9",
      "2027-03-04",
      [row("M-2", "G-7K3Q9", "2027-03-05")],
      fieldMap,
    ),
    null,
  );
  assert.equal(
    findOnList(
      "G-7K3Q9",
      "2027-03-04",
      [row("M-2", "G-7K3Q9", "03/04/2027")],
      fieldMap,
    ),
    "M-2",
  );
  assert.equal(
    findOnList(
      "G-7K3Q9",
      "2027-03-04",
      [row("M-2", "G-7K3Q9"), row("M-3", "G-7K3Q9")],
      fieldMap,
    ),
    null,
  );
  assert.equal(
    findOnList("G-7K3Q9", "2027-03-04", [row("", "G-7K3Q9")], fieldMap),
    null,
  );
});

test("list messages and stored states are validated strictly", () => {
  assert.equal(
    parseListMessage(
      '{"type":"list","mapVersion":1,"rows":"x","tableFound":true}',
    ),
    null,
  );
  const m = parseListMessage(
    JSON.stringify({
      type: "list",
      mapVersion: 1,
      tableFound: true,
      rows: [
        { caseNumber: "M-1", cells: { a: "b" } },
        { caseNumber: 3, cells: {} },
      ],
    }),
  );
  assert.deepEqual(m, {
    type: "list",
    mapVersion: 1,
    tableFound: true,
    rows: [{ caseNumber: "M-1", cells: { a: "b" } }],
    incomplete: true,
  });
  assert.ok(
    isFilingStates({
      "G-7K3Q9": filed,
      "G-7K3Q8": ready,
      "G-7K3Q7": submitted,
    }),
  );
  assert.equal(
    isFilingStates({ x: { status: "filed", acgmeCaseNumber: "M-1" } }),
    false,
  );
  assert.equal(isFilingStates({ x: { status: "approved" } }), false);
  assert.equal(isFilingStates([]), false);
});

test("D-31a: retrying status writes after list read-back never repeats or regresses a filing", () => {
  const ack = events[2],
    read = events[4];
  for (const start of [ready, draft]) {
    assert.deepEqual(applyFilingEvents(start, [ack]), submitted);
    assert.deepEqual(applyFilingEvents(start, [ack, read]), filed);
    assert.deepEqual(applyFilingEvents(start, [read]), start);
    assert.deepEqual(applyFilingEvents(start, [ack, events[3]]), submitted);
  }
  assert.deepEqual(applyFilingEvents(submitted, [ack, read]), filed);
  for (const final of [filed, changed])
    assert.deepEqual(applyFilingEvents(final, [ack, read]), final);
});

test("D-31b: a US date must agree and a malformed visible date never confirms a case", () => {
  const lookup = (date?: string, caseNumber = "M-2") =>
    findOnList(
      "G-7K3Q9",
      "2027-03-04",
      [
        {
          caseNumber,
          cells: {
            "Case ID": "G-7K3Q9",
            ...(date === undefined ? {} : { "Case Date": date }),
          },
        },
      ],
      fieldMap,
    );
  for (const wrong of [
    "03/05/2027",
    "3/5/2027",
    "4/3/2027",
    "02/29/2027",
    "2027-02-30",
    "tomorrow",
  ])
    assert.equal(lookup(wrong), null, wrong);
  assert.equal(lookup(" 3/4/2027 "), "M-2");
  assert.equal(lookup(), "M-2");
  assert.equal(lookup("3/4/2027", "  "), null);
});

test("S-495: what a found case is compared with is kept with the receipt, and a list's own spelling of a value says nothing", () => {
  const c = row("G-AAAA2");
  const intended = intendedValues(c);
  const cells = (more: object) => ({ caseNumber: "M-9", cells: { "Case ID": c.caseId, ...more } });
  assert.equal(foundAs(intended, cells({}), fieldMap), fingerprint(intended));
  assert.equal(foundAs(intended, cells({ "Patient Age": "Adult", "Case Date": "03/04/2027", Site: "MOR" }), fieldMap), fingerprint(intended));
  const other = foundAs(intended, cells({ "Patient Age": " ≥65 years " }), fieldMap);
  assert.notEqual(other, fingerprint(intended));
  const held: FilingState = { status: "held", heldAt: "t", from: "restore" };
  const found = nextFiling(held, { type: "listRead", at: "2027-03-05T10:00:00.000Z", found: "M-9", mapVersion: 1, asFound: other });
  assert.ok(found.status === "filed" && found.fingerprint === "imported" && found.asFound === other);
  assert.ok(isFilingStates({ [c.caseId]: found }));
  assert.ok(!isFilingStates({ [c.caseId]: { ...found, asFound: 5 } }));
});
