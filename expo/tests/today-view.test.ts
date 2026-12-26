/** S-006: Today's view model (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { source } from "./helpers/source";
import {
  caseFacts,
  mondayOf,
  moreLabel,
  paceSummary,
  plainLine,
  todayView,
} from "../features/today/todayView";
import { startFromText, toggleCaseItem } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const now = new Date("2026-12-07T18:00:00Z");
const mk = (text: string, date: string, id: string) =>
  startFromText(
    text,
    date,
    { yearInProgram: 1, site: "Main OR" },
    [],
    id,
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const ctx = {
  yearInProgram: 2 as const,
  site: "Main OR",
  attending: "Attending A",
};
const logged = (date: string, r: number) =>
  draftFromTemplate(starterTemplates[1], { ...ctx, today: date }, () => r);
// 2026-12-07 is a Monday.
const TODAY = "2026-12-07";

test("S-006: the hero is the next case, today before tomorrow; the rest fold behind one row", () => {
  const tomorrow = toggleCaseItem(mk("lap chole", "2026-12-08", "a"), 0, now);
  const today = mk("repeat C-section", TODAY, "b");
  const v = todayView({
    work: [tomorrow, today],
    log: [],
    today: TODAY,
    acgme: true,
  });
  assert.equal(v.hero?.href, "/case/b");
  assert.equal(v.hero?.when, "Today");
  assert.equal(v.hero?.stage, "room");
  assert.deepEqual(
    v.more.map((m) => [m.href, m.when, m.stage, m.done]),
    [["/case/a", "Tomorrow", "preparing", 1]],
  );
  assert.equal(moreLabel(v.more), "1 more case");
  // The hero's next line is the first unticked line of the case's own checklist, without bold markers.
  const first = tomorrow.checklist.find((i) => i.text.includes("**"));
  if (first) assert.doesNotMatch(plainLine(first.text), /\*\*/);
  assert.ok(v.more[0].next && !v.more[0].next.includes("**"));
});

test("S-006: with no case planned, a case still owing fields becomes the hero; a student is never shown one", () => {
  const owing = { ...mk("lap chole", TODAY, "c"), loggedAt: now.toISOString() };
  const v = todayView({ work: [owing], log: [], today: TODAY, acgme: true });
  assert.equal(v.hero?.stage, "toFinish");
  assert.equal(v.hero?.href, "/case/c");
  assert.equal(v.hero?.when, "Today");
  assert.ok(v.hero?.owed.includes("Attending"), v.hero?.owed.join(", "));
  assert.equal(
    todayView({ work: [owing], log: [], today: TODAY, acgme: false }).hero,
    undefined,
  );
  // A log draft to finish opens the Log tab, where drafts wait.
  const draft = { ...logged("2026-12-06", 0.1), attending: "" };
  const w = todayView({ work: [], log: [draft], today: TODAY, acgme: true });
  assert.equal(w.hero?.href, "/(tabs)/log");
  // U3.8 (S-084): the day reads as Today's title writes it, never the raw YYYY-MM-DD.
  assert.equal(w.hero?.when, "Sun 6 Dec");
  assert.equal(moreLabel([w.hero!, w.hero!]), "2 to finish");
});

test("S-006: no case at all gives no hero and nothing folded", () => {
  const v = todayView({ work: [], log: [], today: TODAY, acgme: true });
  assert.equal(v.hero, undefined);
  assert.deepEqual(v.more, []);
  assert.equal(moreLabel([]), "");
});

test("S-006: week bars run Monday to Sunday; logged and filed count the whole week", () => {
  const a = logged("2026-12-06", 0.1); // Sunday before: not this week
  const b = logged("2026-12-08", 0.2);
  const c = logged("2026-12-09", 0.3);
  const d = logged("2026-12-12", 0.4); // after "today" below: drawn and counted (S-268)
  const v = todayView({
    work: [],
    log: [a, b, c, d],
    filing: {
      [b.caseId]: {
        status: "filed",
        acgmeCaseNumber: "1",
        filedAt: "2026-12-08T20:00:00Z",
        mapVersion: 1,
        fingerprint: "x",
      },
      [c.caseId]: { status: "ready" },
    },
    today: "2026-12-10",
    acgme: true,
  });
  assert.deepEqual(
    v.week.days.map((x) => `${x.letter}${x.logged}`),
    ["M0", "T1", "W1", "T0", "F0", "S1", "S0"],
  );
  assert.equal(v.week.days[0].date, "2026-12-07");
  assert.equal(v.week.logged, 3);
  assert.equal(v.week.filed, 1);
  assert.equal(mondayOf("2026-12-13"), "2026-12-07");
  assert.equal(mondayOf("2026-12-07"), "2026-12-07");
});

