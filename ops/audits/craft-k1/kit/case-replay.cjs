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
const { planFromLines, isHeading } = fromApp("./content/acgme/board.ts");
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
const rawDetail = (text) => firstDetailBuildText(text, []);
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

const possibleSurname = /(?:^|[^\p{L}])stone(?!\p{L})/iu;

function containsText(value, pattern) {
  if (typeof value === "string") return pattern.test(value);
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(([key, field]) =>
    key !== "caseId" && key !== "id" && containsText(field, pattern));
}

function checkCopy(text, where, decoded = text) {
  check(typeof text === "string" && text.trim().length > 0, where + " missing");
  check(!containsText(decoded, possibleSurname), where + " retained the possible surname");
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
    checkCopy(file, label + " plans backup", JSON.parse(file));
    const restored = readBackup(file);
    check(restored.kind === "workspace" && restored.cases.length === 1, label + " restore");
    if (restored.kind !== "workspace" || restored.cases.length !== 1) continue;
    const reopened = restored.cases[0];
    check(reopened.checklist.some((item) => item.text === "Check equipment"), label + " restored edit");
    verifyMeasurements(reopened, label + " after restore");
    const message = attendingMessage(reopened).text;
    // Only the Note and dictated entries supply a written plan for this short example.
    if (entry === "note" || entry === "voice" || message) checkCopy(message, label + " prepared message");
  }
  const inbox = inboxOf(text);
  check(inbox?.fields?.ageBand === band, kind + " / Siri age");
  const detail = rawDetail(text);
  check(detail?.parsed?.fields?.ageBand === band, kind + " / raw first-detail age");
  checkCopy(detail?.clean, kind + " / raw first-detail helper");
}
console.log("S-1020. " + checks + " checks, " + failures + " failed. No output was sent.");

// Minimal reproductions of the independent reader's failures. No blind inputs.
const before = { checks, failures };
// S-1027. A suffix or a JSON escape can hide a number from word-boundary checks.
// Decode fields separately. Generated case labels can contain the same digits.
const recordFragment = /(?:^|\D)(?:114572|1145|72)(?!\d)/;
const exactOlderAge = /(?:^|\D)97(?!\d)/;
const roomOrClock = /(?:^|\D)(?:61145|1145|6)(?!\d)/;
const hasRecordFragment = (value) => containsText(value, recordFragment);

const assert = require("node:assert/strict");
for (const token of ["72M", "1145", "114572", "1145 72M"])
  assert.ok(hasRecordFragment(JSON.parse(JSON.stringify({ lines: [{ text: "chart\n" + token }] }))));
assert.ok(!hasRecordFragment({ id: "72M", draft: { caseId: "G-72ABC", procedure: "ORIF" } }));
assert.ok(containsText(["Stone72M"], possibleSurname) && !containsText("limestone", possibleSurname));
assert.ok(exactOlderAge.test("97yrs") && !exactOlderAge.test("[AGE>89]"));
assert.ok(roomOrClock.test("OR6") && roomOrClock.test("1145") && !roomOrClock.test("72 M ankle ORIF"));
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
  const inbox = inboxOf(text), detail = rawDetail(text);
  const masked = (s) => !!s && !hasRecordFragment(s);
  check(clean === server.deidentify(text).clean, where + " server parity");
  for (const [source, output] of [["app", clean], ["inbox", inbox?.clean], ["raw helper", detail?.clean]]) {
    check(masked(output) && /ORIF/i.test(output), where + " " + source + " masking");
  }
  check(inbox && detail && !inbox.fields?.ageBand && !detail.parsed.fields.ageBand, where + " false age band");
  for (const entry of ["typed", "note"]) {
    const page = reopened(text, entry);
    check(page && masked(page), where + " " + entry + " saved digits");
    if (!page) continue;
    const m = caseMeasures(page);
    check((needsAge(page) || !page.draft.ageBand) && m.ageMonths == null && !caseToolLinks(m).some((l) => l.params.age != null),
      where + " " + entry + " calculator age");
  }
}
const schedule = rawDetail("OR 6 1145 72 M ankle ORIF");
check(schedule?.parsed.fields.ageBand === "≥65 years" && /ORIF/i.test(schedule.clean),
  "S-1018 / unlabelled schedule lost the patient age or procedure");
