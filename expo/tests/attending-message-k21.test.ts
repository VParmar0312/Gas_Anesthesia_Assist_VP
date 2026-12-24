/**
 * K-21: the plan as a text to the attending: only what the resident recorded, nothing that tells who or where the
 * patient is, and never sent by Gas. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { attendingMessage as build, cleanMessage, messageTo, unsaid } from "../content/attendingMessage";
import { catalog } from "../content/catalog";
import { addAttendingPrefs, addPersonalItem, addPlanText, applyPlanForm, newCase, type GasCase } from "../content/caseWorkspace";
import { PLAN_SECTIONS, type PlanForm } from "../content/planForm";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const attendingMessage = (...a: Parameters<typeof build>) => build(...a).text;
const now = new Date(2026, 11, 24, 12), WHO = "Dr Quill", BAND = "12 to <65 years";
const start = (more: object = {}): GasCase =>
  newCase("1", row("G-7K3Q1", "2026-12-25", { procedure: "Whipple", attending: WHO, asa: 3, anesthesia: [], ...more } as Partial<AcgmeCase>), "manual", "synthetic", now);
const form = (chips: PlanForm["chips"], notes: PlanForm["notes"] = {}): PlanForm => ({ chips, notes, updatedAt: now.toISOString() });
const planned = (): GasCase =>
  applyPlanForm(
    start({ anesthesia: ["General", "Epidural"], airwayTechniques: ["Oral ETT"], difficultAirway: "Anticipated", vascularAccess: ["Arterial line"], monitoring: ["Bispectral index"] }),
    form(
      { induction: ["Propofol", "Rocuronium"], ponv: ["Ondansetron", "Dexamethasone"], destination: ["ICU"] },
      { pain: "Thoracic epidural before induction\nToradol at the end?", history: "OSA on CPAP" },
    ),
    now,
  ).case;

test("K-21: the message names the case and the plan the resident recorded, the question last", () => {
  assert.equal(
    attendingMessage(planned()),
    [
      "Hi Dr Quill, my plan for this case:",
      `Whipple, age ${BAND}, ASA 3`,
      "History: OSA on CPAP",
      "Anesthetic: General + Epidural; induction Propofol + Rocuronium",
      "Airway: Oral ETT; difficult airway anticipated",
      "Access and monitors: Arterial line; Bispectral index",
      "Pain: Thoracic epidural before induction",
      "PONV: Ondansetron + Dexamethasone",
      "After: ICU",
      "Question: Toradol at the end?",
    ].join("\n"),
  );
});

test("K-21: what the attending's list names first comes first, and the list itself is not in the message", () => {
  const prefers = ["Zebrafish: antiemetics discussed early, PONV", "Zebrafish arterial line before induction"];
  const labels = attendingMessage(planned(), prefers).split("\n").map((l) => l.split(":")[0]);
  assert.deepEqual(labels.slice(2), ["PONV", "Access and monitors", "History", "Anesthetic", "Airway", "Pain", "After", "Question"]);
  const c = addAttendingPrefs(planned(), { name: WHO, items: prefers, updatedAt: now.toISOString() }, now).case;
  assert.doesNotMatch(attendingMessage(c, prefers), /Zebrafish/);
  assert.deepEqual(unsaid(["Arterial line", "Warm room"], attendingMessage(c, prefers)), ["Warm room"], "the resident alone is told the rest");
});

test("K-21: a suggested value, an open question, a checklist's line and a default are never the plan", () => {
  const c = planned();
  const hinted: GasCase = {
    ...c,
    draft: { ...c.draft, procedure: "Guessed operation", attending: "Dr Guess", monitoring: ["TEE"], vascularAccess: ["Pulmonary artery catheter"] } as AcgmeCase,
    asks: [{ field: "asa" }, { field: "ageBand" }] as GasCase["asks"],
    history: [
      ...c.history,
      {
        at: now.toISOString(), input: "ai", added: "x",
        fields: [
          { field: "procedure", before: "", after: "Guessed operation", suggested: true },
          { field: "attending", before: "", after: "Dr Guess", suggested: true },
          { field: "monitoring", before: [], after: ["TEE"], suggested: true },
          { field: "vascularAccess", before: [], after: ["Pulmonary artery catheter"], suggested: true },
        ],
      } as unknown as GasCase["history"][number],
    ],
    checklist: [
      ...c.checklist,
      { text: "Suggested cell saver", done: false, from: "plan", phase: "Your plan", source: "ai", suggested: true },
      { text: "Setup sheet bronchoscope", done: false, from: "setup", phase: "Airway", source: "setup-whipple" },
    ],
  };
  const m = attendingMessage(hinted);
  assert.match(m, /^Hi, my plan for this case:\nHistory: /, "no guessed name, operation, age or ASA class");
  assert.match(m, /Oral ETT/);
  assert.doesNotMatch(m, /Guess|TEE|artery catheter|cell saver|bronchoscope|ASA|years/);
  assert.equal(messageTo(hinted), "");
});

test("K-21: nothing planned, or the sample: no message", () => {
  assert.equal(attendingMessage(start()), "");
  assert.equal(attendingMessage({ ...planned(), draft: { ...planned().draft, sample: true } }), "");
  // A question alone is worth asking.
  const q = addPersonalItem(start(), "Epidural for this one?", [], now).case;
  assert.equal(attendingMessage(q), `Hi Dr Quill, my plan for this case:\nWhipple, age ${BAND}, ASA 3\nQuestion: Epidural for this one?`);
});

const WHOSE = ["John Zebra 62M in OR 7, MRN 1234567", "Mrs Jane Zebra, 62 yo F, room 12, DOB 3/4/1964", "Zebra, John 62M rm 4B, MRN 1234567", "Zebra 62M, room 1204", "in Rm. 4 62F Lopez wants no block", "Zebra 62 yo F, bed 5-12"];
const TELLS = /Zebra|Lopez|Jane|John|\b62\b|\bOR ?7|12, |4B|1234567|1964|\broom|\brm\b|1204|-12/i;
test("K-21: a name, a room, a record number or an exact age in any free field is not in the message", () => {
  for (const who of WHOSE) {
    const notes = Object.fromEntries(PLAN_SECTIONS.map((s) => [s.id, `${who}\n${s.title} text kept`]));
    // Written straight onto the case, as an old copy or a restored file may hold it: nothing here was cleaned before.
    let c: GasCase = { ...start({ procedure: `Whipple ${who}`, anesthesia: ["General"] }), planForm: form({ pain: [who] }, notes) };
    c = addPersonalItem(addPlanText(c, `${who}. Keep warm`, "plan", now).case, `${who}?`, [], now).case;
    const m = attendingMessage(c);
    assert.doesNotMatch(m, TELLS, m);
    for (const kept of ["Whipple", BAND, "Induction text kept", "Destination text kept", "Notes text kept", "Keep warm"]) assert.ok(m.includes(kept), `${kept}\n${m}`);
  }
});

test("K-21: an edit is checked again, and what it lost is told", () => {
  const before = attendingMessage(planned());
  assert.deepEqual(cleanMessage(before, BAND, [WHO]), { text: before, taken: "" });
  for (const who of [...WHOSE, "Zebra 62M in OR 7, from Boston 12/3/26"]) {
    const r = cleanMessage(`${before}\n${who}`, BAND, [WHO]);
    assert.doesNotMatch(r.text, TELLS);
    assert.match(r.taken, /name.*the room.*the exact age/);
    assert.deepEqual(cleanMessage(r.text, BAND, [WHO]), { text: r.text, taken: "" }, "the next tap finds nothing more");
  }
  // The name is known by the age beside it, so it is read before the age goes.
  for (const [typed, clean] of [["Zebra 62M", "[NAME]"], ["Zebra 62 yo F, no block", "[NAME], no block"], ["62F Lopez wants no block", "[NAME] wants no block"], ["93 year old woman, Zebra", "woman, [NAME]"]])
    assert.deepEqual(cleanMessage(typed, BAND, [WHO]), { text: clean, taken: "1 name, the exact age" });
  // The case keeps no age band: the age is then the only word on how old the patient is.
  assert.equal(cleanMessage("62M", "", []).text, "62M");
});

test("K-21: an exact age and a room go in each way they are written", () => {
  for (const age of ["62 y", "62y", "62 yrs", "62 years", "62 y.o.", "62yoM", "62YOF", "62 y male", "62 male", "male 62", "62 woman", "91 y", "Age: 62", "age is 62", "F62", "M/62", "62/M", "pt is 62 y", "ASA 3 F 62", "male 62 in clinic", "seen at age 62"]) {
    const r = cleanMessage(`80 kg, ${age}, MP2`, BAND, []);
    assert.doesNotMatch(r.text, /62|91/, `${age}: ${r.text}`);
    assert.match(r.text, /^80 kg,.*MP2$/);
    assert.equal(r.taken, "the exact age", age);
  }
  assert.equal(cleanMessage("5 d old, 3 kg", "<3 months", []).text, "3 kg");
  assert.equal(cleanMessage("10 mo old fracture", "3 months to <3 years", []).text, "fracture");
  assert.equal(cleanMessage("TKA 72y, spinal", "≥65 years", []).text, "TKA, spinal");
  assert.equal(cleanMessage("10 mo, 8 kg", "3 months to <3 years", []).text, "8 kg");
  for (const room of ["in OR 7", "OR#7", "Rm. 4", "rm 1204", "room number 4", "Room no 4", "Room 12-B", "bed 5-12", "PACU 5", "in ICU 12", "L&D 4", "cath lab 2", "theatre 3", "in or 7"])
    assert.deepEqual(cleanMessage(`ketamine ${room}`, BAND, []), { text: "ketamine", taken: "the room" }, room);
  // A line that held nothing else goes whole.
  assert.equal(cleanMessage("Pain: ketamine\nAlso: room 12\n\nThanks", BAND, []).text, "Pain: ketamine\n\nThanks");
  assert.equal(cleanMessage("Hi, my plan for OR 7:", BAND, []).text, "Hi, my plan");
});

test("K-21: amounts, sizes, positions and durations of the plan stay as typed", () => {
  for (const kept of [
    "Rocuronium 30 or 50 mg", "14 F foley", "foley 16 F", "fell 5 years ago", "OR 2 units of blood", "DM for 10 years", "Two 18 g IVs", "extubate in the OR",
    "Turn bed 180 after induction", "Bed 90 degrees, arms tucked", "Extubate head of bed 30 degrees", "head up, bed 30", "39 F left DLT", "9F MAC in RIJ", "7 F triple lumen RIJ",
    "12 F pigtail", "24F PEG", "18 F OGT", "28 F R chest tube", "room 72 F", "keep room 24 C", "OR temp 75F", "OR 1:1", "ketamine 0.5 OR 1.5 mg", "ketamine OR 1/2 mg", "albumin OR 500 mL", "ICU 2 days",
    "PRBC 14 days old", "SVT at age 5", "DM 10 y", "40 pack year", "RA 20 yrs on MTX", "MI 3 yr prior", "smoker 50 years", "ASA 3 male", "male 80 kg", "HR 62", "half doses if ≥ 65 y", "5-year survival", "MAC for 30–55-year-olds",
  ])
    assert.deepEqual(cleanMessage(kept, BAND, []), { text: kept, taken: "" });
});

test("K-21: the message for every operation in the Library passes the check whole", () => {
  for (const e of catalog.filter((x) => x.kind === "procedure")) {
    const chips = Object.fromEntries(PLAN_SECTIONS.map((s) => [s.id, s.chips]));
    const m = attendingMessage({ ...start({ procedure: e.title }), planForm: form(chips) });
    assert.ok(m.includes(e.title) && !m.includes("["), m);
  }
});

/** The sheet over the phone's stores: what was copied and shared, and where the text is. */
async function sheet(t: Parameters<typeof appStores>[0], c = planned(), staff = [WHO]) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => [{ name: WHO, items: ["Zebrafish blanket"], updatedAt: now.toISOString() }]);
  const copied: string[] = [], shared: string[] = [];
  const RN = { Platform: { OS: "ios" }, Share: { share: async (x: { message: string }) => (shared.push(x.message), { action: "sharedAction" }) } };
  const s = screen("features/attending/MessageAttending.tsx", data, {
    "react-native": RN,
    "expo-clipboard": { setStringAsync: async (x: string) => void copied.push(x) },
  });
  const draw = () => s.draw("MessageAttending", { c, staff });
  const field = () => draw().find((n) => n.props.label === "Message")!.props;
  return { draw, field, copied, shared, data };
}