test("S-006: the pace ring counts minimums met or on pace; none known reads 0 of 0", () => {
  assert.deepEqual(
    paceSummary([
      { status: "met" },
      { status: "on pace" },
      { status: "behind" },
    ]),
    {
      onPace: 2,
      total: 3,
      percent: 67,
    },
  );
  assert.deepEqual(paceSummary([]), { onPace: 0, total: 0, percent: 0 });
});

test("S-006: a card shows at most four facts from the draft and never an empty one", () => {
  const d = logged(TODAY, 0.5);
  assert.equal(d.kind, "procedure");
  if (d.kind !== "procedure") return;
  const facts = caseFacts(d);
  assert.ok(facts.length <= 4 && facts.every((f) => f.trim()));
  assert.ok(facts.includes("Attending A"));
  assert.deepEqual(
    caseFacts({ ...d, anesthesia: [], asa: 0 as never, attending: " " }),
    [d.ageBand],
  );
});

test("S-044: both Today stat cards open with a title in the same 13-pt bold style", () => {
  const src = source("today");
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(src, /<Txt bold role="secondary">\s*Pace\s*<\/Txt>/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(src, /<Txt bold role="secondary">\s*This week\s*<\/Txt>/);
  assert.doesNotMatch(
    src,
    /: "Pace"\}/,
    "the label is never shown in the value style",
  );
});

test("S-045: the hero's Next line is the first thing to do, not a profile of the patient, and has three lines", async () => {
  const { kindFor } = await import("../content/caseSections");
  // Cataract surgery's first line describes the usual patient (know); the hero skips to the first item to do.
  const c = mk("cataract extraction with lens implant", "2026-12-08", "k");
  const first = c.checklist.find((i) => i.from === "setup")!;
  assert.equal(kindFor(first), "know");
  const v = todayView({ work: [c], log: [], today: TODAY, acgme: true });
  assert.ok(v.hero?.next);
  const shown = c.checklist.find((i) => plainLine(i.text) === v.hero!.next)!;
  assert.equal(kindFor(shown), "do");
  assert.notEqual(v.hero!.next, plainLine(first.text));
  // review of 684f1df: the case page's section line makes the same choice
  const { groupBySection } = await import("../content/caseSections");
  const group = groupBySection(c.checklist).find((g) => g.items.includes(first))!;
  const shownInSection = group.items.find((i) => i.text === group.next);
  assert.ok(shownInSection);
  assert.equal(kindFor(shownInSection), "do");
  // Lap chole's first line is an action after its condition; the card gives it two lines so the action shows.
  const card = readFileSync(join(__dirname, "../components/flow/CaseCard.tsx"), "utf8").replace(/\s+/g, " ");
  // U1.6 (S-013): the line takes the secondary role (13/19) instead of a raw size; still two lines for Next.
  // C2.P (papercuts-c2r 3), table procedure: was two on every card; three on the hero, two in the list.
  // Round 3 of C2, table procedure: three on the hero only where Crisis stays whole (papercuts-c2p.test.ts, papercut 3).
  assert.match(card, /const nextLines = hero && \(height >= TALL_WINDOW \|\| \(fontScale <= 1 && !glove\)\) \? 3 : 2;/);
  assert.match(card, /numberOfLines=\{nextLines\} style=\{\{ \.\.\.textRoles\.secondary, color: t\.muted \}\}> Next: \{next\}/);
});

test("S-120 (U1.6c): at large text the case card's done/total count sits under the title, never squeezing it", () => {
  const card = readFileSync(join(__dirname, "../components/flow/CaseCard.tsx"), "utf8").replace(/\s+/g, " ");
  // iPhone: from font scale 1.6 (below AX1 1.786) the header is a column, the count under the title.
  assert.match(card, /const COUNT_UNDER_SCALE = 1\.6;/);
  assert.match(card, /const countUnder = fontScale >= COUNT_UNDER_SCALE;/);
  assert.match(card, /countUnder \? \{ flexDirection: "column", alignItems: "flex-start", gap: 4 \}/);
  // The web reports font scale 1: the row wraps, and the title column keeps two thirds of it, so a count too wide
  // for the rest drops under the title instead of narrowing the title.
  assert.match(card, /: \{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4 \}/);
  assert.match(card, /\{ \.\.\.rowFill, minWidth: "66%" \}/);
  assert.doesNotMatch(card, /<View style=\{\{ flex: 1 \}\}> \{when/);
});
