/**
 * S-1020 to S-1025 and S-996. Run node ops/audits/craft-k1/kit/case-replay.cjs [checkout] at the root.
 * Synthetic text only. All files, shares and prepared request text stay in memory.
 * The same case goes through the entry points in numbers/score.ts. No network or device calls.
 */
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const fromApp = createRequire(resolve(process.argv[2] ?? ".", "expo/package.json"));
fromApp("tsx/cjs");
const { readCapture } = fromApp("./features/capture/readCapture.ts");
const { planFromLines } = fromApp("./content/acgme/board.ts");
const { plannedForLog } = fromApp("./content/acgme/planToCase.ts");
const { toInboxItems } = fromApp("./content/acgme/siriInbox.ts");
const { firstDetailBuildText } = fromApp("./content/firstDetail.ts");
const { attendingMessage } = fromApp("./content/attendingMessage.ts");
const { workspaceJson, readBackup } = fromApp("./content/workspaceBackup.ts");
const { caseMeasures, caseToolLinks } = fromApp("./content/caseSizing.ts");
const W = fromApp("./content/caseWorkspace.ts");

const day = "2026-12-01", now = new Date(day + "T08:00:00Z"), band = "3 to <12 years";
const prefs = { yearInProgram: 1, site: "" };
const context = { ...prefs, today: day, site: "Main OR", attending: "Usual" };
const none = () => undefined, same = (s) => s;
const control = "T&A 4yo 17 kg", relative = control + ", mom 37yo at bedside";
const cases = { control, relative, ambiguous: "Stone, " + relative };
const entries = { typed: {}, note: { kind: "note" }, voice: { dictation: true }, board: { kind: "board" } };
const inboxOf = (text) => toInboxItems([{ id: "s", text, capturedAt: now.toISOString(), capturedOn: day }], new Set())[0];
const detailsOf = (text) => firstDetailBuildText(text, []);
// As in numbers/score.ts, an unanswered question carries a default band in the draft.
const needsAge = (page) => page.asks?.some((a) => a.field === "ageBand") || page.unconfirmed?.includes("ageBand");

function start(text, entry) {
  const { parsed, rows } = readCapture(text, [], entries[entry]);
  if (entry === "typed") {
    const started = W.startFromText(parsed.clean, day, prefs, [], "case-x", now, none, same, () => [], text);
    return started && W.withTyped(started.case, parsed.fields);
  }
  if (entry === "board") {
    const plan = planFromLines(rows, day, prefs)[0];
    return plan && W.fromPlanned(plan, now);
  }
  const plan = plannedForLog(parsed, {}, context, day, new Set());
  const source = entry === "note" ? "plan" : "dictation";
  return { ...W.fromPlanned(plan, now), ...W.startFromPlan(plan.draft, parsed, source, "case-x", now, none, same) };
}

let checks = 0, failures = 0;
function check(ok, label) {
  checks++;
  if (ok) return;
  failures++;
  console.error("FAIL " + label);
}

function verifyMeasurements(page, where) {
  const { ageMonths, weightKg } = caseMeasures(page);
  check(ageMonths === 48 && weightKg === 17 && !needsAge(page) && page.draft.ageBand === band, where + " measurements");
}

function checkCopy(text, where) {
  check(typeof text === "string" && text.trim().length > 0, where + " missing");
  check(!/\bstone\b/i.test(text), where + " retained the possible surname");
}

for (const [kind, text] of Object.entries(cases)) {
  for (const entry of Object.keys(entries)) {
    const label = kind + " / " + entry;
    const page = start(text, entry);
    check(!!page, label + " start");
    if (!page) continue;
    verifyMeasurements(page, label + " at capture");
    const saved = JSON.parse(JSON.stringify(page));
    verifyMeasurements(saved, label + " after serialization");
    const added = W.addPersonalItem(saved, "Review equipment", [], now);
    const index = added.case.checklist.findIndex((item) => item.text === "Review equipment");
    check(added.added && index >= 0, label + " add");
    if (index < 0) continue;
    verifyMeasurements(added.case, label + " after add");
    const edited = W.editCaseItem(added.case, index, "Check equipment", [], new Date(+now + 1000));
    check(edited.changed, label + " edit");
    verifyMeasurements(edited.case, label + " after edit");
    const file = workspaceJson([edited.case], [], [], now);
    checkCopy(file, label + " plans backup");
    const restored = readBackup(file);
    check(restored.kind === "workspace" && restored.cases.length === 1, label + " restore");
    if (restored.kind !== "workspace" || restored.cases.length !== 1) continue;
    const reopened = restored.cases[0];
    check(reopened.checklist.some((item) => item.text === "Check equipment"), label + " restored edit");
    verifyMeasurements(reopened, label + " after restore");
    const message = attendingMessage(reopened).text;
    // Only the pasted and dictated entries supply a written plan for this short example.
    if (entry === "note" || entry === "voice" || message) checkCopy(message, label + " prepared message");
  }
  const inbox = inboxOf(text);
  check(inbox?.fields?.ageBand === band, kind + " / Siri age");
  const detail = detailsOf(text);
  check(detail?.parsed?.fields?.ageBand === band, kind + " / first detail age");
  checkCopy(detail?.clean, kind + " / first detail prepared for sending");
}
console.log("S-1020. " + checks + " checks, " + failures + " failed. No output was sent.");