check(schedule && !roomOrClock.test(schedule.clean), "S-1018 / raw helper kept the room or time");

for (const [kind, gap] of [["space", " "], ["double", "  "], ["tab", "\t"]]) {
  const detail = rawDetail("21M, ERCP. mom died at 97" + gap + "yrs");
  check(detail && /ERCP/i.test(detail.clean) && !exactOlderAge.test(detail.clean), "S-1024 / " + kind + " raw helper age");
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
const inbox = inboxOf(duration), detail = rawDetail(duration);
check(inbox && !inbox.fields?.ageBand, "S-996 / Siri read duration as age");
check(detail && !detail.parsed.fields.ageBand, "S-996 / raw helper read duration as age");
console.log("Review examples. " + (checks - before.checks) + " checks, " + (failures - before.failures) + " failed.");

// S-1026. Mirror CaptureSheet.capture for one new, non-demo case after local review.
// This tests the input to runCaseBuild, using its own formatting and an in-memory substitute
// for invoke. It never loads the service, a user's data or a network client.
const { runCaseBuild } = fromApp("./content/ai/caseBuildCall.ts");
const { checklistFor } = fromApp("./content/caseChecklists.ts");
const { caseSetupIndex } = fromApp("./content/caseSetupIndex.ts");
const { checklistsForLabel } = fromApp("./content/boardChecklists.ts");
const { isSampleBuild } = fromApp("./content/welcomeDemo.ts");
const setupName = (s) => (caseSetupIndex.find((x) => x.id === s)?.title ?? s).replace(/: case setup$/, "");
const matchSetups = (label, age) => checklistsForLabel(label, 2, age).map((c) => c.setupId);

async function prepared(text, options) {
  const read = readCapture(text, [], options);
  const { parsed, kind, several, rows } = read;
  const preview = parsed.clean;
  if (kind === "board" || several || isSampleBuild(false, text) ||
    !/[a-z]/i.test(preview.replace(/\[[^\]]+\]/g, "")) ||
    (!preview.includes("[") && preview.split("\n").every((s) => !s.trim() || isHeading(s))))
    return { preview, route: "held" };
  const detail = kind === "detail" && rows.length > 0 &&
    W.startFromText(preview, day, prefs, [], "case-y", now, checklistFor, setupName, matchSetups, text);
  const input = detail ? firstDetailBuildText(preview, []) : { clean: preview, parsed, staff: [] };
  if (!input) return { preview, route: "held" };
  let body;
  await runCaseBuild(async (request) => {
    body = request;
    return { status: 0, body: null };
  }, input);
  return { preview, route: detail ? "detail" : "note", body };
}

async function captureChecks() {
  const initial = { checks, failures };
  for (const [id, text, fault] of [
    ["S-1020 long", cases.ambiguous, possibleSurname],
    ["S-1020 short", "Stone, T&A 4yo 17 kg", possibleSurname],
    ["S-1021 plain", "MRN:\n1145 72 M ankle ORIF", recordFragment],
    ["S-1021 parentheses", "Medical record number (MRN):\n1145 72 M ankle ORIF", recordFragment],
    ["S-1021 period", "MRN.\r\n1145 72 M ankle ORIF", recordFragment],
    ["S-1021 room", "ID:\nRoom 6 1145 72 M ankle ORIF", recordFragment],
    ["S-1024 double", "21M, ERCP. mom died at 97  yrs", exactOlderAge],
    ["S-1024 tab", "21M, ERCP. mom died at 97\tyrs", exactOlderAge],
  ]) {
    for (const [label, options] of [["default", {}], ["Read as Few words", { kind: "detail" }], ["Read as Note", { kind: "note" }]]) {
      const { preview, route, body } = await prepared(text, options);
      const at = id + " / " + label + " → " + route;
      // D-155 permits a doubtful word on a local screen. The choice needs its own UI test.
      if (!id.startsWith("S-1020")) check(!fault.test(preview), at + " local preview");
      check(!!body?.clean, at + " missing fake body");
      if (body) check(!fault.test(body.clean), at + " fake body retained text");
    }
  }
  console.log("Capture with local fake. " + (checks - initial.checks) + " checks, " +
    (failures - initial.failures) + " failed. No request was sent.");
  console.log("Total " + checks + " checks, " + failures + " failed.");
  if (failures) process.exitCode = 1;
}
captureChecks().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
