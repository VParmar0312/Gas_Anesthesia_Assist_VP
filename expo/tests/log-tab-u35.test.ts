// U3.5 (S-007): the Log tab's one filled button, its three lists as Flowline case cards, the capture sheet's log mode
// and the confirm sheet's date chips. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileText, source } from "./helpers/source";
import { LIST_NOTE } from "../content/acgme/caseModel";
import { draftFromTemplate, asUnfinished } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { recentDays, reopenQuestion } from "../content/logQuestions";

const root = join(__dirname, "..");
const flat = (p: string) => readFileSync(join(root, p), "utf8").replace(/\s+/g, " ");
const ctx = { today: "2027-01-10", yearInProgram: 2 as const, site: "Synthetic General", attending: "Dr Test" };
const labor = draftFromTemplate(starterTemplates.find((t) => t.id === "labor-epidural")!, ctx);

test("U3.5: Log a case is the Log tab's one filled button and opens the capture sheet in log mode", () => {
  const log = flat("app/(tabs)/log/index.tsx");
  assert.match(
    log,
    /<Button title="Log a case" hint="[^"]+" onPress=\{\(\) => router\.push\(\{ pathname: "\/capture", params: \{ mode: "log" \} \}\) \} \/>/,
  );
  // The order on the tab: segment and ⋯, Log a case, the lists, the one-time older-log offer right under them (design
  // fix, rule 9), then the shortcuts and the older log.
  const at = (s: string) => {
    const i = log.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  const order = ["<Segmented", 'title="⋯"', 'title="Log a case"', "<QuickLog acgme={view.acgme} />", "<CaseList acgme={view.acgme} />", '<OlderLog place="banner" />', "<BackupNudge />", "<QuickLogShortcuts />", "<OlderHistory />"];
  for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), `${order[i - 1]} before ${order[i]}`);
  // Every other button the Cases view draws is secondary: no Button or AsyncButton without subtle, plain (C2.2) or danger, in every
  // component the Cases view places (the notices, the Siri queue's cards, the day wrap-up, the lists, the receipt, the
  // shortcuts, the older log). SiriInbox.tsx is read from its queue card on: its banner is Today's, not the Log tab's.
  const placed = ["<LogNotices />", "<SiriInbox />", "<WrapUp />", "<QuickLog acgme={view.acgme} />", "<CaseList acgme={view.acgme} />", '<OlderLog place="banner" />', "<BackupNudge />", "<QuickLogShortcuts />", "<OlderHistory />"];
  for (const p of placed) assert.ok(log.includes(p), `the Cases view places ${p}`);
  const siri = flat("features/SiriInbox.tsx");
  const views: [string, string][] = [
    ...["features/LogNotices.tsx", "features/log/WrapUp.tsx", "features/log/WrapUpRow.tsx", "features/log/QuickLog.tsx", "features/log/LogLists.tsx", "features/log/Receipt.tsx", "features/log/Shortcuts.tsx", "features/CaseList.tsx", "features/log/OlderHistory.tsx", "features/log/OlderLog.tsx", "features/log/BackupNudge.tsx"].map((f): [string, string] => [f, flat(f)]),
    ["features/SiriInbox.tsx (queue)", siri.slice(siri.indexOf("function InboxCard("))],
  ];
  for (const [f, src] of views) {
    const tags = src.match(/<(Async)?Button\b[^>]*?\/?>/g) ?? [];
    // U3.6 (K-23a): the wrap-up sheet's bar holds that sheet's one filled primary, drawn over the tab, never on it:
    // "Log 5 cases" while cases are open, or (rebase fix pass, nothing open) "Log a case", which closes the wrap-up
    // before the log sheet opens. The two are the only exceptions and never drawn together (`empty` is "no card");
    // every other wrap-up control (the answer chips) stays secondary, and the entry is a Row, not a button.
    const sheetPrimary = /^<Button (title=\{foot\.log\} disabled=\{busy\}|title="Log a case" hint="Closes the wrap-up)/;
    if (f === "features/log/WrapUp.tsx") {
      assert.equal(tags.filter((t) => sheetPrimary.test(t)).length, 2, "the wrap-up sheet's filled Log and its empty Log a case");
      const footer = src.slice(src.indexOf("const footer ="), src.indexOf("const card ="));
      assert.match(footer, /\{cards\.length > 0 && foot\.log \? \( <Button title=\{foot\.log\} disabled=\{busy\}/, "drawn in the sheet's footer, with cases");
      assert.match(footer, /\{empty \? \( <Button title="Log a case" hint="Closes the wrap-up/, "drawn in the sheet's footer, with none");
      assert.match(src, /const empty = storesLoaded && cards\.length === 0;/, "never both");
      assert.match(src, /<CaseEditorSheet title="Wrap up" [^<]*? actions=\{footer\} >/, "the footer is the sheet's actions");
    }
    for (const tag of tags.filter((t) => !(f === "features/log/WrapUp.tsx" && sheetPrimary.test(t))))
      assert.match(tag, /\b(subtle|danger|plain)\b/, `${f}: ${tag.slice(0, 80)}`);
  }
  assert.ok(siri.indexOf("function InboxCard(") > siri.indexOf("export function SiriInboxBanner("), "the banner comes before the queue card");
  assert.doesNotMatch(flat("features/log/Receipt.tsx"), /<Button\b/, "the receipt's actions are the toast's text buttons");
});

test("U3.5: the capture sheet in log mode is titled Log a case, logs as its filled action and builds as the secondary", () => {
  const src = source("capture").replace(/\s+/g, " ");
  assert.match(src, /const logMode = mode === "log";/);
  assert.match(src, /title=\{into \? "Add a pasted plan" : logMode \? "Log a case" : "Start a case"\}/);
  // S-897, table procedure: each gives the reason of a failed save to the form (onError).
  assert.match(
    src,
    /<AsyncButton title="Log it" disabled=\{busy\} onError=\{refuse\} action=\{\(\) => capture\("log"\)\} \/> <AsyncButton title=\{shown\?\.kind === "detail" \? "Start the case" : "Build case"\} subtle disabled=\{busy\} onError=\{refuse\} action=\{\(\) => capture\("build"\)\} \/>/,
  );
  // Only while there is text, nothing waits for review, and the sheet is not adding to a case or reading a board.
  assert.match(src, /logMode && text\.trim\(\) && !pending && !into && !isBoard \?/);
  assert.match(src, /const primary = logFirst \? logFirst : text\.trim\(\) \?/);
});

test("U3.5: the three lists' cards say what the case owes or what is next; a changed case never goes back to filing", async () => {
  const { toFinishCard, readyCard, loggedCard, toFinishCases, cardFacts, READY_TO_FILE } = await import(
    "../features/log/logListsModel"
  );
  assert.equal(READY_TO_FILE, "Ready to file");
  const owing = asUnfinished({ ...labor, site: "", attending: "" } as AcgmeCase);
  assert.deepEqual(toFinishCases([labor, owing]), [owing]);
  const f = toFinishCard(owing);
  assert.equal(f.stage, "toFinish");
  assert.deepEqual(f.owed, ["Site", "Attending"]);
  assert.equal(f.when, "Sun 10 Jan");
  assert.equal(f.facts.at(-1), owing.caseId, "the case ID is the last fact");
  const r = readyCard(labor);
  assert.equal(r.stage, "ready");
  assert.ok(!r.facts.includes(labor.caseId), "the queue's card leaves the ID to the filing screen");
  assert.ok(cardFacts(labor).length <= 4);
  assert.match(loggedCard(labor, "changed", false, true).next ?? "", /Review the existing entry on ACGME/);
  assert.notEqual(loggedCard(labor, "changed", false, true).stage, "ready");
  assert.equal(loggedCard(labor, "filed", false, true).stage, "filed");
  // S-325: how a case stands is not written as its next step ("Next: filed on ACGME").
  for (const status of ["filed", "changed"] as const) assert.equal(loggedCard(labor, status, false, true).standing, true);
  assert.equal(loggedCard(labor, "filed", false, true).next, "Filed on ACGME");
  assert.equal(loggedCard(labor, undefined, true, true).standing, undefined, "a step still reads Next:");
  assert.match(fileText("components/flow/CaseCard.tsx"), /\) : standing && !compact \? \(\s*<Text [^>]*>\{next\}<\/Text>/);
  assert.equal(loggedCard(labor, undefined, true, true).next, "finish in preparation");
  assert.equal(loggedCard(labor, undefined, false, false).next, undefined, "a student's log has no filing line");
});

test("U3.5: the confirm sheet offers the case date as chips, today first, in the date question's words", () => {
  assert.deepEqual(
    recentDays("2027-01-10").map((d) => d.label),
    ["Today", "Yesterday", "Fri 8 Jan", "Thu 7 Jan", "Wed 6 Jan"],
  );
  assert.deepEqual(recentDays("not a day"), []);
  // The date question reopened on a case shows the same days and words.
  const shell = { id: "c", createdAt: "", updatedAt: "", setupIds: [], draft: labor, checklist: [], history: [], status: "done" as const };
  const q = reopenQuestion(shell as never, "date", { today: "2027-01-10" });
  assert.deepEqual(q?.options, recentDays("2027-01-10").map((d) => d.day));
  assert.deepEqual(q?.labels, Object.fromEntries(recentDays("2027-01-10").map((d) => [d.day, d.label])));
  const sheet = flat("features/log/QuickLogSheet.tsx");
  assert.match(
    sheet,
    /<Choice label="Case date" options=\{days\.map\(\(d\) => d\.day\)\} display=\{\(d\) => days\.find\(\(x\) => x\.day === d\)\?\.label \?\? d\} value=\{draft\.date\} onChange=\{\(v\) => set\(\{ date: v \}\)\} \/> <Accordion title="Change details"/,
  );
  // Any other day is still typed under Change details.
  assert.match(sheet, /<Field label="Case date \(YYYY-MM-DD\)" value=\{draft\.date\}/);
});

// U3.5 design fixes (rules 2, 8, 9): each assertion below fails on the version before the fixes.
test("U3.5 design fix (rule 2): the shortcuts are one label; the templates are chip rows on the page, not a wall or a box in a box", () => {
  const quick = flat("features/log/QuickLog.tsx");
  const shortcuts = flat("features/log/Shortcuts.tsx");
  // No panel with a tinted header band around the shortcuts; one label in the lists' own style.
  assert.doesNotMatch(quick, /<Panel\b/);
  assert.match(quick, /<View style=\{\{ gap: 8 \}\}> <Txt bold>Shortcuts<\/Txt> <Shortcuts /);
  // No second "Templates" or "Your templates" label above the chips.
  assert.doesNotMatch(shortcuts, /<Txt[^>]*>\s*(Your templates|Templates)\s*<\/Txt>/);
  // Each set of templates is one horizontal row of chips on the page background (critic fix, rule 2: no chips inside
  // the rows' filled surface); only the last case and its copy count share a RowGroup.
  assert.equal((shortcuts.match(/<ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator=\{false\}/g) ?? []).length, 2);
  assert.doesNotMatch(shortcuts, /flexWrap: "wrap", gap: 8 \}\}> \{(own|orderedTemplates)\.map/);
  assert.match(shortcuts, /<\/RowGroup> \) : null\} \{\/\*[^*]*\*\/\} \{ownRow\} \{starterRow\}/);
  assert.equal((shortcuts.match(/<RowGroup>/g) ?? []).length, 1, "one filled surface, for the last case's rows");
  const group = shortcuts.slice(shortcuts.indexOf("<RowGroup>"), shortcuts.indexOf("</RowGroup>"));
  assert.doesNotMatch(group, /\{(ownRow|starterRow)\}/, "no template chips inside the filled surface");
  assert.doesNotMatch(shortcuts, /marginHorizontal: -16/, "no panel to bleed out of");
});

test("U3.5 design fix (rule 9): an empty Logged list is open and says what will appear, with no chevron and no second action", () => {
  const list = flat("features/CaseList.tsx");
  assert.match(list, /const empty = cases\.loaded && !cases\.error && cases\.data\.length === 0;/);
  const branch = list.slice(list.indexOf("{empty ? ("), list.indexOf(") : ( // U1.6c"));
  // C2.4 (T-C2.4), table procedure: was a View with a bold and a muted Txt; the empty state's section form draws both.
  assert.match(branch, /^\{empty \? \( <EmptyState section title="Logged"> Cases you log appear here, newest first\. <\/EmptyState> $/);
  assert.doesNotMatch(branch, /<Row\b|<Button\b|expanded=/);
  // The overflow lines of the two lists above point at the same list name.
  const lists = flat("features/log/LogLists.tsx");
  assert.equal((lists.match(/more under Logged`/g) ?? []).length, 2);
  assert.doesNotMatch(lists, /Your cases/);
});

test("U3.5 copy fix (rule 8): the older-log offer is two short sentences whose verb is the button's, naming the older log", async () => {
  const { olderLogOffer } = await import("../features/log/olderLogModel");
  const offer = olderLogOffer(12, false, "banner");
  assert.equal(offer?.text, "Bring 12 cases from your older log into Logged. Nothing counts twice.");
  assert.equal(olderLogOffer(1, false, "banner")?.text, "Bring 1 case from your older log into Logged. Nothing counts twice.");
  // The sentence starts with the button's verb, and has no semicolon.
  assert.equal(offer?.action, "Bring 12 older cases in");
  assert.equal(offer?.text?.split(" ")[0], offer?.action.split(" ")[0]);
  assert.doesNotMatch(offer?.text ?? "", /;|Older log/);
  assert.doesNotMatch(offer?.text ?? "", /backup|this log|History/);
  // The row it names is the fold's own title.
  assert.match(flat("features/log/OlderHistory.tsx"), /title=\{loaded && !error \? `Older log \(\$\{data\.length\}\)` : "Older log"\}/);
});

test("U3.5 design fix (rules 2, 9): the older-log banner has no card of its own, so it reads as part of the empty list", () => {
  const banner = flat("features/log/OlderLog.tsx");
  assert.doesNotMatch(banner, /<Card\b/);
  assert.match(banner, /return \( <View style=\{\{ gap: 8 \}\}> \{error\} <Txt>\{offer\.text\}<\/Txt>/);
});

// U3.7 merge (S-083): the welcome sample is never filed. The Logged card says what the sample is instead of a filing
// line, and a tap never goes to the filing screen. Fails on the U3.5 patch before
// this fix, where loggedCard said "file on ACGME" and openCase pushed /file for every case without a preparation.
test("U3.5 + U3.7: the welcome sample's Logged card never offers filing, and a tap opens neither /file nor the confirm sheet", async () => {
  const { loggedCard, openTarget } = await import("../features/log/logListsModel");
  const { SAMPLE_ROW } = await import("../content/sample");
  const sample: AcgmeCase = { ...labor, sample: true };
  for (const status of [undefined, "ready", "draft"] as const) {
    const card = loggedCard(sample, status, false, true);
    // U3.7's one wording for the sample's row replaces any filing line.
    assert.equal(card.next, SAMPLE_ROW, `no filing line (${status})`);
    assert.notEqual(card.stage, "ready");
  }
  // A student's log has no filing lines at all, so the sample's card says nothing there either.
  assert.equal(loggedCard(sample, undefined, false, false).next, undefined);
  // A real case keeps its filing line and its filing screen.
  assert.equal(loggedCard(labor, undefined, false, true, labor.date).next, "file on ACGME");
  assert.deepEqual(openTarget(labor, { status: undefined }, true, true), { to: "file" });
  // The sample opens its preparation, else nothing; never the filing screen, and never the confirm sheet, whose
  // "Counts toward" line would contradict "never counted" (U3.5 fix pass; before U3.5 the sample's row had no tap).
  assert.deepEqual(openTarget(sample, { status: undefined, preparation: "prep-1" }, true, true), { to: "case", id: "prep-1" });
  for (const f of [{ status: undefined }, null] as const)
    for (const acgme of [true, false])
      for (const hasQuick of [true, false])
        assert.equal(openTarget(sample, f, acgme, hasQuick), null, `no target (${JSON.stringify(f)}, ${acgme}, ${hasQuick})`);
  // The rest of openCase's routing: a carried-over case reviews, a submitted one files, a student reviews.
  const carried = { ...labor, reconcile: ["site"] } as AcgmeCase;
  assert.deepEqual(openTarget(carried, { status: undefined }, true, true), { to: "review" });
  assert.deepEqual(openTarget(carried, { status: "submitted", preparation: "p" }, true, true), { to: "file" });
  assert.deepEqual(openTarget(labor, null, false, true), { to: "review" });
  // A student gets no filing (B-18a): without the confirm sheet a student's logged case has no target, never /file.
  // Fails on the U3.5 patch before this fix, where the student's case fell through to { to: "file" }.
  assert.equal(openTarget(labor, null, false, false), null);
  for (const f of [null, { status: undefined }, { status: "submitted" as const }] as const)
    for (const hasQuick of [true, false])
      assert.notDeepEqual(openTarget(labor, f, false, hasQuick), { to: "file" }, `student never files (${JSON.stringify(f)}, ${hasQuick})`);
  // Repeat (the swipe and the button) stays off for the sample: tests/sample-case.test.ts pins both (U3.7).
  const list = flat("features/CaseList.tsx");
  assert.match(list, /const target = openTarget\(c, f, acgme, !!quick\);/);
  // openCase goes to the filing screen only when openTarget says so.
  const open = list.slice(list.indexOf("const openCase ="), list.indexOf("const [shown, more]"));
  assert.equal((open.match(/router\.push\(`\/file\//g) ?? []).length, 1);
  assert.match(open, /if \(target\?\.to === "file"\) router\.push\(`\/file\/\$\{c\.caseId\}`\);/);
});

// U3.5 review fix: Undo used to write to the log directly, beside the owner's write guard, so a second tap while a
// write ran started a second write. It now runs inside write, which runs inside exclusive(writing, ...).
test("U3.5 review fix: Undo goes through the owner's write, so a second tap while a write runs is refused", async () => {
  const { exclusive } = await import("../features/log/receiptModel");
  const flag = { current: false };
  const runs: string[] = [];
  let release: () => void = () => undefined;
  const first = exclusive(flag, () => new Promise<void>((done) => { runs.push("first"); release = done; }));
  assert.equal(await exclusive(flag, async () => { runs.push("second"); }), false, "the second tap is refused");
  assert.deepEqual(runs, ["first"], "and its action never starts");
  release();
  assert.equal(await first, true);
  assert.equal(flag.current, false);
  // A write that throws clears the guard too, so the next tap runs.
  await assert.rejects(exclusive(flag, async () => { throw new Error("synthetic failure"); }));
  assert.equal(flag.current, false);
  assert.equal(await exclusive(flag, async () => { runs.push("third"); }), true);
  assert.deepEqual(runs, ["first", "third"]);
  // The Quick Log's write is exclusive on the owner's ref, and Undo's one log write is inside it.
  const state = flat("features/log/quickLogState.ts");
  assert.match(state, /const write = \(action: \(\) => Promise<void>\) => exclusive\(writing, async \(\) => \{/);
  const undo = state.slice(state.indexOf("const undo = "), state.indexOf("const cancel = "));
  assert.match(undo, /^const undo = \(\) => void write\(async \(\) => \{ if \(!saved\) return;/);
  assert.match(undo, /if \(!receiptUndo\(undone, cases, filing\)\) return; try \{ await acgmeCaseStore\.update\(\(v\) => undoReceipt\(v, undone\)\);/);
  assert.equal((undo.match(/acgmeCaseStore\.update/g) ?? []).length, 1);
});

test("S-650, S-575: the lists stay while the confirm sheet is over them, Other takes the keyboard, and an imported case is not called an older one", () => {
  const quick = flat("features/log/QuickLog.tsx");
  assert.equal(quick.match(/if \(!q\) return null;/g)?.length, 2);
  assert.match(quick, /if \(!q \|\| q\.draft\) return \{ pinned: null, page: \[\] \};/);
  assert.match(flat("components/flow/QuestionCard.tsx"), /onSubmit=\{commitTyped\} autoFocus=\{other\} \/>/);
  const say = flat("features/log/QuickLogSheet.tsx").match(/const from = \(notes: string\[\]\) => \((.*?)\); /)![1];
  const from = new Function("notes", "LIST_NOTE", `return ${say}`) as (notes: string[], list: RegExp) => string;
  assert.equal(from(["Imported from your case list: check the rest of the form"], LIST_NOTE), "Please check.");
  assert.equal(from(["Planned from a pasted plan: check it matches what was done"], LIST_NOTE), "Please check.");
  assert.equal(from(["Site was not kept"], LIST_NOTE), "From your older log. Please check:");
});
