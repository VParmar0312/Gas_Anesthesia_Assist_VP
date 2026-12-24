/** S-683, S-688, S-689: a column of another place, time or person is not the case's: its field is owed. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { asListed, readCaseList } from "../content/acgme/caseImport";
import { type AcgmeCase, asGiven } from "../content/acgme/caseModel";

type Procedure = Extract<AcgmeCase, { kind: "procedure" }>;
const LAST = { yearInProgram: 2 as const, site: "Last site", attending: "Last attending", today: "2026-12-23" };
/** What each row of a list gives; "" is owed. */
const read = (head: string, ...lines: string[]) =>
  readCaseList([`Date,${head}`, ...lines.map((l) => `2026-12-01,${l}`)].join("\n"), [], LAST).rows.map((r) => {
    const { ageBand, procedure, category } = asGiven(asListed(r)) as Procedure;
    return { site: r.draft.site, age: ageBand || "", procedure: procedure ?? "", category };
  });
const ages = (head: string, ...lines: string[]) => read(head, ...lines).map((r) => r.age);
const INFANT = "3 months to <3 years";
const ADULT = "12 to <65 years";

test("S-683 close test: a column of another place leaves the site owed when it is the only one", () => {
  for (const h of ["Hospital stay", "Next hospital", "Outside hospital", "Admitting hospital", "ICU location", "Holding location", "Preop location", "Pre-op location", "Location (PACU)", "Ward/ICU location", "Hospital service", "Old hospital", "Arrival facility"]) {
    assert.equal(read(h, "3")[0].site, "", h);
    for (const [head, cells] of [[`${h},Hospital`, "3,Main OR"], [`Hospital,${h}`, "Main OR,3"]]) assert.equal(read(head, cells)[0].site, "Main OR", head);
  }
  // Also with the kind of list, form or teaching site said in it.
  for (const h of ["Institution/Site", "Hospital/Institution", "Site (Institution)", "sitename", "hospitalname", "facilityname", "ORLocation", "casesite", "Hospital Affiliation", "Site visited", "Site used", "Program site", "Site (required)", "Treating facility", "Site of care", "Epic location", "VA hospital", "University hospital"])
    assert.equal(read(h, "Main OR")[0].site, "Main OR", h);
  for (const h of ["Site", "Hospital name", "Home hospital", "OR location", "Site of service", "Service location", "Hospital/Location", "Site/Role", "Hospital & Level", "Clinical site", "Training site", "Case location", "Location of surgery", "Primary hospital", "Hospital system", "Surgery center location", "Scheduled location"])
    assert.equal(read(h, "Main OR")[0].site, "Main OR", h);
});

test("S-683: with a header that Gas does not know, the place of the room does not stand in for the site", () => {
  for (const h of ["Hospital/Institution", "Institution/Site", "sitename", "Site visited", "VA hospital", "Program site", "Mercy hospital"])
    for (const room of ["Location", "OR location", "Case location"])
      assert.equal(read(`${h},${room}`, "Main OR,OR 5")[0].site, h === "Mercy hospital" ? "" : "Main OR", `${h},${room}`);
  for (const room of ["Location", "OR location"]) {
    assert.equal(read(`Mercy location,${room}`, "Main OR,OR 5")[0].site, "", room);
    assert.equal(read(`Holding location,${room}`, "3,Main OR")[0].site, "Main OR", `${room} beside another place that Gas knows`);
  }
  assert.equal(read("Mercy hospital,Location,Site", "3,OR 5,Main OR")[0].site, "Main OR");
});

test("S-683 close test: an operation of another time is not the case's, and gives no category", () => {
  for (const h of ["Old Procedure", "Next procedure", "Upcoming surgery", "Former operation", "Cancelled procedure", "Earlier surgery"]) {
    const [r] = read(h, "CABG");
    assert.deepEqual([r.procedure, r.category], ["", undefined], h);
    assert.equal(read(`${h},Procedure`, "CABG,TKA")[0].procedure, "TKA", h);
  }
  // Not an earlier one.
  for (const h of ["Procedure/Priority", "Procedure (priority)", "Surgery/Priority"]) {
    assert.equal(read(h, "TKA")[0].procedure, "TKA", h);
    assert.equal(read(`${h},Procedure`, "Elective,TKA")[0].procedure, "TKA", h);
  }
  // Its headers are without end, so a word that Gas does not know is no reason to leave the operation out.
  for (const h of ["Epic procedure", "Scheduled procedure", "Postop procedure", "Index procedure", "Case description", "Gold standard procedure"]) assert.equal(read(h, "TKA")[0].procedure, "TKA", h);
});

test("S-683 close test: another person's age is not the patient's", () => {
  for (const h of ["Baby age", "Twin age", "Husband's age", "Newborn age", "Age at death"]) {
    assert.deepEqual(ages(h, "3"), [""], h);
    assert.deepEqual([...ages(`${h},Age`, "3,45"), ...ages(`Age,${h}`, "45,3")], [ADULT, ADULT], h);
  }
  for (const h of ["Age", "Age (yrs)", "AgeYears", "Age at time of surgery", "Age/Sex", "Age (y/o)", "Pediatric age", "Age (approx)", "Age on day of surgery"]) assert.deepEqual(ages(h, "45"), [ADULT], h);
  for (const h of ["ACGME age group", "Estimated age", "Age est", "Age (calc)", "Age (decimal)", "Age (completed years)", "Age at admission", "Age Grp", "Age Cat", "Age/ASA", "Age (required)", "Age when seen"]) assert.deepEqual(ages(h, "45"), [ADULT], h);
  // A header with "age" over the units is the units' column, also before the age.
  for (const h of ["Age type", "Age qualifier"]) assert.deepEqual([...ages(`${h},Age`, "months,8"), ...ages(`Age,${h}`, "8,months")], [INFANT, INFANT], h);
});