test("K-21: one tap opens the message; copy and share give the text on the screen, and an edit that names the patient goes nowhere", async (t) => {
  const s = await sheet(t);
  const own = attendingMessage(planned(), ["Zebrafish blanket"]);
  press(s.draw(), "Message to Dr Quill");
  assert.equal(s.field().value, own);
  assert.match(s.draw().map(textIn).join("\n"), /Leave the patient’s name and numbers out of a text message\.[\s\S]*Only you see this\. It is not in the message\.\nZebrafish blanket/);
  await press(s.draw(), "Copy");
  await press(s.draw(), "Share");
  assert.deepEqual([s.copied, s.shared], [[own], [own]]);
  assert.doesNotMatch(own, /Zebrafish/);

  s.field().onChange(`${own}\nJohn Zebra in OR 7`);
  await press(s.draw(), "Share");
  assert.equal(s.shared.length, 1, "the text is shown without them first");
  assert.match(s.draw().map(textIn).join("\n"), /Taken out: 1 name, the room\. Read it again, then tap once more\./);
  assert.doesNotMatch(s.field().value, /Zebra|OR 7/);
  await press(s.draw(), "Share");
  assert.equal(s.shared[1], s.field().value);
});

test("K-21: however the attending's name is written, the first tap copies what the screen shows", async (t) => {
  for (const [typed, hi] of [["Quill, Peter", "Dr Quill"], ["Peter Quill, MD", "Dr Peter Quill"], ["quill", "Dr Quill"], ["dr quill", "Dr Quill"], ["Drummond", "Dr Drummond"], ["Prof. Quill", "Prof. Quill"]]) {
    const c = planned();
    const s = await sheet(t, { ...c, draft: { ...c.draft, attending: typed } }, [typed]);
    press(s.draw(), `Message to ${typed}`);
    const shown = s.field().value;
    assert.ok(shown.startsWith(`Hi ${hi}, my plan for this case:\n`), shown);
    await press(s.draw(), "Copy");
    assert.deepEqual(s.copied, [shown], typed);
  }
});

