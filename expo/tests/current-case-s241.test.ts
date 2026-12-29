/**
 * S-241, S-242: the case in the room stays the current case past midnight, OR, Today and Add to case agree on it, and no
 * two open cases read alike on a button that writes to one. Synthetic cases only.
 */
import { afterEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readFileSync } from "node:fs";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { DELETED_FROM_LOG } from "../content/acgme/trash";
import { caseDiff, caseMarks, caseName, casePlace, dayWord } from "../content/caseName";
import { caseForPage, currentCase, markCurrent, markInRoom } from "../content/caseNow";
import { type CaseAsk, type GasCase, isGasCases, newCase, toggleCaseItem } from "../content/caseWorkspace";
import { addDays, localDate, roomClock } from "../content/serviceDay";
import { upcoming } from "../content/todayCases";
import { readBackup, workspaceJson } from "../content/workspaceBackup";
import { otherCaseCard } from "../features/case/orCaseCards";
import { wrapUpSections } from "../features/log/wrapUpModel";
import { planSections } from "../features/plan/planModel";
import { openCaseFacts, todayView } from "../features/today/todayView";

const NIGHT = "2026-12-31";
const DAY = "2027-01-01";
const ASKED: CaseAsk[] = [{ field: "asa", question: "ASA class?", options: ["2", "3"] }];
const HOUR = 3600000;

function mk(id: string, procedure: string | undefined, date: string, asa: 1 | 2 | 3 = 2, asks?: CaseAsk[]): GasCase {
  const draft: ProcedureCase = {
    kind: "procedure", caseId: `G-${id}`, date, procedure, yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR",
    attending: "Attending A", asa, emergency: false, anesthesia: ["General"], lifeThreatening: "None",
    difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [],
  };
  return { ...newCase(id, draft, "manual", "started", new Date("2026-12-31T12:00:00")), asks };
}

/** Labels compared as read: the no-break spaces inside a difference (tested on their own below) are spaces here. */
const plain = (s: string) => s.replace(/\u00a0/g, " ");

/** The phone's clock, in its own time zone. */
const setClock = (local: string) => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date"], now: new Date(local) });
};
afterEach(() => mock.timers.reset());

/** The current case for each reader, which must agree: OR and the native bar, Add to case, Today's list and its hero. */
function current(cases: GasCase[]): string | undefined {
  const today = localDate();
  const ids = [
    currentCase(cases, today).current?.id,
    caseForPage(cases, today)?.id,
    upcoming(cases, today)[0]?.id,
    todayView({ work: cases, log: [], today, acgme: true }).hero?.key.replace("case-", ""),
  ];
  assert.equal(new Set(ids).size, 1, `OR, Add to case and Today name one case: ${ids.join(", ")}`);
  return ids[0];
}
const work = (cases: GasCase[], id: string) => markInRoom(cases, id, new Date());
const at = (cases: GasCase[], local: string) => {
  setClock(local);
  return current(cases);
};

/** Worked in the room at 23:30; the next day's case is first in the list, as a case started last is. */
function nightCase() {
  setClock(`${NIGHT}T23:30:00`);
  return work([mk("am", "TKA", DAY), mk("night", "Lap chole", NIGHT)], "night");
}