// Minimal reproductions of the independent reader's failures. No blind inputs.
const before = { checks, failures };
const app = fromApp("./utils/deidentify.ts");
const server = fromApp("../supabase/functions/_shared/deidentify.ts");
const reopened = (text, entry) => {
  const page = start(text, entry);
  return page && JSON.parse(JSON.stringify(page));
};

for (const [kind, prefix] of [
  ["parentheses", "Medical record number (MRN):\n"],
  ["period", "MRN.\r\n"],
  ["room", "ID:\nRoom 6 "],
  ["plain", "MRN:\n"],
]) {
  const text = prefix + "1145 72 M ankle ORIF", where = "S-1021 / " + kind;
  const clean = app.deidentify(text).clean;
  const inbox = inboxOf(text), detail = detailsOf(text);
  const masked = (s) => !!s && !/\b(?:1145|72)\b/i.test(s);
  check(clean === server.deidentify(text).clean, where + " server parity");
  for (const [source, output] of [["app", clean], ["inbox", inbox?.clean], ["outgoing", detail?.clean]]) {
    check(masked(output) && /ORIF/i.test(output), where + " " + source + " masking");
  }
  check(inbox && detail && !inbox.fields?.ageBand && !detail.parsed.fields.ageBand, where + " false age band");
  for (const entry of ["typed", "note"]) {
    const page = reopened(text, entry);
    check(page && masked(JSON.stringify(page)), where + " " + entry + " saved digits");
    if (!page) continue;
    const m = caseMeasures(page);
    check((needsAge(page) || !page.draft.ageBand) && m.ageMonths == null && !caseToolLinks(m).some((l) => l.params.age != null),
      where + " " + entry + " calculator age");
  }
}
const schedule = detailsOf("OR 6 1145 72 M ankle ORIF");
check(schedule?.parsed.fields.ageBand === "≥65 years" && /ORIF/i.test(schedule.clean),
  "S-1018 / unlabelled schedule lost the patient age or procedure");

for (const [kind, gap] of [["space", " "], ["double", "  "], ["tab", "\t"]]) {
  const detail = detailsOf("21M, ERCP. mom died at 97" + gap + "yrs");
  check(detail && /ERCP/i.test(detail.clean) && !/\b97\b/.test(detail.clean), "S-1024 / " + kind + " outgoing age");
}
for (const [id, text] of [
  ["S-1023", "EGD 72M, charge nurse is 40 years old and weighs 67 kg"],
  ["S-1025", "8yo T&A. stepbrother 12M weighs 34 kg"],
  ["S-1025 control", "8yo T&A. brother 12M weighs 34 kg"],
]) {
  for (const entry of Object.keys(entries)) {
    const page = reopened(text, entry), m = page && caseMeasures(page);
    check(m && m.weightKg == null && !caseToolLinks(m).some((l) => l.params.weight != null),
      id + " / " + entry + " assigned another person's weight");
  }
}
const days = "hernia repair 95 d/o 5 kg";
for (const entry of Object.keys(entries)) {
  const page = reopened(days, entry), m = page && caseMeasures(page);
  // As with weeks in board.ts, 95 days is three complete months. A question must leave calculators empty.
  const hasQuestion = page && needsAge(page);
  check(page && (hasQuestion || page.draft.ageBand === "3 months to <3 years"), "S-1022 / " + entry + " wrong band");
  check(m && (m.ageMonths == null || (!hasQuestion && m.ageMonths === 3))
    && caseToolLinks(m).every((l) => l.params.age == null || (!hasQuestion && l.toolId === "pediatric-setup" && l.params.age === "3")),
    "S-1022 / " + entry + " misread days");
}
const duration = "EGD, on Eliquis for 11 years";
const inbox = inboxOf(duration), detail = detailsOf(duration);
check(inbox && !inbox.fields?.ageBand, "S-996 / Siri read duration as age");
check(detail && !detail.parsed.fields.ageBand, "S-996 / outgoing draft read duration as age");
console.log("Review examples. " + (checks - before.checks) + " checks, " + (failures - before.failures) + " failed.");
if (failures) process.exitCode = 1;
