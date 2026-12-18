// S-010 (J-FEEDBACK, D-46): the feedback note and form carry the build and the screen, never case data (D-07).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { feedbackCommit, feedbackInHeader, feedbackNote, feedbackScreen, feedbackUrl, SEEN_ON, seenOn } from "../content/feedback";

const root = join(__dirname, "..");
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");
const form = readFileSync(join(root, "..", ".github", "ISSUE_TEMPLATE", "feedback.yml"), "utf8");
const ios = { version: "1.0.0", commit: "abc1234def", profile: "production", platform: "ios", from: "/log" };

test("S-010: the note has the build, where it runs and the screen, and nothing else", () => {
  assert.equal(
    feedbackNote(ios),
    [
      "Gas feedback",
      "Version 1.0.0 · commit abc1234 · production build",
      "Seen on: TestFlight (iPhone)",
      "Screen: Log",
      "What happened (synthetic details only, no patient information):",
      "",
    ].join("\n"),
  );
});

test("S-010: no case data can reach it: neither file reads a store, a case or the log", () => {
  for (const f of [["content", "feedback.ts"], ["features", "Feedback.tsx"]]) {
    const src = read(...f);
    assert.doesNotMatch(src, /services\/data|Store\b|useStore|caseNow|caseWorkspace|acgme|AsyncStorage|notes?\b.*=/, f.join("/"));
  }
});

test("S-010: the form link prefills the issue form's own fields and options", () => {
  const url = new URL(feedbackUrl(ios));
  assert.equal(url.origin + url.pathname, "https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/issues/new");
  assert.equal(url.searchParams.get("template"), "feedback.yml");
  assert.equal(url.searchParams.get("build"), "abc1234");
  assert.equal(url.searchParams.get("where_seen"), "TestFlight (iPhone)");
  assert.equal(url.searchParams.get("screen"), "Log");
  for (const id of ["build", "where_seen", "screen"]) assert.match(form, new RegExp(`id: ${id}\\n`), id);
  for (const o of SEEN_ON) assert.ok(form.includes(`- ${o}`), o);
  assert.deepEqual([...url.searchParams.keys()].sort(), ["build", "screen", "template", "where_seen"]);
});

test("S-010: where it runs, the screen name and an unknown commit", () => {
  assert.equal(seenOn({ platform: "web", profile: "" }), "Web preview (browser)");
  assert.equal(seenOn({ platform: "ios", profile: "development" }), "Development build (iPhone)");
  assert.equal(feedbackScreen("/(tabs)/library"), "Library");
  assert.equal(feedbackScreen("/or/tools"), "OR → All tools");
  assert.equal(feedbackScreen(undefined), "Preferences");
  assert.equal(feedbackScreen("/case/case-1"), "/case/case-1");
  assert.equal(feedbackCommit("not-a-sha"), "not recorded");
  assert.equal(feedbackCommit(undefined), "not recorded");
});

test("S-010: Preferences has the feedback row", () => {
  assert.match(read("app", "(tabs)", "today", "about.tsx"), /<Feedback from=\{from\} \/>/);
});

test("S-010: the header Feedback item shows on development, preview and testflight builds only, never on web or production", () => {
  assert.equal(feedbackInHeader({ platform: "ios", profile: "development" }), true);
  assert.equal(feedbackInHeader({ platform: "ios", profile: "preview" }), true);
  // D-80: testers install the testflight profile's store build; the App Store build stays production.
  assert.equal(feedbackInHeader({ platform: "ios", profile: "testflight" }), true);
  assert.equal(feedbackInHeader({ platform: "ios", profile: "production" }), false);
  assert.equal(feedbackInHeader({ platform: "ios", profile: "" }), false);
  assert.equal(feedbackInHeader({ platform: "web", profile: "preview" }), false);
});

test("S-010: the header item opens Preferences with the feedback row unfolded and this tab as the screen", () => {
  const flat = (...p: string[]) => textOf(join(...p)).replace(/\s+/g, " ");
  const screen = flat("kit");
  assert.match(screen, /accessibilityLabel="Feedback"[^]*?params: \{ from: pathname, feedback: "1" \}/);
  assert.match(flat("app", "(tabs)", "today", "about.tsx"), /defaultOpen=\{feedback === "1"\}/);
});

test("S-010: Preferences offers Account only on a build that can sign in (packet 010: hide /account while sign-in is unavailable)", () => {
  const src = readFileSync(join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(src, /const account = useAccount\(\);/);
  assert.match(src, /\{account\.available \? \( <> <Heading>Account<\/Heading> <Button subtle title="Account \(optional\): sign in with an email code" onPress=\{\(\) => router\.push\("\/account"\)\} \/> <\/> \) : null\}/);
  // The only other way in (AiAsk) already says sign-in is unavailable instead of linking.
  const ask = readFileSync(join(__dirname, "..", "features", "AiAsk.tsx"), "utf8");
  // U2.2 fix, table procedure (program §4.4): was `router.push("/account")`; the link now opens through useSheetExit
  // (on the native Start a case sheet, on the way out of it). Still guarded: the link comes after the unavailable check.
  const link = ask.indexOf('exit("/account")');
  assert.ok(link > 0 && ask.indexOf("if (!account.available)") < link);
});
