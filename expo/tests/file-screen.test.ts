/**
 * U3.4 (S-058, S-081, S-164): the filing screen's words and controls. The title names the procedure and no line of
 * the title or subtitle is a numeric date (rule 8); Forget the ACGME pages asks first; Submit sits in the pinned footer
 * while the match card is ready; the copy list is rows with a Copy button; and every demo-scene case names a site and
 * an attending that the mock ACGME form lists, so a demo case fills on the mock. Synthetic data only.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileDay, fileFromLine, fileSubtitle, fileTitle } from "../content/acgme/filingScreen";
import {
  browserConfirm,
  confirmForget,
  FORGET_BUTTON,
  FORGET_MESSAGE,
  FORGET_TITLE,
  NOT_ON_LIST,
} from "../features/filing/confirmForget";
import type { ConfirmButton } from "../features/case/confirmDelete";
import { DEMO_ATTENDINGS, scene, SCENE_KEYS } from "../content/devScenes";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { GasCase } from "../content/caseWorkspace";
import { fieldMap } from "../content/acgme/fieldmap";
import { defaultLists } from "./mock-acgme/server";
import { entryPage } from "./mock-acgme/pages";
import { fileText } from "./helpers/source";

const ISO = /\d{4}-\d{2}-\d{2}/;
const flat = (rel: string) => fileText(rel).replace(/\s+/g, " ");

test("the filing screen's title names the procedure; the subtitle has the label, the day in words and the status", () => {
  const c = { caseId: "G-ARAK5", date: "2026-12-20", procedure: "Tonsillectomy" };
  assert.equal(fileTitle(c), "File: Tonsillectomy");
  assert.equal(fileTitle({ procedure: "  " }), "File to ACGME", "no procedure keeps the general title");
  assert.equal(fileTitle({}), "File to ACGME");
  assert.equal(fileSubtitle(c, "Ready to file", "2026-12-20"), "G-ARAK5 · Sun 20 Dec · Ready to file");
  assert.equal(
    fileSubtitle({ ...c, date: "2027-03-04" }, "Check case list", "2026-12-20"),
    "G-ARAK5 · Thu 4 Mar 2027 · Check case list",
    "another year's day carries its year",
  );
  assert.equal(fileDay("2027-01-02", "2027-06-30"), "Sat 2 Jan");
  for (const [date, today] of [
    ["2026-12-20", "2026-12-20"],
    ["2025-07-01", "2026-12-20"],
    ["2027-06-30", "2026-12-20"],
  ])
    for (const status of ["Ready to file", "Check case list", "Filed", "Changed in Gas since filing"]) {
      const line = fileSubtitle({ ...c, date }, status, today);
      assert.doesNotMatch(line, ISO, line);
      assert.doesNotMatch(fileTitle(c), ISO);
    }
});

test("the filing screen uses the helpers for its title, subtitle and the dates in its body", () => {
  const src = flat("app/file/[id].tsx");
  assert.ok(src.includes("title={fileTitle(c)}"));
  assert.ok(
    src.includes(
      'subtitle={fileSubtitle(c, uncertain ? "Check case list" : (STATUS[state.status] ?? state.status), today)}',
    ),
  );
  // No raw case day is printed: every {flow.caseDate} and {c.date} in the body goes through fileDay.
  assert.doesNotMatch(src, /\{flow\.caseDate\}|\{c\.date\}|\$\{c\.date\}/);
  assert.match(src, /fileDay\(flow\.caseDate, today\)/);
  assert.match(src, /fileDay\(c\.date, today\)/);
  // "Filing inside Gas needs the iPhone app" is said once, as the copy list's intro.
  assert.equal(src.match(/Filing inside Gas needs the iPhone app/g)?.length, 1);
  assert.match(src, /copyList\(\s*`Filing inside Gas needs the iPhone app\. Here, copy each value/);
});

const alertFake = () => {
  const calls: { title: string; message: string; buttons: ConfirmButton[] }[] = [];
  return {
    calls,
    alert: (title: string, message: string, buttons: ConfirmButton[]) => void calls.push({ title, message, buttons }),
    press: (text: string) => calls[0].buttons.find((b) => b.text === text)!.onPress!(),
  };
};

test("Forget the ACGME pages asks first on iOS: Cancel forgets nothing, Forget forgets", async () => {
  const a = alertFake();
  const no = confirmForget({ os: "ios", alert: a.alert });
  assert.equal(a.calls.length, 1);
  assert.equal(a.calls[0].title, FORGET_TITLE);
  assert.deepEqual(
    a.calls[0].buttons.map((b) => [b.text, b.style]),
    [
      ["Cancel", "cancel"],
      [FORGET_BUTTON, "destructive"],
    ],
  );
  a.press("Cancel");
  a.press(FORGET_BUTTON); // a later press changes nothing
  assert.equal(await no, false);

  const b = alertFake();
  const yes = confirmForget({ os: "ios", alert: b.alert });
  b.press(FORGET_BUTTON);
  assert.equal(await yes, true);
});

test("Forget pressed while Gas is locked, or after Gas went to the background, forgets nothing", async () => {
  const a = alertFake();
  const locked = confirmForget({ os: "ios", alert: a.alert, locked: () => true });
  a.press(FORGET_BUTTON);
  assert.equal(await locked, false);

  const b = alertFake();
  let leave: () => void = () => {};
  let unsubscribed = 0;
  const away = confirmForget({
    os: "ios",
    alert: b.alert,
    onBackground: (cb) => {
      leave = cb;
      return () => void unsubscribed++;
    },
  });
  leave();
  b.press(FORGET_BUTTON);
  assert.equal(await away, false);
  assert.equal(unsubscribed, 1, "the background listener is removed once settled");
});

test("Forget on the web uses the browser's confirm; no confirm() on a native platform still gets the alert", async () => {
  const asked: string[] = [];
  assert.equal(
    await confirmForget({ os: "web", alert: () => assert.fail("no alert on the web"), confirm: (m) => (asked.push(m), false) }),
    false,
  );
  assert.equal(await confirmForget({ os: "web", alert: () => assert.fail(), confirm: () => true }), true);
  assert.equal(await confirmForget({ os: "web", alert: () => assert.fail(), confirm: () => true, locked: () => true }), false);
  assert.deepEqual(asked, [`${FORGET_TITLE} ${FORGET_MESSAGE}`]);
  const a = alertFake();
  const android = confirmForget({ os: "android", alert: a.alert });
  assert.equal(a.calls.length, 1);
  a.press("Cancel");
  assert.equal(await android, false);
  // browserConfirm binds the window's confirm, or gives nothing where there is none.
  assert.equal(browserConfirm({}), undefined);
  const scope = { confirm(this: unknown, m: string) { return this === scope && m === "x"; } };
  assert.equal(browserConfirm(scope)!("x"), true);
});

test("S-238: Not on ACGME asks in the same way, in its own generic words", async () => {
  const a = alertFake();
  const no = confirmForget({ os: "ios", alert: a.alert, words: NOT_ON_LIST });
  assert.equal(a.calls[0].title, "Did you check your ACGME list?");
  assert.deepEqual(a.calls[0].buttons.map((b) => [b.text, b.style]), [["Cancel", "cancel"], ["Not on ACGME", undefined]]);
  a.press("Cancel");
  assert.equal(await no, false);
  const locked = confirmForget({ os: "web", alert: () => assert.fail(), confirm: () => true, locked: () => true, words: NOT_ON_LIST });
  assert.equal(await locked, false);
  assert.doesNotMatch(Object.values(NOT_ON_LIST).join(" "), /G-[A-Z0-9]{5}|Attending|Main OR/);
});

test("the alert's words are generic (B-14b): no case label, procedure, site or attending", () => {
  const words = `${FORGET_TITLE} ${FORGET_MESSAGE} ${FORGET_BUTTON}`;
  assert.doesNotMatch(words, /G-[A-Z0-9]{5}|Attending|Main OR|\$\{/);
  // The module takes nothing about the case: only the platform, the alert, confirm, the lock and the background.
  const code = fileText("features/filing/confirmForget.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /caseId|procedure|attending|site/);
});

test("the filing screen's Forget button awaits the confirm before it forgets the learned pages", () => {
  const src = flat("app/file/[id].tsx");
  assert.match(
    src,
    /const ask = \(words\?: [^=]*?\) => confirmForget\(\{ os: Platform\.OS, alert: [^;]*?confirm: browserConfirm\(\), locked: lockedNow, onBackground: [\s\S]*?words, \}\);/,
  );
  assert.match(src, /const forgetPages = async \(\) => \{ if \(await ask\(\)\) saveSite\(\{\}\); \};/);
  assert.ok(src.includes('title="Forget the ACGME pages Gas learned" onPress={() => void forgetPages()}'));
  assert.doesNotMatch(src, /onPress=\{\(\) => saveSite\(\{\}\)\}/, "no tap forgets the pages unasked");
  assert.equal(src.match(/saveSite\(\{\}\)/g)?.length, 1, "the one place that forgets is after the yes");
});

test("Submit in Gas and Submit all (n) are in the pinned footer, only while the match card is ready", () => {
  const src = flat("features/filing/MatchCardView.tsx");
  const footer = src.match(/\{card\.ready \? \([^<]*<ScreenFooter>([\s\S]*?)<\/ScreenFooter> \) : null\}/);
  assert.ok(footer, "a ScreenFooter rendered only while card.ready");
  assert.match(footer[1], /title=\{submitting \? "Submitting…" : "Submit in Gas"\}/);
  assert.match(footer[1], /title=\{`Submit all \(\$\{allCount\}\)`\}/);
  assert.equal(src.match(/Submit in Gas"/g)?.length, 1, "Submit is drawn once");
  // Read the page again and the independence line stay in the body, outside the footer.
  assert.doesNotMatch(footer[1], /Read the page again|independence/);
  assert.match(src, /title="Read the page again"/);
  assert.match(src, /\{independence\}/);
});

test("the copy list is rows with a borderless accent Copy button named for its value", () => {
  const src = flat("features/filing/CopyFields.tsx");
  assert.match(src, /<RowGroup>/);
  // The name follows the visible word: "Copied <label>" after a copy, so VoiceOver and a web screen reader hear the
  // confirmation the eye sees, and "Copy <label>" before it.
  assert.match(
    src,
    /accessibilityRole="button" accessibilityLabel=\{copied \? `Copied \$\{label\}` : `Copy \$\{label\}`\}/,
  );
  assert.doesNotMatch(src, /accessibilityLabel=\{`Copy \$\{label\}`\}/, "a fixed name hides the Copied state");
  assert.match(src, /minHeight: glove \? metrics\.gloveTarget : 44, minWidth: 44/);
  assert.match(src, /color: t\.accent/);
  assert.match(src, /\{copied \? "Copied" : "Copy"\}/);
  assert.doesNotMatch(src, /<Card\b|subtle/, "no card per value, no outlined button");
});

test("every demo-scene case has a site and an attending the mock ACGME form lists, and the form shows both", () => {
  const { html } = entryPage(fieldMap, defaultLists);
  for (const today of ["2026-12-20", "2026-12-17", "2026-07-01", "2027-06-30"]) {
    const s = scene("demo", today);
    const log = JSON.parse(s[SCENE_KEYS.cases]).data as AcgmeCase[];
    const workspace = JSON.parse(s[SCENE_KEYS.workspace]).data as GasCase[];
    const all = [...log, ...workspace.map((w) => w.draft)];
    assert.ok(all.length > 50, `${today}: ${all.length} cases`);
    for (const c of all) {
      assert.ok(defaultLists.sites.includes(c.site), `${today} ${c.caseId} site ${c.site}`);
      assert.ok(defaultLists.attendings.includes(c.attending), `${today} ${c.caseId} attending ${c.attending}`);
    }
    const esc = (v: string) => v.replace(/'/g, "&#39;");
    for (const site of new Set(all.map((c) => c.site))) assert.ok(html.includes(`>${esc(site)}</option>`), site);
    for (const a of new Set(all.map((c) => c.attending))) assert.ok(html.includes(`>${esc(a)}</option>`), a);
  }
  assert.deepEqual([...DEMO_ATTENDINGS], defaultLists.attendings);
});

// S-163 (owner item GAS2-S3-2): a case dated after today opens a screen that says when it can be filed, with no ACGME
// tab and no Submit. A submitted, filed or changed case is spared so read-back still runs (D-13).
test("S-163: a case dated tomorrow says when it can be filed, in words", () => {
  assert.equal(fileFromLine("2026-12-21", "2026-12-20"), "Can be filed from Mon 21 Dec");
  assert.equal(fileFromLine("2027-01-04", "2026-12-20"), "Can be filed from Mon 4 Jan 2027", "another year carries its year");
  assert.doesNotMatch(fileFromLine("2026-12-21", "2026-12-20"), ISO);
});

test("S-163: the filing screen refuses a case dated after today after the sample guard, before the tab and Submit", () => {
  const src = fileText("app/file/[id].tsx");
  const sample = src.indexOf("if (isSample(c))");
  const guard = src.indexOf("notYetFileable(c, today)");
  assert.ok(sample > 0 && guard > sample, "after the sample guard");
  for (const later of ["const complete = caseProblems(c)", "const submit = async", "<AcgmeTab\n", "startAll("])
    assert.ok(src.indexOf(later) > guard, `${later} after the date guard`);
  const body = src.indexOf("return (", guard);
  assert.match(src.slice(guard, body), /!\["submitted", "filed", "changed"\]\.includes\(states\[c\.caseId\]\?\.status \?\? ""\)/, "read-back is never cut off (D-13)");
  const block = src.slice(body, src.indexOf(");\n", body));
  assert.match(block, /\{fileFromLine\(c\.date, today\)\}/);
  assert.doesNotMatch(block, /AcgmeTab|Submit|submit|startAll|copyList|CopyFields/);
  // The day follows the clock past midnight, read before any early return (hook order).
  assert.match(src, /const today = useLocalDay\(\);/);
  assert.ok(src.indexOf("const today = useLocalDay();") < src.indexOf("if (!c)\n"));
  // Ready to file and Submit all on this screen use the same day.
  assert.match(flat("app/file/[id].tsx"), /readyToFile\(cases, states, reviews, today\)/);
});
