/** D-05, D-07, D-08: two-tap entry logic. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canSave,
  confirmDraft,
  asUnfinished,
  defaultsFrom,
  draftFromCase,
  draftFromTemplate,
  isAcgmeCases,
  mostRecent,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { minimumsCountedBy, AcgmeCase } from "../content/acgme/caseModel";

const ctx = {
  today: "2027-08-14",
  yearInProgram: 2 as const,
  site: "Main OR",
  attending: "Attending A",
};

test("every starter template makes a complete, savable case once its ASA class and age are answered", () => {
  for (const t of starterTemplates) {
    const d = draftFromTemplate(t, ctx);
    assert.ok(canSave(d), t.id);
    assert.equal(d.date, "2027-08-14");
    assert.match(d.caseId, /^G-/);
  }
  assert.ok(
    isAcgmeCases(
      starterTemplates.map((t, i) => ({
        ...draftFromTemplate(t, ctx),
        caseId: `G-AAAA${"23456789"[i]}`,
      })),
    ),
  );
});

test("templates count toward the minimums their names say", () => {
  const counts = (id: string) =>
    minimumsCountedBy(
      draftFromTemplate(
        starterTemplates.find((t) => t.id === id)!,
        ctx,
      ),
    );
  assert.deepEqual(counts("labor-epidural"), ["vaginal-delivery", "epidural"]);
  assert.deepEqual(counts("cesarean-spinal"), ["cesarean", "spinal"]);
  assert.deepEqual(counts("peds-ga"), ["peds-under-12y"]);
  assert.deepEqual(counts("cardiac-cpb"), ["cardiac", "cardiac-cpb"]);
  assert.deepEqual(counts("ga-block"), ["peripheral-nerve-block"]);
  assert.deepEqual(counts("gi-mac"), []);
  assert.deepEqual(counts("pain-new"), ["pain-initial-evaluation"]);
});

test("a first case with no site or attending cannot be saved until they are entered", () => {
  const d = draftFromTemplate(starterTemplates[0], {
    ...ctx,
    site: "",
    attending: "",
  });
  assert.equal(canSave(d), false);
  assert.ok(
    canSave({ ...d, site: "Labor and delivery", attending: "Attending B" }),
  );
});

test("same as last case copies everything except a new ID and today's date (D-08)", () => {
  const last = draftFromTemplate(starterTemplates[1], ctx);
  const again = draftFromCase(last, "2027-08-15");
  assert.notEqual(again.caseId, last.caseId);
  assert.equal(again.date, "2027-08-15");
  assert.deepEqual(
    { ...again, caseId: "", date: "" },
    { ...last, caseId: "", date: "" },
  );
  again.attending = "changed";
  assert.equal(last.attending, "Attending A"); // a deep copy, not a shared object
});

test("defaults come from the most recent case; ties go to the case saved later", () => {
  const a = {
    ...draftFromTemplate(starterTemplates[0], ctx),
    date: "2027-08-10",
    site: "Old site",
  } as AcgmeCase;
  const b = {
    ...draftFromTemplate(starterTemplates[0], ctx),
    date: "2027-08-12",
    site: "Site B",
  } as AcgmeCase;
  const c = {
    ...draftFromTemplate(starterTemplates[0], ctx),
    date: "2027-08-12",
    site: "Site C",
  } as AcgmeCase;
  assert.equal(mostRecent([a, b, c])?.site, "Site C");
  assert.equal(mostRecent([c, a])?.site, "Site C");
  assert.deepEqual(defaultsFrom([], "2027-08-14"), {
    today: "2027-08-14",
    yearInProgram: 1,
    site: "",
    attending: "",
  });
  assert.equal(defaultsFrom([a, b], "2027-08-14").site, "Site B");
});

test("the stored-list validator rejects duplicates and malformed cases", () => {
  const d = draftFromTemplate(starterTemplates[0], ctx);
  assert.ok(isAcgmeCases([d]));
  assert.equal(isAcgmeCases([d, d]), false);
  assert.equal(isAcgmeCases([{ ...d, anesthesia: ["Laughing gas"] }]), false);
  assert.equal(isAcgmeCases([{ ...d, ageBand: "5 years" }]), false);
  assert.equal(isAcgmeCases("not a list"), false);
});

test("progress counts two-tap cases through the rule set alongside older records (D-05)", async () => {
  const { deriveRequirements } = await import("../content/cases");
  const epidural = draftFromTemplate(starterTemplates[0], ctx);
  const peds = draftFromTemplate(starterTemplates[2], ctx);
  const r = Object.fromEntries(
    deriveRequirements(
      [],
      [epidural, peds, { ...epidural, caseId: "G-ZZZZZ" }],
    ).map((x) => [x.id, x.completed]),
  );
  assert.equal(r.vaginal, 2);
  assert.equal(r.epidural, 2);
  assert.equal(r.p12, 1);
  assert.equal(r.cardiac, 0);
});

test("D-07: a template made from a case keeps the form values and drops header, note and flags", async () => {
  const { templateFromCase, isTemplates } =
    await import("../content/acgme/quickLog");
  const c = {
    ...draftFromTemplate(starterTemplates[1], ctx),
    procedure: "Synthetic repeat cesarean",
    note: "private",
  };
  const t = templateFromCase(c);
  assert.equal(t.title, "Synthetic repeat cesarean");
  assert.equal((t.body as Record<string, unknown>).note, undefined);
  assert.equal((t.body as Record<string, unknown>).site, undefined);
  assert.ok(isTemplates([t]));
  const again = draftFromTemplate(t, { ...ctx, today: "2027-09-01" });
  assert.deepEqual(minimumsCountedBy(again), minimumsCountedBy(c));
  assert.equal(again.procedure, "Synthetic repeat cesarean");
  assert.equal(isTemplates([t, t]), false);
});

test("D-06: an unfinished case is kept with what is missing, and counts once finished", async () => {
  const { asUnfinished } = await import("../content/acgme/quickLog");
  const d = draftFromTemplate(starterTemplates[0], {
    ...ctx,
    site: "",
    attending: "",
  });
  assert.deepEqual(asUnfinished(d).reconcile, ["Finish: Site, Attending"]);
  const done = draftFromTemplate(starterTemplates[0], ctx);
  assert.equal(asUnfinished(done).reconcile, undefined);
});

test("D-12: the private label and note are cleaned before storing; staff names stay", async () => {
  const { cleanPrivateFields, staffNames } =
    await import("../content/acgme/quickLog");
  const d = {
    ...draftFromTemplate(starterTemplates[1], ctx),
    procedure: "repeat C/S for Ms. Rosa Diaz",
    note: "Dr Attending A asked for 15 mg bupi; DOB 1/2/1990",
  };
  const { case: clean, findings } = cleanPrivateFields(d, staffNames([], d));
  assert.equal(clean.procedure, "repeat C/S for [NAME]");
  assert.equal(clean.note, "Dr Attending A asked for 15 mg bupi; [DATE]");
  assert.equal(findings.length, 2);
  assert.equal(
    cleanPrivateFields(draftFromTemplate(starterTemplates[0], ctx)).findings
      .length,
    0,
  );
});

test("D-09: known sites and attendings, most recent first, case-insensitive duplicates folded", async () => {
  const { knownValues } = await import("../content/acgme/quickLog");
  const mk = (date: string, site: string, attending: string) => ({
    ...draftFromTemplate(starterTemplates[0], ctx),
    date,
    site,
    attending,
  });
  const cases = [
    mk("2027-08-01", "Main OR", "Ada Okafor"),
    mk("2027-08-03", "L&D", "Ben Ito"),
    mk("2027-08-02", "main or", "ada okafor"),
    mk("2027-08-03", "ASC", ""),
  ];
  assert.deepEqual(knownValues(cases, "site"), ["ASC", "L&D", "main or"]);
  assert.deepEqual(knownValues(cases, "attending"), ["Ben Ito", "ada okafor"]);
  assert.deepEqual(knownValues([], "site"), []);
});

test("D-13: tags and complications are private: validated, filterable, never copied to a new case or template", async () => {
  const { templateFromCase } = await import("../content/acgme/quickLog");
  const { filterCases } = await import("../content/acgme/trash");
  const tagged = {
    ...draftFromTemplate(starterTemplates[0], ctx),
    caseId: "G-TAG22",
    tags: ["M&M" as const],
    complications: ["Awareness" as const],
  };
  const plain = {
    ...draftFromTemplate(starterTemplates[1], ctx),
    caseId: "G-PLN22",
  };
  assert.ok(isAcgmeCases([tagged, plain]));
  assert.equal(isAcgmeCases([{ ...tagged, tags: ["Gossip"] }]), false);
  assert.deepEqual(
    filterCases([tagged, plain], "M&M").map((c) => c.caseId),
    ["G-TAG22"],
  );
  assert.deepEqual(
    filterCases([tagged, plain], "Any complication").map((c) => c.caseId),
    ["G-TAG22"],
  );
  assert.equal(filterCases([tagged, plain], "All").length, 2);
  const copy = draftFromCase(tagged, "2027-08-15");
  assert.equal(copy.tags, undefined);
  assert.equal(copy.complications, undefined);
  const t = templateFromCase(tagged).body as Record<string, unknown>;
  assert.equal(t.tags, undefined);
  assert.equal(t.complications, undefined);
});

test("D-08a: confirmation preserves a concurrent append, refuses deletion or replacement", () => {
  const edited = draftFromTemplate(starterTemplates[0], ctx);
  const original = asUnfinished({ ...edited, site: "" });
  const another = draftFromCase(edited, ctx.today);
  const updated = confirmDraft([original, another], original, edited);
  assert.equal(updated[1], another);
  assert.equal(updated[0].site, ctx.site);
  assert.equal(updated[0].reconcile, undefined);
  assert.throws(
    () => confirmDraft([], original, edited),
    /changed or was removed/,
  );
  assert.throws(
    () => confirmDraft([{ ...original }], original, edited),
    /changed or was removed/,
  );
  assert.throws(
    () => confirmDraft([original], original, { ...edited, caseId: "G-OTHER" }),
    /changed or was removed/,
  );
});
