/**
 * K-35, D-79 (synthetic names only): an attending named in a connected calendar is offered only when it matches an
 * attending the resident has already logged, as a tappable suggestion in the logged spelling, and never filled in. A
 * name that matches no logged attending is removed exactly as before (K-33, K-50) and is never stored or shown.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { matchAttending, parseFeed } from "../content/schedule";
import { calendarOffers, dayAttendings, isScheduleState, withFeedShifts } from "../content/scheduleFeeds";
import { readFeed, type FeedDeps } from "../services/scheduleFeedCore";
import { defaultsFrom, draftFromTemplate, } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import type { AcgmeCase } from "../content/acgme/caseModel";

const feed = (...events: string[][]) =>
  ["BEGIN:VCALENDAR", ...events.map((e) => ["BEGIN:VEVENT", ...e, "END:VEVENT"].join("\r\n")), "END:VCALENDAR"].join("\r\n");
const LOGGED = ["Test, Alpha", "Gamma Example MD"];
const FEED = feed(
  ["UID:a1", "DTSTART:20270111T070000Z", "DTEND:20270111T170000Z", "SUMMARY:OR 4 - DR. ALPHA TEST"],
  ["UID:a2", "DTSTART:20270112T070000Z", "DTEND:20270112T170000Z", "SUMMARY:OR 5 - Dr Beta Sample"],
  ["UID:a3", "DTSTART:20270113T070000Z", "DTEND:20270113T170000Z", "SUMMARY:Cardiac room", "LOCATION:Main / dr gamma-example"],
);
const parse = (attendings?: string[]) =>
  parseFeed(FEED, { source: "feed-1", today: "2027-01-10", tz: "UTC", attendings }).shifts;

test("K-35, D-79: a calendar name matching a logged attending is kept in the logged spelling, never the feed's", () => {
  const shifts = parse(LOGGED);
  const on = (d: string) => shifts.find((s) => s.date === d)!;
  assert.equal(on("2027-01-11").attending, "Test, Alpha");
  assert.equal(on("2027-01-13").attending, "Gamma Example MD");
  // the title is de-identified exactly as before: the feed's spelling of the name is not in it
  assert.doesNotMatch(on("2027-01-11").title, /alpha|test/i);
  assert.equal(dayAttendings(shifts, "2027-01-11", LOGGED)[0], "Test, Alpha");
  assert.deepEqual(dayAttendings(shifts, "2027-01-13", ["gamma example md"]), ["gamma example md"]);
});

test("K-35, D-79: a calendar name that matches no logged attending is dropped and never stored", () => {
  const shifts = parse(LOGGED);
  const beta = shifts.find((s) => s.date === "2027-01-12")!;
  assert.equal(beta.attending, undefined);
  assert.deepEqual(dayAttendings(shifts, "2027-01-12", LOGGED), []);
  // without a case log nothing is kept at all
  assert.ok(parse().every((s) => s.attending === undefined));
  assert.ok(parse([]).every((s) => s.attending === undefined));
  // an attending later removed from the log is no longer offered, even if a stored shift still names it
  assert.deepEqual(dayAttendings(shifts, "2027-01-11", ["Gamma Example MD"]), []);
  // no suggestion on an off or post-call day
  const off = { ...shifts[0], id: "feed-1|off", kind: "off" as const, title: "Off" };
  assert.deepEqual(dayAttendings([shifts[0], off], "2027-01-11", LOGGED), []);
});

test("K-35, D-79: matching ignores case, punctuation, a Dr prefix and degrees; a lone surname needs Dr", () => {
  assert.equal(matchAttending("OR 2 dr.alpha-test", ["Alpha Test"]), "Alpha Test");
  assert.equal(matchAttending("ALPHA TEST, M.D.", ["Dr Alpha Test"]), "Dr Alpha Test");
  assert.equal(matchAttending("Main OR Test lap", ["Test"]), undefined);
  assert.equal(matchAttending("Main OR Dr Test", ["Test"]), "Test");
  assert.equal(matchAttending("OR Alpha", ["Alpha Test"]), undefined);
  // the longest logged name wins
  assert.equal(matchAttending("Dr Alpha Test", ["Dr Test", "Alpha Test"]), "Alpha Test");
  assert.equal(matchAttending("Dr Beta Sample", LOGGED), undefined);
});

test("K-35, D-79: no name from the feed is persisted; only the logged spelling of a matched attending", async () => {
  const fake = (body: string) => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    text: async () => body,
  });
  const deps = {
    links: null,
    state: null as never,
    fetch: async () => fake(FEED),
    now: () => new Date("2027-01-10T12:00:00Z"),
    today: () => "2027-01-10",
    tz: "UTC",
    attendings: async () => LOGGED,
  } as unknown as FeedDeps;
  const r = await readFeed("https://cal.example.org/synthetic.ics", "feed-1", deps);
  assert.ok(r.ok);
  const state = { feeds: [{ id: "feed-1", label: "x", host: "cal.example.org", connectedAt: "2027-01-10T00:00:00.000Z", updatedAt: "2027-01-10T00:00:00.000Z" }], shifts: [] };
  const saved = { ...state, shifts: withFeedShifts(state, "feed-1", r.result.shifts) };
  assert.equal(isScheduleState(saved), true);
  const json = JSON.stringify(saved);
  assert.doesNotMatch(json, /beta|sample/i, "an unmatched name");
  assert.doesNotMatch(json, /ALPHA TEST|Alpha Test|dr gamma|gamma-example/, "the feed's spelling of a matched name");
  assert.match(json, /"attending":"Test, Alpha"/);
  // the store refuses an empty attending
  assert.equal(isScheduleState({ ...saved, shifts: [{ ...saved.shifts[0], attending: " " }] }), false);
});

test("K-35, D-79: nothing is filled in automatically; the calendar's attending is only a tap", () => {
  const last = { site: "Synthetic Site", attending: "Gamma Example MD", date: "2027-01-08", yearInProgram: 2 } as unknown as AcgmeCase;
  const ctx = defaultsFrom([last], "2027-01-11", "", "");
  assert.equal(ctx.attending, "Gamma Example MD");
  assert.equal(draftFromTemplate(starterTemplates[0], ctx).attending, "Gamma Example MD");
  assert.equal(defaultsFrom([], "2027-01-11").attending, "");
  // K-35a: calendarAttendings is used only in the shared CalendarAttending component, to label a Button whose onPress
  // passes the offer's value to the picker; QuickLog sets the attending from that tap alone.
  const users = sourceFiles().filter((f) => readFileSync(f, "utf8").includes("calendarAttendings("));
  assert.deepEqual(users.map((f) => f.slice(ROOT.length + 1)), [join("features", "CalendarAttending.tsx")]);
  const comp = flat(join("features", "CalendarAttending.tsx"));
  assert.equal((comp.match(/calendarAttendings\([^)]*\)/g) ?? []).length, 1);
  assert.match(comp, /calendarOffers\(calendarAttendings\(cases, date\), current, keepChosen\)\.map\(\(o\) => \( <Button key=\{o\.name\} subtle [^>]*title=\{`From your calendar: \$\{o\.name\}`\} label=\{[^}]*\}[^>]*onPress=\{\(\) => choose\(o\.next\)\} \/>/);
  const quick = flat("quicklog");
  assert.match(quick, /<CalendarAttending cases=\{cases\} date=\{draft\.date\} current=\{draft\.attending\} choose=\{\(a\) => set\(\{ attending: a \}\)\} \/>/);
  for (const f of sourceFiles()) assert.doesNotMatch(readFileSync(f, "utf8").replace(/\s+/g, " "), /defaultsFrom\([^;]*calendar(Attendings|Offers)/);
});

const ROOT = join(__dirname, "..");
const flat = (rel: string) => textOf(rel).replace(/\s+/g, " ");
function sourceFiles(): string[] {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f)) files.push(p);
    }
  };
  for (const d of ["app", "features", "components", "content"]) walk(join(ROOT, d));
  return files;
}

test("K-35a: calendarOffers offers only the day's names, never fills, and a second tap clears a kept choice", () => {
  // No calendar connected (no shifts) or nothing matched: no offer at all.
  assert.deepEqual(calendarOffers(dayAttendings([], "2027-01-11", LOGGED), ""), []);
  assert.deepEqual(calendarOffers([], "Test, Alpha", true), []);
  // QuickLog and the board: the chosen name is shown elsewhere, so it is not offered again.
  assert.deepEqual(calendarOffers(["Test, Alpha", "Gamma Example MD"], " Test, Alpha "), [
    { name: "Gamma Example MD", selected: false, next: "Gamma Example MD" },
  ]);
  assert.deepEqual(calendarOffers(["Test, Alpha"], ""), [{ name: "Test, Alpha", selected: false, next: "Test, Alpha" }]);
  // Capture and paste-plan: the chosen name stays as a selected tap; tapping it again clears the choice.
  assert.deepEqual(calendarOffers(["Test, Alpha", "Gamma Example MD"], "Test, Alpha", true), [
    { name: "Test, Alpha", selected: true, next: "" },
    { name: "Gamma Example MD", selected: false, next: "Gamma Example MD" },
  ]);
  // Only names passed in (dayAttendings output: logged attendings) are ever offered.
  const shifts = parse(LOGGED);
  assert.deepEqual(calendarOffers(dayAttendings(shifts, "2027-01-11", LOGGED), "", true).map((o) => o.name), ["Test, Alpha"]);
  assert.deepEqual(calendarOffers(dayAttendings(shifts, "2027-01-12", LOGGED), "", true), []);
});

test("K-35a: Capture, paste-plan and the board picker show the shared calendar suggestion, set only by its tap", () => {
  const capture = flat("capture");
  assert.match(capture, /\{!isBoard && text\.trim\(\) && shown && !shown\.parsed\.plan\.attending \? \( <CalendarAttending cases=\{cases\} date=\{[^}]*\} current=\{attending\} choose=\{setAttending\} keepChosen \/>/);
  const paste = flat(join("app", "paste-plan.tsx"));
  assert.match(paste, /\{!out\.acgme\.attending && \( <CalendarAttending cases=\{cases\} date=\{date\} current=\{answers\.attending \?\? ""\} choose=\{\(v\) => setAnswers\(\(x\) => \(\{ \.\.\.x, attending: v \}\)\)\} \/\/ [^}]*keepChosen=\{!!defaultsFrom\(cases, today, homeSite\(\), calendarSite\(cases, today\), homeAttending\(\), homeResidency\(\)\)\.attending\} \/>/);
  const board = flat(join("app", "board.tsx"));
  assert.match(board, /<CalendarAttending cases=\{cases\} date=\{c\.date\} current=\{c\.attending\} choose=\{\(a\) => void update\(c\.caseId, \{ attending: a \}\)\} \/>/);
  // Each screen renders it once and never reads the calendar's names itself.
  for (const src of [capture, paste, board]) {
    assert.equal((src.match(/<CalendarAttending /g) ?? []).length, 1);
    assert.doesNotMatch(src, /calendarAttendings|dayAttendings|calendarOffers/);
  }
});

test("K-35 review: a different person who shares a first name or a name part is never suggested", () => {
  // A bare trailing "Do" of a logged name is a surname, not a degree: the name is not cut to "Linh" or "Alpha".
  assert.equal(matchAttending("OR 4 Dr Linh Nguyen", ["Linh Do"]), undefined);
  assert.equal(matchAttending("Dr. Alpha Smith cardiac", ["Alpha Do"]), undefined);
  // "Do, Park" is surname Do, first name Park: never reduced to "Park".
  assert.equal(matchAttending("Dr Park", ["Do, Park"]), undefined);
  // A hyphenated name is one name: "Ann Lee" is not "Ann Lee-Smith".
  assert.equal(matchAttending("OR 2 Ann Lee-Smith", ["Ann Lee"]), undefined);
  assert.equal(matchAttending("Main OR Dr Lee-Smith", ["Lee"]), undefined);
});

test("K-35 review: the same person still matches with degrees, commas, Dr and hyphens", () => {
  assert.equal(matchAttending("Dr Alpha Test, MD", ["Test, Alpha"]), "Test, Alpha");
  assert.equal(matchAttending("OR 3 Linh Do, M.D.", ["Linh Do"]), "Linh Do");
  assert.equal(matchAttending("OR 3 Dr Linh Do", ["Linh Do"]), "Linh Do");
  assert.equal(matchAttending("Dr Park Do, DO", ["Do, Park"]), "Do, Park");
  assert.equal(matchAttending("OR 2 Ann Lee-Smith", ["Ann Lee-Smith"]), "Ann Lee-Smith");
  assert.equal(matchAttending("Ann Lee Smith", ["Ann Lee-Smith"]), "Ann Lee-Smith");
  assert.equal(matchAttending("OR 2 dr.alpha-test", ["Alpha Test, MD"]), "Alpha Test, MD");
});

test("K-35b: a logged \"Lee, Do\" is a name, not a degree; \"Lee, DO\" and \"Lee, D.O.\" still drop the degree", () => {
  assert.equal(matchAttending("OR 2 Dr Do Lee", ["Lee, Do"]), "Lee, Do");
  assert.equal(matchAttending("OR 2 Do Lee", ["Lee, Do"]), "Lee, Do");
  // The degree forms keep matching the plain surname and given name.
  assert.equal(matchAttending("OR 5 Alpha Lee", ["Lee, Alpha, DO"]), "Lee, Alpha, DO");
  assert.equal(matchAttending("OR 5 Alpha Lee, D.O.", ["Alpha Lee"]), "Alpha Lee");
  assert.equal(matchAttending("OR 5 Alpha Lee, DO", ["Alpha Lee"]), "Alpha Lee");
  // Never a different person: "Lee, Do" is not "Ann Lee".
  assert.equal(matchAttending("OR 2 Ann Lee", ["Lee, Do"]), undefined);
});
