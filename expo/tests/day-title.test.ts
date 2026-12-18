import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { dayTitle } from "../utils/dayTitle";

// S-135: Today's title comes from utils/dayTitle.ts ("Sat 19 Dec"). Today used to keep its own copy of the weekday
// and month tables. Four files still build a date string of their own and are named below, each with its reason:
// the case page's friendlyDay, the Confirm screen's Date row (which reads "Sat, Dec 19"), the schedule feeds' month
// label and short date, and the paused-suggestions note ("19 December"). These tests keep any further hand-built
// date string out of the app's source.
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
const OWN_FORMATTER = [
  // The case page's friendlyDay checks the calendar itself and gives back an impossible day such as "2026-02-30" as
  // typed (tests/case-view.test.ts), where dayTitle's Date parse rolls it into March.
  "features/case/caseStatus.ts",
  // The Confirm screen's Date row writes "Sat, Dec 19"; moving it to dayTitle changes text on screen (its own row).
  "content/logFlow.ts",
  // A month label ("Dec 2026") and a short "19 Dec" for a failed feed: no weekday, not a day title.
  "content/scheduleFeeds.ts",
  // The paused-suggestions note writes "19 December" inside a sentence: no weekday, not a day title; moving it
  // changes text on screen (its own row).
  "content/ai/caseBuildCall.ts",
];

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