test("S-683 close test: a unit with nothing but days, and the weeks of a pregnancy, are not the age's", () => {
  for (const x of ["Days", "days", "D"]) assert.deepEqual([...ages("Age,Unit", `45,${x}`), ...ages("Unit,Age", `${x},45`)], ["", ""], x);
  assert.deepEqual(ages("Age,Unit", "45,Days", "50,Nights"), ["", ""]);
  assert.deepEqual(ages("Age,Unit", "10,days", "8,months", "45,years"), ["<3 months", INFANT, ADULT], "beside other units they are one");
  assert.deepEqual(ages("Age,Units", "10,days"), ["<3 months"]);
  for (const x of ["39", "G39", "GA 39", "g38+2", "EGA39"])
    assert.deepEqual([...ages("Age,GA,Units", `30,${x},weeks`), ...ages("GA,Units,Age", `${x},weeks,30`), ...ages("Age,Sex,GA,Units", `30,F,${x},weeks`)], ["", "", ""], x);
  assert.deepEqual(ages("Age,GA,Units", "30,G39,years"), [ADULT]);
});

test("S-688 close test: a site column that Gas does not read, for it can name a patient or a room, leaves the site owed on every row", () => {
  for (const h of ["Location name", "Name of hospital", "Anesthesia location", "Anesthetizing location", "Site code", "Hospital code", "Room/Location", "Location/Room"]) {
    assert.deepEqual(read(h, "Main OR", "East").map((r) => r.site), ["", ""], h);
    assert.equal(read(`${h},Hospital`, "3,Main OR")[0].site, "Main OR", h);
    assert.equal(read(`Hospital,${h}`, "Main OR,3")[0].site, "Main OR", h);
  }
  // A patient's number, or something else on the body or about the place, says nothing of another site.
  for (const h of ["Hospital number", "Hospital MRN", "Hospital account", "Room", "Surgical site", "Block site", "Site level", "Anesthesia type", "Patient name"])
    assert.equal(read(h, "3")[0].site, "Last site", h);
  const technique = (h: string) => (readCaseList(`Date,${h}\n2026-12-01,Spinal`, [], LAST).rows[0].draft as Procedure).anesthesia;
  for (const h of ["Anesthesia", "Anesthesia type", "Type of anesthesia", "Anesthesia/Location", "Anesthesia technique by location"]) assert.deepEqual(technique(h), ["Spinal"], h);
});

test("S-689 close test: beside a hospital or a site, a location that can be the room is not the site, in either order", () => {
  for (const place of ["Hospital", "Site", "Facility", "Hospital name", "Institution/Site"])
    for (const room of ["Location", "OR location", "Service location"]) {
      assert.equal(read(`${room},${place}`, "OR 5,Main OR")[0].site, "Main OR", `${room},${place}`);
      assert.equal(read(`${place},${room}`, "Main OR,OR 5")[0].site, "Main OR", `${place},${room}`);
      // The hospital left empty: the last case's does not stand in for what the list says.
      assert.deepEqual([read(`${room},${place}`, "OR 5,")[0].site, read(`${place},${room}`, ",OR 5")[0].site], ["", ""], `${room} alone`);
    }
  // Another place, or a number, is no hospital of the case's: the location is still read.
  for (const other of ["Hospital stay", "Outside hospital", "Referring hospital", "Hospital number", "Home hospital", "Surgical site"])
    assert.equal(read(`Location,${other}`, "Main OR,3")[0].site, "Main OR", other);
  // Nor is what a column tells about the hospital in place of naming it.
  for (const [about, cell] of [["Hospital city", "Springfield"], ["Site city", "Springfield"], ["City of hospital", "Springfield"], ["Hospital state", "OH"], ["Hospital department", "Surgery"], ["Facility dept", "Surgery"], ["Site setting", "Inpatient"], ["Site description", "Inpatient"], ["Hospital group", "Example Health"], ["Hospital network", "Example Health"], ["Hospital system", "Example Health"], ["Hospital affiliation", "Example Health"], ["Site rotation", "Cardiac"], ["Facility service", "Cardiac"], ["Hospital program", "Anesthesiology"], ["Site residency", "Anesthesiology"], ["Hospital procedure", "TKA"], ["Facility surgery", "TKA"], ["Site log", "3"], ["Facility entry", "3"]])
    for (const room of ["Location", "OR location"]) assert.equal(read(`${room},${about}`, `Main OR,${cell}`)[0].site, "Main OR", `${room},${about}`);
  for (const names of ["Rotation site", "Program site", "Site of service", "Site of care", "Clinical site", "Surgery facility", "Hospital campus"])
    assert.equal(read(`Location,${names}`, "OR 5,Main OR")[0].site, "Main OR", names);
  assert.equal(read("Location", "OR 5")[0].site, "OR 5");
});
