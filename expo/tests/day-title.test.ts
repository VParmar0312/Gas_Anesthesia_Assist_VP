import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { dayTitle } from "../utils/dayTitle";

// S-135: Today's title comes from utils/dayTitle.ts ("Sat 19 Dec"). Today used to keep its own copy of the weekday
// and month tables. Three files still build a date string of their own and are named below, each with its reason:
// the case page's friendlyDay, the schedule feeds' month label and short date, and the paused-suggestions note
// ("19 December"). These tests keep any further hand-built date string out of the app's source. The Confirm
// screen's Date row left the list in U3.3: it now reads "Sat 19 Dec" from dayTitle, the same words as the reopened
// Date question's current value and day chips (content/logQuestions.ts).
const root = path.join(__dirname, "..");

function sources(dir: string): string[] {
  return fs
    .readdirSync(path.join(root, dir), { withFileTypes: true })
    .flatMap((e) => {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) return sources(rel);
      return /\.tsx?$/.test(e.name) ? [rel] : [];
    });
}

// Every directory that holds app source. utils/dayTitle.ts is the one formatter and is skipped.
const WALKED = ["app", "features", "components", "content", "services", "utils"];
const THE_FORMATTER = "utils/dayTitle.ts";

// Files that still build a date string of their own, each with its reason. Nothing else may.
// C1.3 (T-C1.3, closes S-135), table procedure: this list held features/case/caseStatus.ts, content/scheduleFeeds.ts
// and content/ai/caseBuildCall.ts, each with its own month or weekday table. All three now call utils/dayTitle.ts
// (the test below), so no file may build its own.
const OWN_FORMATTER: string[] = [];

// A weekday table, a short or full month table, or a locale day with a weekday. A date-time stamp
// (toLocaleString()) is not a day title and is not caught.
const HAND_BUILT: [string, RegExp][] = [
  ["weekday table", /\[\s*"Sun",\s*"Mon"/],
  ["month table", /\[\s*"Jan",\s*"Feb"/],
  ["full month table", /\[\s*"January",\s*"February"/],
  ["locale weekday", /toLocaleDateString\([^)]*weekday/],
];

test("S-135: Today's title comes from utils/dayTitle.ts, not from a copy in the screen", () => {
  const today = fs.readFileSync(
    path.join(root, "app/(tabs)/today/index.tsx"),
    "utf8",
  );
  assert.match(
    today,
    /import \{ dayTitle \} from "\.\.\/\.\.\/\.\.\/utils\/dayTitle";/,
  );
  assert.match(today, /<Screen title=\{dayTitle\(today\)\}>/);
  assert.doesNotMatch(today, /function dayTitle/);
  assert.doesNotMatch(today, /\bWEEKDAYS\b/);
  assert.doesNotMatch(today, /\bMONTHS\b/);
  // What the title reads, unchanged: weekday, day of the month, month; the same on every phone language.
  assert.equal(dayTitle("2026-12-19"), "Sat 19 Dec");
  assert.equal(dayTitle("2027-01-01"), "Fri 1 Jan");
});

test("S-135: no source file outside the named ones builds its own day formatter", () => {
  const files = WALKED.flatMap(sources).filter((f) => f !== THE_FORMATTER);
  assert.ok(files.length > 300, `walked ${files.length} files`);
  for (const dir of WALKED)
    assert.ok(
      files.some((f) => f.startsWith(`${dir}/`)),
      `${dir}/ was walked`,
    );
  const hits: string[] = [];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(root, rel), "utf8");
    for (const [name, pattern] of HAND_BUILT)
      if (pattern.test(text)) hits.push(`${rel}: ${name}`);
  }
  const outside = hits.filter(
    (h) => !OWN_FORMATTER.some((f) => h.startsWith(`${f}:`)),
  );
  assert.deepEqual(outside, [], "use dayTitle from utils/dayTitle.ts");
  // Each allowlisted file still has its own formatter; when that goes, the entry goes too.
  for (const f of OWN_FORMATTER)
    assert.ok(
      hits.some((h) => h.startsWith(`${f}:`)),
      `${f} no longer needs the allowlist`,
    );
});

test("S-135 (C1.3): the three files that built their own dates call the one formatter, and read as before", async () => {
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
  assert.match(read("features/case/caseStatus.ts"), /import \{ dayTitle \} from "\.\.\/\.\.\/utils\/dayTitle";/);
  assert.match(read("content/scheduleFeeds.ts"), /import \{ dateTitleIn, dayTitleIn, monthTitle \} from "\.\.\/utils\/dayTitle";/);
  assert.match(read("content/ai/caseBuildCall.ts"), /import \{ dateTitleIn \} from "\.\.\/\.\.\/utils\/dayTitle";/);
  for (const f of ["features/case/caseStatus.ts", "content/scheduleFeeds.ts", "content/ai/caseBuildCall.ts"])
    assert.doesNotMatch(read(f), /\bMONTHS\b|\bDAYS\b|toLocaleDateString/, f);
  const { friendlyDay, friendlyTime } = await import("../features/case/caseStatus");
  const { feedStatus } = await import("../content/scheduleFeeds");
  // The case page's day: the one formatter's words, and its own calendar check kept (an impossible day as typed).
  assert.equal(friendlyDay("2026-12-19"), dayTitle("2026-12-19"));
  assert.equal(friendlyDay("2026-02-30"), "2026-02-30");
  assert.equal(dayTitle("2026-02-30"), "Mon 2 Mar", "why friendlyDay checks the calendar itself");
  const local = new Date(2026, 11, 19, 7, 5);
  assert.equal(friendlyTime(local.toISOString()), "Sat 19 Dec 07:05");
  // A feed read on an earlier day: "12 Dec", no weekday and no year, as it read.
  const earlier = new Date(2026, 11, 12, 9, 30).toISOString();
  assert.equal(feedStatus({ updatedAt: earlier } as Parameters<typeof feedStatus>[0], "2026-12-19"), "Updated 12 Dec");
  // The month label of a feed's summary is monthTitle's ("Jul 2026").
  assert.match(read("content/scheduleFeeds.ts"), /const month = \(date: string\) => monthTitle\(date\.slice\(0, 7\)\);/);
});