for (const zone of ["America/Chicago", "Asia/Kolkata"])
  test(`S-241: the case worked in the room at 23:30 stays current past midnight, for up to 24 hours (${zone})`, () => {
    const before = process.env.TZ;
    process.env.TZ = zone;
    try {
      const cases = nightCase();
      assert.equal(current(cases), "night");
      assert.equal(at(cases, `${DAY}T00:30:00`), "night");
      assert.equal(at(cases, `${DAY}T21:30:00`), "night", "22 hours");
      assert.equal(at(cases, "2027-01-02T00:30:00"), undefined, "25 hours: neither yesterday's case nor an old mark");
      assert.equal(at([...cases, mk("next", "Hernia", "2027-01-02")], "2027-01-02T00:30:00"), "next");
      // Never longer than 24 hours, at any minute.
      for (let m = 0; m < 180; m++) {
        const now = new Date(`${DAY}T22:00:00`).getTime() + m * 60000;
        mock.timers.setTime(now);
        if (now - Date.parse(cases[1].roomAt!) >= 24 * HOUR) assert.equal(current(cases), localDate() === DAY ? "am" : undefined);
      }
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  });

test("S-241: logged, removed or replaced by another case in the room, it is no longer current", () => {
  const cases = nightCase();
  setClock(`${DAY}T00:30:00`);
  const change = (patch: Partial<GasCase>) => cases.map((c) => (c.id === "night" ? { ...c, ...patch } : c));
  assert.equal(current(change({ loggedAt: new Date().toISOString() })), "am");
  assert.equal(current(cases.filter((c) => c.id !== "night")), "am");
  const removed = { at: new Date().toISOString(), input: "manual" as const, added: DELETED_FROM_LOG };
  assert.equal(current(change({ history: [...cases[1].history, removed] })), "am");
  assert.equal(current(work(cases, "am")), "am");
  assert.deepEqual(currentCase(work(cases, "am"), DAY).others, [], "yesterday's case leaves the list with it");
});

test("S-241: a case replaced in the room does not come back when the one that replaced it is logged or removed", () => {
  const cases = [...nightCase(), mk("next", "Hernia", DAY)];
  setClock(`${DAY}T07:00:00`);
  const replaced = work(cases, "next");
  assert.deepEqual(replaced.filter((c) => c.roomAt).map((c) => c.id), ["next"], "one mark");
  assert.deepEqual(replaced[1], (({ roomAt: _was, ...c }) => c)(cases[1]), "nothing else of the first case changes");
  const done = (patch: Partial<GasCase>) => replaced.map((c) => (c.id === "next" ? { ...c, ...patch } : c));
  setClock(`${DAY}T09:00:00`);
  assert.equal(current(done({ loggedAt: new Date().toISOString() })), "am");
  assert.equal(current(replaced.filter((c) => c.id !== "next")), "am");
  // Marked while the clock was days ahead: opening another case ends that mark too.
  setClock("2027-01-03T10:00:00");
  const ahead = work([mk("late", "Lap chole", "2027-01-02"), mk("am", "TKA", DAY)], "late");
  setClock(`${DAY}T08:00:00`);
  const back = work(ahead, "am");
  assert.equal(current(back), "am");
  assert.equal(at(back, "2027-01-02T10:30:00"), "late", "that day's own case, by its date");
  assert.equal(back[0].roomAt, undefined);
});

test("S-241: the clock set back, or a new time zone, neither drops the case nor lets an old mark win", () => {
  const cases = nightCase();
  assert.equal(at([mk("evening", "Hernia", NIGHT), ...cases], `${NIGHT}T22:30:00`), "night", "back one hour");
  // Another case opened in the room at the earlier time still replaces it.
  assert.equal(current(work([...cases, mk("next", "Hernia", NIGHT)], "next")), "next");
  assert.equal(at([mk("then", "Hernia", "2026-12-29"), ...cases], "2026-12-29T23:30:00"), "then", "back two days");
  // Flown west over midnight: the case's day is tomorrow's here, and it is still the one in the room.
  const zone = process.env.TZ;
  try {
    process.env.TZ = "Europe/London";
    setClock(`${DAY}T00:10:00`);
    const marked = work([mk("la", "TKA", NIGHT), mk("night", "Lap chole", DAY)], "night");
    const now = Date.now();
    process.env.TZ = "America/Los_Angeles";
    mock.timers.setTime(now + HOUR);
    assert.equal(localDate(), NIGHT);
    assert.equal(current(marked), "night");
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

test("S-241: only an open case dated today or yesterday is marked, and the mark changes nothing else", () => {
  setClock(`${NIGHT}T20:00:00`);
  const logged = { ...mk("done", "TKA", NIGHT), loggedAt: new Date().toISOString() };
  const cases = [mk("am", "TKA", DAY), mk("old", "Lap chole", "2026-12-10"), logged, mk("now", "Lap chole", NIGHT)];
  // The same list back, so nothing is written.
  for (const id of ["am", "old", "done", "gone"]) assert.equal(work(cases, id), cases, id);
  const { roomAt, ...rest } = work(cases, "now")[3];
  assert.equal(roomAt, new Date().toISOString());
  assert.deepEqual(rest, cases[3], "the date of service, updatedAt, the history and the draft stay");
  assert.equal(work(cases, "now")[0], cases[0]);
});

test("S-241: a note on an older page does not move the target, and today's first open case is current without a mark", () => {
  setClock(`${DAY}T10:00:00`);
  const later = (c: GasCase) => ({ ...c, updatedAt: new Date().toISOString() });
  assert.equal(current([mk("first", "TKA", DAY), later(mk("second", "Lap chole", DAY))]), "first");
  assert.equal(current([mk("t", "TKA", "2027-01-02"), mk("d", "Lap chole", DAY)]), "d", "today before tomorrow");
});

test("S-241: the backup carries the mark; a mark that is not text is refused, and one that is not a time holds nothing", () => {
  const [, night] = nightCase();
  const back = readBackup(workspaceJson([night], [], [], new Date()));
  assert.ok(back.kind !== "acgme");
  assert.equal(back.cases[0].roomAt, night.roomAt);
  assert.ok(!isGasCases([{ ...night, roomAt: 5 }]));
  // Why an older build reads such a page: a field the check does not know is let through.
  assert.ok(isGasCases([{ ...night, unknownField: 5 }]));
  setClock(`${DAY}T00:30:00`);
  assert.equal(current([{ ...night, roomAt: "not a time" }]), undefined);
});

test("S-242: the name on a button says the day unless it is today, and what separates two cases of one name", () => {
  const name = (c: GasCase, ...others: GasCase[]) => plain(caseName(c, [c, ...others], DAY));
  const c = mk("c", "Lap chole", DAY, 3);
  assert.equal(name(c), "Lap chole");
  assert.equal(name(c, mk("o", "TKA", DAY)), "Lap chole");
  assert.equal(name(c, mk("o", "lap  chole ", DAY)), "Lap chole · ASA 3");
  assert.equal(name(c, mk("o", "Lap chole", DAY, 3)), "Lap chole · 1st of 2");
  assert.equal(name(c, mk("o", "Lap chole", DAY, 2, ASKED)), "Lap chole · 1st of 2", "an ASA still asked for is not known");
  assert.equal(name(c, mk("o", "Lap chole", DAY, 2), mk("p", "Lap chole", DAY, 2)), "Lap chole · 1st of 3");
  assert.equal(name(c, { ...mk("o", "Lap chole", DAY), loggedAt: "2027-01-01T10:00:00Z" }), "Lap chole", "one logged");
  assert.equal(name({ ...c, loggedAt: "2027-01-01T10:00:00Z" }, mk("o", "Lap chole", DAY)), "Lap chole · Logged");
  assert.equal(name(mk("n", undefined, DAY)), "your case");
  assert.equal(plain(caseName(mk("n", "", "2027-01-02"), [mk("m", undefined, "2027-01-02"), mk("n", "", "2027-01-02")], DAY)), "your case · Tomorrow · 2nd of 2");
  assert.equal(name(mk("t", "Lap chole", "2027-01-02"), c), "Lap chole · Tomorrow");
  assert.equal(name(mk("y", "Lap chole", NIGHT), c), "Lap chole · Yesterday");
  assert.equal(name(mk("w", "Lap chole", "2026-12-30"), c), "Lap chole · Wed 30 Dec 2026");
  assert.equal(dayWord(DAY, DAY), "Today");
  const many = Array.from({ length: 23 }, (_, i) => mk(`m${i}`, "Cataract", DAY));
  assert.deepEqual([0, 1, 2, 3, 10, 11, 12, 20, 21, 22].map((i) => plain(caseDiff(many[i], many)).split(" ")[0]),
    ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd"]);
});

test("S-242: the case entered first is the 1st, wherever the list puts it; a board's cases keep their order", () => {
  const entered = (id: string, time: string): GasCase => ({ ...mk(id, "Lap chole", DAY), createdAt: new Date(`${DAY}T${time}:00`).toISOString() });
  // A new case goes first in the list (CaptureSheet), so the list holds the later one first.
  const first = entered("a", "07:00"), second = entered("b", "11:00");
  const both = [second, first];
  assert.deepEqual([first, second].map((c) => plain(caseName(c, both, DAY))), ["Lap chole · 1st of 2", "Lap chole · 2nd of 2"]);
  assert.equal(currentCase(both, DAY).current?.id, "b", "only the number follows the time; the list keeps its order");
  // Three from one paste have one time: the board's order. One entered later comes after them.
  const board = ["x", "y", "z"].map((id) => entered(id, "06:00"));
  assert.deepEqual([...board, second].map((c) => plain(caseDiff(c, [second, ...board]))), ["1st of 4", "2nd of 4", "3rd of 4", "4th of 4"]);
});

test("S-242: a difference never breaks across lines", () => {
  const a = mk("a", "Lap chole", DAY, 2), b = mk("b", "Lap chole", DAY, 3), twin = mk("t", "Lap chole", DAY, 3);
  assert.equal(caseDiff(b, [a, b]), "ASA\u00a03");
  assert.equal(caseDiff(twin, [b, twin]), "2nd\u00a0of\u00a02");
  assert.equal(casePlace(twin, [b, twin]), "2nd\u00a0of\u00a02", "casePlace still finds it");
});

test("S-242: over random lists, no two open cases have the same words", () => {
  let seed = 7;
  const pick = <T,>(a: T[]) => a[(seed = (seed * 48271) % 2147483647) % a.length];
  for (let k = 0; k < 3000; k++) {
    const cases = Array.from({ length: pick([2, 3, 4, 5, 6]) }, (_, i) =>
      mk(`c${i}`, pick(["Lap chole", "lap chole ", "TKA", undefined, ""]), pick([DAY, "2027-01-02", NIGHT, "2026-12-20", "2025-12-20"]),
        pick<1 | 2 | 3>([1, 2, 3]), pick([undefined, ASKED])));
    const words = cases.map((c) => caseName(c, cases, DAY).toLowerCase());
    assert.equal(new Set(words).size, cases.length, words.join(" | "));
  }
});

test("S-242: the cards and lines that show the case carry the same difference, once", () => {
  const a = mk("a", "Lap chole", DAY, 2), b = mk("b", "Lap chole", DAY, 3), twin = mk("t", "Lap chole", DAY, 3);
  assert.deepEqual(openCaseFacts(b, [a, b]).map(plain), ["ASA 3", "General", "12 to <65 years", "Attending A"]);
  assert.deepEqual(otherCaseCard(b, DAY, [a, b, twin]).facts.map(plain), ["2nd of 3", "General", "ASA 3", "12 to <65 years"]);
  const view = todayView({ work: [b, twin], log: [], today: DAY, acgme: true });
  assert.deepEqual([view.hero, ...view.more].map((c) => plain(c?.facts[0] ?? "")), ["1st of 2", "2nd of 2"]);
  // A folded row draws no facts, so it has the difference on a line of its own; the hero shows it under its title.
  const rows = todayView({ work: [mk("m", "Lap chole", "2027-01-02"), b, twin, mk("k", "TKA", DAY)], log: [], today: DAY, acgme: true });
  assert.deepEqual([rows.hero, ...rows.more].map((c) => [c?.title, plain(c?.mark ?? "")]),
    [["Lap chole", ""], ["Lap chole", "2nd of 2"], ["TKA", ""], ["Lap chole", "Tomorrow"]]);
  // Alike as the buttons compare them: capitals and doubled spaces do not tell two rows apart.
  const spaced = todayView({ work: [mk("k", "TKA", DAY), mk("s", "LAP  chole", DAY, 3), twin], log: [], today: DAY, acgme: true });
  assert.deepEqual(spaced.more.map((c) => plain(c.mark ?? "")), ["1st of 2", "2nd of 2"]);
  // The line is drawn on a compact card too, with no line limit, so a long name cannot push the difference off the row.
  const card = read("components/flow/CaseCard.tsx");
  assert.match(card, /\{mark \? \( <Text style=\{\{ color: t\.muted, fontSize: typeScale\.subhead\.size, lineHeight: typeScale\.subhead\.line \}\}>\{mark\}<\/Text> \) : null\}/);
  assert.match(read("app/(tabs)/today/index.tsx"), /mark=\{c\.mark\}/);
  // Under the title the ASA class is already on the header line, so only a place in the list is added.
  assert.equal(casePlace(b, [a, b]), "");
  assert.equal(plain(casePlace(twin, [b, twin])), "2nd of 2");
  assert.deepEqual(caseMarks(twin, [b, twin], "2027-01-02").map(plain), ["Yesterday", "2nd of 2"]);
  // The night case is in the room on Today and OR, and says its day.
  const cases = nightCase();
  setClock(`${DAY}T00:30:00`);
  const hero = todayView({ work: cases, log: [], today: DAY, acgme: true }).hero!;
  assert.deepEqual([hero.when, hero.stage], ["Yesterday", "room"]);
  assert.deepEqual([otherCaseCard(cases[1], DAY, cases).when, otherCaseCard(cases[1], DAY, cases).stage], ["Yesterday", "room"]);
});

test("S-241: the welcome sample opened in the room never stands in front of the resident's own case", () => {
  setClock(`${DAY}T10:00:00`);
  const sample = mk("sample", "Laparoscopic cholecystectomy", DAY);
  sample.draft.sample = true;
  assert.equal(current(work([sample], "sample")), "sample", "alone, it is still the current case");
  // A new case goes first in the list (CaptureSheet).
  const cases = work([mk("real", "Appendectomy", DAY), sample], "sample");
  assert.equal(current(cases), "real");
  assert.equal(at([mk("am", "TKA", "2027-01-02"), ...cases.slice(1)], "2027-01-02T00:30:00"), "am", "nor past midnight");
});

test("S-242: Wrap up's answer, check and case page buttons name one case each", () => {
  // The drug page's words for the two cases of one name and day; the section's heading gives the day.
  const a = mk("a", "Lap chole", DAY, 2, ASKED), b = mk("b", "Lap chole", DAY, 2, ASKED);
  const titles = (cases: GasCase[]) => wrapUpSections(cases, DAY).flatMap((s) => s.cards.map((c) => plain(c.title)));
  assert.deepEqual(titles([a, b]), ["Lap chole · 1st of 2", "Lap chole · 2nd of 2"]);
  assert.deepEqual([a, b].map((c) => plain(caseName(c, [a, b], DAY))), titles([a, b]));
  assert.deepEqual(titles([mk("a", "Lap chole", DAY, 2), mk("b", "Lap chole", DAY, 3)]), ["Lap chole · ASA 2", "Lap chole · ASA 3"]);
  // One name on two days: the heading is not in a button's spoken name, so the title has the day too, only then.
  assert.deepEqual(titles([a, mk("y", "Lap chole", NIGHT), mk("k", "TKA", NIGHT)]), ["Lap chole", "Lap chole · Yesterday", "TKA"]);
  // The welcome sample has no card, but it counts, so the number is the drug page's.
  const sample = mk("s", "Lap chole", DAY);
  sample.draft.sample = true;
  assert.deepEqual(titles([sample, a]), [plain(caseName(a, [sample, a], DAY))]);
  const many = [DAY, NIGHT, "2026-12-28"].flatMap((d, i) => ["Lap chole", "lap  chole", undefined, ""].map((p, j) => mk(`${i}${j}`, p, d)));
  assert.equal(new Set(titles(many).map((x) => x.toLowerCase())).size, many.length);
  assert.equal((read("features/log/WrapUp.tsx") + read("features/log/WrapUpRow.tsx")).match(/label=\{`[^`]*\$\{c\.title\}[^`]*`\}/g)?.length, 3, "answer, check, case page");
});

test("S-242: Plan's cards and Remove buttons read apart too", () => {
  const a = mk("a", "Lap chole", DAY, 2), b = mk("b", "Lap chole", DAY, 3), t = mk("t", "Lap chole", "2027-01-02");
  const cards = planSections([a, b, t], DAY).flatMap((s) => s.cards);
  assert.deepEqual(cards.map((c) => [plain(c.mark ?? ""), plain(c.facts[0])]), [["ASA 2", "ASA 2"], ["ASA 3", "ASA 3"], ["", "General"]]);
  const logged = { ...a, loggedAt: "2027-01-01T10:00:00Z" };
  assert.deepEqual(planSections([logged, b], DAY).flatMap((s) => s.cards.map((c) => c.mark)), [undefined, undefined]);
  assert.match(read("app/(tabs)/plan/index.tsx"), /`Remove \$\{c\.title\}, \$\{c\.when\}\$\{c\.mark \? `, \$\{c\.mark\}` : ""\}`/);
});

test("S-241: a write from a page, or the log sheet opened, keeps the current case current and never moves the target", () => {
  setClock(`${NIGHT}T23:30:00`);
  const cases = [mk("am", "TKA", DAY), mk("night", "Lap chole", NIGHT), mk("other", "Hernia", NIGHT)];
  assert.equal(current(cases), "night");
  const kept = markCurrent(cases, "night", new Date());
  assert.equal(markCurrent(cases, "other", new Date()), cases, "a page opened from another case marks nothing");
  assert.equal(at(cases, `${DAY}T00:30:00`), "am", "nothing done on it: the next day's case");
  assert.equal(at(kept, `${DAY}T00:30:00`), "night");
  // The evening before, tomorrow's case is current, and a dose put on it does not hold it over the next day's first case.
  setClock(`${NIGHT}T20:00:00`);
  const eve = [mk("am", "TKA", DAY)];
  assert.equal(markCurrent(eve, "am", new Date()), eve);
});

const read = (file: string) => readFileSync(file, "utf8").replace(/\s+/g, " ");

test("S-241: work in In room marks the case: an edit in its own write, and opening, typing, answers and results", async () => {
  // One write: the tick and the mark are one change to the list.
  const c = { ...mk("c", "TKA", localDate()), checklist: [{ text: "Suction", done: false, phase: "Before", from: "mine" as const }] };
  const [after] = markInRoom([toggleCaseItem(c, 0, new Date())], "c", new Date());
  assert.ok(after.checklist[0].done && after.roomAt);
  const save = read("features/case/saveCase.ts");
  assert.match(save, /const next = v\.map\(\(x\) => \(x\.id === id \? f\(x\) : x\)\); return inRoom \? markInRoom\(next, id, new Date\(\)\) : next;/);
  const page = read("features/case/CasePage.tsx");
  assert.match(page, /const inRoom = view\.stage === "room"; const save = \(f: \(x: GasCase\) => GasCase\) => saveCase\(c\.id, f, inRoom\);/);
  // The OR tab only being shown does not mark.
  assert.match(page, /useOpenedInRoom\(c\.id, place === "page" && initialStage === "room"\);/);
  assert.match(read("features/case/usePageState.ts"), /useEffect\(\(\) => \{ if \(opened\) void markRoom\(id\); \}, \[opened, id\]\);/);
  assert.match(page, /if \(v === "room"\) void markRoom\(c\.id\);/);
  assert.match(page, /<InRoom\.Provider value=\{inRoom\}>/);
  for (const part of ["AskChoice", "BoardAsks", "AddToCase", "DoseToNotes"]) {
    const src = read(`features/case/${part}.tsx`);
    assert.match(src, /const inRoom = (React\.)?useContext\(InRoom\);/, part);
    // The pages' own buttons also mark from outside In room, when the case is the current one (markCurrent).
    assert.match(src, /Ask/.test(part) ? /if \(inRoom\) void markRoom\(c\.id\);/ : /void markRoom\(c\.id, inRoom\);/, part);
  }
  assert.match(read("features/case/AddToCase.tsx"), /let added = 0; void markRoom\(c\.id, false\);/, "the ticked part of a setup");
  assert.match(save, /\(inRoom \? markInRoom : markCurrent\)\(v, id, new Date\(\)\)/);
  assert.match(page, /const log = \(\) => \{ void markRoom\(c\.id, inRoom\); return c\.loggedAt && /);
  // Notes mark when typing starts. A save on leaving runs after the next case opened, and would take the place back.
  const notes = read("features/case/CaseNotes.tsx");
  assert.match(notes, /if \(inRoom && !edited\.current\) void markRoom\(id\); edited\.current = true;/);
  assert.equal(notes.split("markRoom(").length, 2, "no save marks");
});

test("S-242: every title that names a case it writes to takes the name from caseName", () => {
  for (const [file, uses] of [["features/case/AddToCase.tsx", 2], ["features/case/DoseToNotes.tsx", 1], ["app/paste-plan.tsx", 1]] as const) {
    const src = read(file);
    assert.equal(src.match(/caseName\(\w+, \w+, today\)/g)?.length, uses, file);
    assert.doesNotMatch(src, /draft\.procedure \?\?/, file);
  }
  assert.match(read("app/case-plan.tsx"), /\$\{diff \? ` · \$\{diff\}` : ""\}/);
  assert.match(read("app/case/[id].tsx"), /\$\{place \? ` · \$\{place\}` : ""\}/);
  const bar = read("components/shell/NativeShellTabs.ios.tsx");
  assert.match(bar, /\[\.\.\.caseMarks\(current, cases, today\), current\.draft\.procedure \?\? "Your case"\]\.join\(" · "\)/);
});

test("S-241: every screen redraws each hour, so the limit ends on all of them together", () => {
  setClock(`${DAY}T10:20:00`);
  assert.equal(roomClock(), new Date(`${DAY}T11:00:00`).getTime());
  assert.match(read("services/useServiceDay.ts"), /const dayAndHour = \(\) => `\$\{localDate\(\)\} \$\{roomClock\(\)\}`;.*useSyncExternalStore\(subscribe, dayAndHour, dayAndHour\)\.slice\(0, 10\)/);
  assert.equal(addDays(NIGHT, 1), DAY);
});
