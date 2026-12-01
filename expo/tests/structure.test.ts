/** D-27: the structure check and the copy-fields fallback. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  copyFields,
  structureHash,
  structureProblems,
} from "../content/acgme/structure";
import {
  buildStructureScript,
  FieldShape,
  parseStructureMessage,
} from "../content/acgme/fillScript";
import { pageOptions } from "./mock-acgme/pages";
import { AcgmeCase } from "../content/acgme/caseModel";

const healthy = (): Record<string, FieldShape> =>
  Object.fromEntries(
    fieldMap.fields.map((f) => [
      f.id,
      {
        found: true,
        type: f.type,
        options: Array.isArray(f.options)
          ? [...f.options]
          : f.options === "page"
            ? pageOptions[f.id]
            : ["Main OR"],
      },
    ]),
  );

test("a form that matches the map has no problems, for both bodies", () => {
  assert.deepEqual(structureProblems(fieldMap, "procedure", healthy()), []);
  assert.deepEqual(structureProblems(fieldMap, "pain", healthy()), []);
});

test("a new option, a gone option, a changed type or a missing filled field is a problem", () => {
  const s = healthy();
  s.patientAge.options = [...(s.patientAge.options ?? []), "≥80 years"];
  s.anesthesiaType.options = s.anesthesiaType.options!.filter(
    (o) => o !== "Epidural",
  );
  s.caseDate = { found: true, type: "text", options: null };
  s.attending = { found: false, type: null, options: null };
  assert.deepEqual(structureProblems(fieldMap, "procedure", s), [
    "Case Date: was date, now text",
    "Patient Age: new option ≥80 years",
    "Attending: not found",
    "Anesthesia type: option gone Epidural",
  ]);
  // Procedure-only changes do not stop a pain case.
  assert.deepEqual(
    structureProblems(fieldMap, "pain", {
      ...healthy(),
      anesthesiaType: s.anesthesiaType,
    }),
    [],
  );
});

test("optional fields Gas does not fill may be absent", () => {
  const s = healthy();
  s.neuraxialSite = { found: false, type: null, options: null };
  s.blockSite = { found: false, type: null, options: null };
  assert.deepEqual(structureProblems(fieldMap, "procedure", s), []);
});

test("the structure hash ignores order and changes with any label, type or option", () => {
  const a = structureHash(healthy());
  const reordered = healthy();
  reordered.anesthesiaType.options = [
    ...reordered.anesthesiaType.options!,
  ].reverse();
  assert.equal(structureHash(reordered), a);
  const changed = healthy();
  changed.asa.options = [...changed.asa.options!, "7"];
  assert.notEqual(structureHash(changed), a);
  assert.match(a, /^[0-9a-f]{8}$/);
});

test("the structure script reads labels and options only, and is guarded", () => {
  const s = buildStructureScript(fieldMap, {
    hosts: ["x.test"],
    entryPaths: ["/entry"],
  });
  assert.ok(s.includes("document.querySelector('input[type=\"password\"]')"));
  assert.ok(!/type="submit"|\.click\(|fetch\(|cookie|\.value\s*=[^=]/.test(s));
  assert.equal(
    parseStructureMessage(
      '{"type":"structure","mapVersion":1,"fields":{"a":{"found":"yes"}}}',
    ),
    null,
  );
});

test("the copy-fields list holds every value Gas would fill, and nothing private", () => {
  const c: AcgmeCase = {
    caseId: "G-7K3Q9",
    date: "2027-03-04",
    yearInProgram: 3,
    ageBand: "3 to <12 years",
    site: "Main OR",
    attending: "Attending A",
    kind: "procedure",
    asa: 1,
    emergency: true,
    anesthesia: ["General", "Spinal"],
    lifeThreatening: "None",
    difficultAirway: "Anticipated",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
    note: "PRIVATE",
  };
  assert.deepEqual(copyFields(intendedValues(c)), [
    { label: "Case ID", text: "G-7K3Q9" },
    { label: "Case Date", text: "2027-03-04" },
    { label: "Case Year", text: "3" },
    { label: "Patient Age", text: "3 to <12 years" },
    { label: "Site", text: "Main OR" },
    { label: "Attending", text: "Attending A" },
    { label: "Body", text: "Procedures" },
    { label: "Difficult airway", text: "Anticipated" },
    { label: "ASA", text: "1E" },
    { label: "Anesthesia type", text: "General; Spinal" },
  ]);
});
