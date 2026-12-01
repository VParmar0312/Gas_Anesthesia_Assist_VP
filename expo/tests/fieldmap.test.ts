/** D-20: the ACGME field map v1 (ADR-001 §4). Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fieldMap,
  fieldMaps,
  gasValuesFor,
  intendedValues,
  validateFieldMap,
} from "../content/acgme/fieldmap";
import {
  AcgmeCase,
  ageBands,
  anesthesiaTypes,
  procedureCategories,
  caseProblems,
} from "../content/acgme/caseModel";

test("the map validates: unique ids and labels, known transforms and case fields, options where needed", () => {
  assert.deepEqual(validateFieldMap(fieldMap), []);
  assert.equal(fieldMaps[1], fieldMap);
  assert.equal(
    fieldMap.verified,
    false,
    "v1 is not confirmed on the live form until D-31",
  );
});

test("the validator catches a required field with no source and a missing option list", () => {
  const broken = {
    ...fieldMap,
    fields: [
      ...fieldMap.fields,
      {
        id: "x",
        group: "header" as const,
        label: "X",
        type: "select" as const,
        required: true,
        appliesTo: "both" as const,
        from: null,
        transform: "none" as const,
      },
    ],
  };
  const p = validateFieldMap(broken);
  assert.ok(p.includes("x: required on the form but has no source"));
  assert.ok(p.includes("x: options missing"));
});

test("every ACGME header field in ops/ACGME-RULES.md §4 is in the map and has a source", () => {
  for (const label of [
    "Case ID",
    "Case Date",
    "Case Year",
    "Patient Age",
    "Site",
    "Attending",
  ]) {
    const f = fieldMap.fields.find((x) => x.label === label);
    assert.ok(f, label);
    assert.ok(f.required && f.from, label);
  }
  for (const f of fieldMap.fields.filter((x) => x.required))
    assert.ok(f.from, f.id);
});

test("every value Gas can hold for a listed field maps to an option on the form", () => {
  for (const f of fieldMap.fields) {
    const values = gasValuesFor(f);
    if (!values || !Array.isArray(f.options)) continue;
    for (const v of values) assert.ok(f.options.includes(v), `${f.id}: ${v}`);
  }
  // And the Gas lists are exactly the form's lists, so nothing on the form is unreachable from Gas.
  const opts = (id: string) =>
    fieldMap.fields.find((f) => f.id === id)?.options;
  assert.deepEqual(opts("patientAge"), [...ageBands]);
  assert.deepEqual(opts("anesthesiaType"), [...anesthesiaTypes]);
  assert.deepEqual(opts("procedureCategory"), [...procedureCategories]);
});

const base = {
  caseId: "G-7K3Q9",
  date: "2027-03-04",
  yearInProgram: 2 as const,
  site: "Main OR",
  attending: "Attending A",
};

test("a procedure case fills to the expected values, with None flags left empty", () => {
  const c: AcgmeCase = {
    ...base,
    kind: "procedure",
    ageBand: "3 to <12 years",
    asa: 3,
    emergency: true,
    anesthesia: ["General", "Peripheral nerve block, single shot"],
    category: "Intrathoracic, non-cardiac",
    lifeThreatening: "Trauma",
    difficultAirway: "None",
    airwayTechniques: ["Double-lumen tube"],
    vascularAccess: [],
    monitoring: [],
    note: "private, never sent",
  };
  const byId = Object.fromEntries(
    intendedValues(c).map((v) => [v.id, [v.value, v.action]]),
  );
  assert.deepEqual(byId, {
    caseId: ["G-7K3Q9", "fill"],
    caseDate: ["2027-03-04", "fill"],
    caseYear: ["2", "fill"],
    patientAge: ["3 to <12 years", "fill"],
    site: ["Main OR", "fill"],
    attending: ["Attending A", "fill"],
    body: ["Procedures", "fill"],
    lifeThreatening: ["Trauma", "fill"],
    difficultAirway: [null, "empty"],
    asa: ["3E", "fill"],
    anesthesiaType: [
      ["General", "Peripheral nerve block, single shot"],
      "fill",
    ],
    procedureCategory: ["Intrathoracic, non-cardiac", "fill"],
    airwayTechnique: [["Double-lumen tube"], "fill"],
    vascularAccess: [null, "empty"],
    monitoring: [null, "empty"],
    neuraxialSite: [null, "empty"],
    blockSite: [null, "empty"],
  });
  // Private fields never reach the form.
  assert.ok(!JSON.stringify(intendedValues(c)).includes("private"));
});

test("a pain case uses only the header, the body choice and the pain field", () => {
  const c: AcgmeCase = {
    ...base,
    kind: "pain",
    ageBand: "≥65 years",
    pain: "Post-operative evaluation",
  };
  const v = intendedValues(c);
  assert.deepEqual(
    v.map((x) => x.id),
    [
      "caseId",
      "caseDate",
      "caseYear",
      "patientAge",
      "site",
      "attending",
      "body",
      "pain",
    ],
  );
  assert.equal(v.find((x) => x.id === "body")?.value, "Pain");
  assert.equal(
    v.find((x) => x.id === "pain")?.value,
    "Post-operative evaluation",
  );
  assert.ok(v.every((x) => x.action === "fill"));
});

test("a missing required value or an option the form does not list goes to the resident, never guessed", () => {
  const c = {
    ...base,
    attending: " ",
    kind: "procedure",
    ageBand: "12 to <65 years",
    asa: 2,
    emergency: false,
    anesthesia: ["Hypnosis"],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  } as unknown as AcgmeCase;
  const v = Object.fromEntries(intendedValues(c).map((x) => [x.id, x]));
  assert.equal(v.attending.action, "resident");
  assert.equal(v.anesthesiaType.action, "resident");
  assert.deepEqual(v.anesthesiaType.unlisted, ["Hypnosis"]);
});

// A small seeded generator so the 30-case fixture (ADR-001 §10) is the same on every run.
function seeded(seed: number) {
  return () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}
const pick = <T>(r: () => number, xs: readonly T[]) =>
  xs[Math.floor(r() * xs.length)];

test("30 synthetic complete cases fill every required field from the case, and nothing else", () => {
  const r = seeded(20);
  for (let i = 0; i < 30; i++) {
    const header = {
      caseId: `G-${"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[i]}AAAA`,
      date: `2027-0${1 + (i % 9)}-1${i % 10}`,
      yearInProgram: pick(r, [1, 2, 3, 4] as const),
      ageBand: pick(r, ageBands),
      site: pick(r, ["Main OR", "Children's", "Ambulatory"]),
      attending: pick(r, ["Attending A", "Attending B"]),
    };
    const c: AcgmeCase =
      i % 5 === 4
        ? {
            ...header,
            kind: "pain",
            pain: pick(r, [
              "New patient evaluation",
              "Post-operative evaluation",
              "Pain procedure",
            ] as const),
          }
        : {
            ...header,
            kind: "procedure",
            asa: pick(r, [1, 2, 3, 4, 5, 6] as const),
            emergency: r() < 0.3,
            anesthesia: [pick(r, anesthesiaTypes)],
            category: r() < 0.5 ? pick(r, procedureCategories) : undefined,
            lifeThreatening: pick(r, ["None", "Trauma", "Non-trauma"] as const),
            difficultAirway: pick(r, [
              "None",
              "Anticipated",
              "Unanticipated",
            ] as const),
            airwayTechniques: [],
            vascularAccess: [],
            monitoring: [],
          };
    assert.deepEqual(caseProblems(c), [], c.caseId);
    const v = intendedValues(c);
    for (const x of v) {
      const f = fieldMap.fields.find((y) => y.id === x.id)!;
      if (f.required && f.from)
        assert.equal(x.action, "fill", `${c.caseId} ${x.id}`);
      assert.deepEqual(x.unlisted, [], `${c.caseId} ${x.id}`);
    }
    const value = (id: string) => v.find((x) => x.id === id)?.value;
    assert.equal(value("caseId"), c.caseId);
    assert.equal(value("caseYear"), String(c.yearInProgram));
    assert.equal(value("patientAge"), c.ageBand);
    if (c.kind === "procedure") {
      assert.equal(value("asa"), `${c.asa}${c.emergency ? "E" : ""}`);
      assert.equal(value("procedureCategory") ?? undefined, c.category);
    }
  }
});
