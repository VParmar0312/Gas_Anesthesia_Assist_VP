/** D-24: the match card sorts every field into match, to set or to check. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { matchCard } from "../content/acgme/matchCard";
import { buildShowScript } from "../content/acgme/fillScript";
import { AcgmeCase } from "../content/acgme/caseModel";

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
const intended = intendedValues(c, fieldMap);
const perfect = Object.fromEntries(intended.map((v) => [v.id, v.value]));
const filled = (
  readBack: Record<string, string | string[] | null>,
  extra = {},
) => ({
  type: "filled" as const,
  mapVersion: 1,
  readBack,
  notFound: [] as string[],
  notOffered: {} as Record<string, string[]>,
  ...extra,
});

test("a perfect read-back is 'All N match' and ready", () => {
  const card = matchCard(intended, filled(perfect));
  assert.equal(card.summary, "All 9 match");
  assert.equal(card.ready, true);
  assert.deepEqual([card.toSet, card.toCheck], [0, 0]);
});

test("checkbox order on the page does not matter", () => {
  const card = matchCard(
    intended,
    filled({ ...perfect, anesthesiaType: ["Epidural", "General"] }),
  );
  assert.equal(card.ready, true);
});

test("a different value is 'to check'; a value Gas left blank but the page holds is also 'to check'", () => {
  const card = matchCard(
    intended,
    filled({ ...perfect, asa: "3", monitoring: ["Monitor A"] }),
  );
  assert.equal(card.summary, "8 match · 2 to check");
  assert.equal(card.ready, false);
  const asa = card.rows.find((r) => r.id === "asa")!;
  assert.equal(asa.why, "Gas: 2 · page: 3");
  assert.equal(card.rows.find((r) => r.id === "monitoring")?.status, "check");
});

test("an option the page does not offer, a missing field and a blank required field are 'to set'", () => {
  const blankAttending = intendedValues({ ...c, attending: "" });
  const card = matchCard(
    blankAttending,
    filled(
      { ...perfect, attending: null, site: null, caseYear: null },
      {
        notOffered: { site: ["Main OR"] },
        notFound: ["caseYear", "neuraxialSite"],
      },
    ),
  );
  const status = Object.fromEntries(card.rows.map((r) => [r.id, r.status]));
  assert.equal(status.attending, "set");
  assert.equal(status.site, "set");
  assert.equal(status.caseYear, "set");
  assert.equal(
    status.neuraxialSite,
    undefined,
    "optional blank fields missing from the page do not need the resident",
  );
  assert.equal(card.summary, "6 match · 3 to set");
  assert.equal(card.ready, false);
});

test("a field the resident then sets on ACGME's page matches on the next read-back", () => {
  const blankAttending = intendedValues({ ...c, attending: "" });
  const card = matchCard(
    blankAttending,
    filled({ ...perfect, attending: "Attending B" }),
  );
  assert.equal(card.summary, "All 9 match");
  assert.equal(
    card.rows.find((r) => r.id === "attending")?.why,
    "Set on ACGME's page: Attending B",
  );
});

test("nothing matched is never ready", () => {
  const card = matchCard([], filled({}));
  assert.equal(card.ready, false);
});

test("'Show me' is guarded like the fill and carries only the label", () => {
  const s = buildShowScript("Patient Age", {
    hosts: ["x.test"],
    entryPaths: ["/entry"],
  });
  assert.ok(s.includes('"Patient Age"'));
  assert.ok(s.includes('input[type="password"]'));
  assert.ok(!/submit|fetch\(|cookie/i.test(s));
});

test("S-357: a missing word with something on the page, and a name listed twice, say what to do and stay shut", () => {
  const lines = intendedValues({ ...c, vascularAccess: ["Arterial line"] });
  const values = Object.fromEntries(lines.map((v) => [v.id, v.value]));
  const missing = matchCard(
    lines,
    filled(
      { ...values, vascularAccess: ["Access A"] },
      { notOffered: { vascularAccess: ["Arterial line"] } },
    ),
  );
  const line = missing.rows.find((r) => r.id === "vascularAccess");
  assert.equal(line?.status, "check");
  assert.equal(
    line?.why,
    "Not offered on the form: Arterial line · page: Access A",
  );
  assert.equal(missing.ready, false);
  const twice = matchCard(
    intended,
    filled({ ...perfect, attending: null }, { twice: ["attending"] }),
  );
  assert.equal(twice.summary, "8 match · 1 to set");
  assert.equal(
    twice.rows.find((r) => r.id === "attending")?.why,
    "Listed more than once on the form: Attending A. Pick the right one on ACGME's page.",
  );
  assert.equal(twice.ready, false);
  // The page puts one of the two back by itself as Gas clears the field: still nobody's pick.
  const putBack = matchCard(intended, filled(perfect, { twice: ["attending"] }));
  assert.equal(putBack.summary, "8 match · 1 to set");
  assert.equal(putBack.ready, false);
});