test("K-21: what the check took from the plan is told as the message opens", async (t) => {
  const c = applyPlanForm(start(), form({}, { notes: "Warm the room, OR 7" }), now).case;
  const s = await sheet(t, c);
  press(s.draw(), "Message to Dr Quill");
  assert.match(s.field().value, /\nAlso: Warm the room$/);
  assert.match(s.draw().map(textIn).join("\n"), /Taken out: the room\. Read it before you send it\./);
  await press(s.draw(), "Copy");
  assert.deepEqual(s.copied, [s.field().value]);
});

test("K-21: it is offered while the case is being prepared, on the case page's plan, and is under the lock's cover", async (t) => {
  assert.deepEqual((await sheet(t, { ...planned(), loggedAt: now.toISOString() })).draw(), [], "not once the case is logged");
  const s = await sheet(t);
  press(s.draw(), "Message to Dr Quill");
  // CaseEditorSheet is drawn by GuardedModal, which the lock hides.
  assert.ok(s.draw().some((n) => n.type === "CaseEditorSheet"));
  assert.ok(!(await s.data.gasStorage.getAllKeys()).some((k) => /message/i.test(k)), "no copy is kept");
  const list = readFileSync(join(__dirname, "../features/case/CaseSetupList.tsx"), "utf8");
  assert.match(list, /title: "Plan and notes",\s*content: \(\s*<>\s*<MessageAttending /, "two taps from the page: the fold, then the message");
});
