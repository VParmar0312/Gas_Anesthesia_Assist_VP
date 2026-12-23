/**
 * S-243: the pediatric page never shows another day's child until the resident types or taps the chip that names the
 * old values. The real store and page, run by tests/helpers/screen.ts; local times; synthetic measurements only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { pediatricChecks } from "../content/pediatric";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, screen, textIn } from "./helpers/screen";

const SAVED = "2026-12-22T15:00:00",
  SAME_DAY = "2026-12-22T18:00:00",
  NEXT_DAY = "2026-12-23T09:00:00",
  DAY_BEFORE = "2026-12-21T09:00:00";
const CHIP = "14 months, 10 kg · saved yesterday 3:00\u00a0PM";
const ASKS = "Session from another day. Start a new session before preparing for another case.";
const ONLY_IF_TAPPED = " The saved age and weight are filled in only if you tap them.";

type Opts = { params?: { age?: string; weight?: string; caseId?: string }; saved?: boolean; ageMonths?: number };

/** The page opened at `opened`, over a session of 14 months and 10 kg started and saved at SAVED. */
async function open(t: TestContext, opened: string, { params = {}, saved = true, ageMonths = 14 }: Opts = {}) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(SAVED) });
  const { data } = appStores(t, new Disk());
  await data.pediatricStore.load();
  const at = new Date().toISOString();
  const session = {
    startedAt: at,
    savedAt: saved ? at : null,
    ageMonths: saved ? ageMonths : null,
    weightKg: saved ? 10 : null,
    checked: saved ? pediatricChecks.slice(0, 2) : [],
  };
  await data.pediatricStore.update(() => session);
  const setClock = (when: string) => t.mock.timers.setTime(new Date(when).getTime());
  setClock(opened);
  const jsx = (type: unknown, props: object, key?: string) => ({ type, props, key });
  const mount = () => screen("app/(tabs)/today/pediatric-setup.tsx", data, {
    "expo-router": { useRouter: () => ({ push() {} }), useLocalSearchParams: () => params },
    // As the helper's own, with the key kept.
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
  });
  let page = mount();
  const key = () => page.module.default().key as string;
  let drawn = key();
  const look = () => {
    // The helper keeps state whatever the key is; as in React, a new key is a new form.
    if (key() !== drawn) page = mount();
    drawn = key();
    const tree = page.draw();
    const of = (type: string) => tree.filter((n) => n.type === type);
    return {
      fields: of("Field").map((n) => n.props.value as string),
      // A size or dose is a line with a value and, below it, its formula.
      rows: of("Txt").map(textIn).filter((x) => /: .*\n/.test(x)),
      chips: of("Chip").map((n) => n.props.label as string),
      runs: of("Chip").flatMap((n) => nodes(n.props.runs)).filter((n) => n.type === "Text"),
      badges: of("Badge").length,
      checks: of("Progress")[0].props.value as number,
      cautions: of("Notice").filter((n) => n.props.caution).map((n) => {
        // Notice puts only a single string in Txt; words in two parts would be raw text, an error on iOS.
        assert.equal(typeof n.props.children, "string");
        return textIn(n);
      }),
      tapChip: () => of("Chip")[0].props.onPress(),
      type: (label: string, value: string) => of("Field").find((n) => n.props.label === label)!.props.onChange(value),
      save: () => of("AsyncButton").find((n) => n.props.title === "Save preparation session")!.props.action(),
      tick: () => of("Check")[0].props.onPress(),
      startNew: () => {
        of("Button").find((n) => n.props.title === "Start new pediatric session")!.props.onPress();
        const ask = page.draw();
        const words = ask.filter((n) => n.type === "Notice" && n.props.caution).map(textIn).join(" ");
        return { words, confirm: () => ask.find((n) => n.props.title === "Confirm new pediatric session")!.props.action() };
      },
    };
  };
  /** Another link to the open page: the router keeps the page and changes only the link's values. */
  const go = (next: Opts["params"] = {}) => void (params = next);
  return { look, at: setClock, go, key, data, session };
}

test("S-243: on a later day the page opens empty: no size, no dose, no check, one chip with the old values", async (t) => {
  const p = await open(t, NEXT_DAY);
  const seen = p.look();
  assert.deepEqual(seen.fields, ["", ""]);
  assert.deepEqual(seen.rows, []);
  assert.deepEqual(seen.chips, [CHIP]);
  assert.equal(seen.badges, 0);
  assert.equal(seen.checks, 0);
  assert.deepEqual(seen.cautions, [ASKS + ONLY_IF_TAPPED]);
  assert.deepEqual(p.data.pediatricStore.snapshot().data, p.session, "opening the page writes nothing");
  assert.deepEqual((await open(t, NEXT_DAY, { ageMonths: 1 })).look().chips, [CHIP.replace("14 months", "1 month")]);
});

test("S-243: the chip draws the words it speaks, with only its two numbers in the numeral role", async (t) => {
  const { chips, runs } = (await open(t, NEXT_DAY)).look();
  assert.equal(runs.map(textIn).join("").replace(/\u00a0/g, " "), chips[0].replace(/\u00a0/g, " "));
  assert.deepEqual(runs.filter((n) => n.props.style.fontWeight === "600").map(textIn), ["14", "10"]);
});

test("S-243: one tap on the chip fills both boxes and shows the same numbers as on the day itself", async (t) => {
  const sameDay = (await open(t, SAME_DAY)).look();
  assert.equal(sameDay.rows.length, 19);
  const p = await open(t, NEXT_DAY);
  p.look().tapChip();
  const seen = p.look();
  assert.deepEqual(seen.fields, ["14", "10"]);
  assert.deepEqual(seen.rows, sameDay.rows);
  assert.deepEqual(seen.chips, []);
  await assert.rejects(seen.save(), /Start a new session/);
});

test("S-243: typing puts the chip away and shows only the typed child's numbers", async (t) => {
  const p = await open(t, NEXT_DAY);
  p.look().type("Age", "48");
  assert.deepEqual(p.look().fields, ["48", ""]);
  assert.deepEqual(p.look().rows, []);
  assert.deepEqual(p.look().chips, []);
  p.look().type("Confirmed measured weight", "17");
  const fromCase = (await open(t, NEXT_DAY, { params: { age: "48", weight: "17" } })).look();
  assert.equal(fromCase.rows.length, 19);
  // `open` moved the app's stores on; the first page still draws from its own.
  assert.deepEqual(p.look().rows, fromCase.rows);
});

test("S-243: a session from the same day opens as before", async (t) => {
  const seen = (await open(t, SAME_DAY)).look();
  assert.deepEqual(seen.fields, ["14", "10"]);
  assert.equal(seen.rows.length, 19);
  assert.deepEqual(seen.chips, []);
  assert.equal(seen.badges, 1);
  assert.equal(seen.checks, 2);
  assert.deepEqual(seen.cautions, []);
});

test("S-243: a case's own values fill in on any day, never mixed with another day's child", async (t) => {
  for (const day of [SAME_DAY, NEXT_DAY]) {
    const seen = (await open(t, day, { params: { age: "48", weight: "17" } })).look();
    assert.deepEqual(seen.fields, ["48", "17"]);
    assert.equal(seen.rows.length, 19);
    assert.deepEqual(seen.chips, []);
  }
  const ageOnly = (await open(t, NEXT_DAY, { params: { age: "48" } })).look();
  assert.deepEqual(ageOnly.fields, ["48", ""]);
  assert.deepEqual(ageOnly.rows, []);
  assert.deepEqual(ageOnly.chips, []);
  assert.equal(ageOnly.cautions[1], ASKS);
});

test("S-243: a clock set back a day is another day too, and the notice does not call it previous", async (t) => {
  const seen = (await open(t, DAY_BEFORE)).look();
  assert.deepEqual(seen.fields, ["", ""]);
  assert.deepEqual(seen.rows, []);
  assert.deepEqual(seen.chips, ["14 months, 10 kg · saved Tue 22 Dec, 3:00\u00a0PM"]);
  assert.deepEqual(seen.cautions, [ASKS + ONLY_IF_TAPPED]);
});

test("S-243: a page left open past midnight starts over; a save on the day does not restart it", async (t) => {
  const p = await open(t, SAVED);
  const key = p.key();
  await p.look().save();
  p.at("2026-12-22T23:59:00");
  assert.equal(p.key(), key);
  p.at("2026-12-23T00:01:00");
  assert.notEqual(p.key(), key);
  p.at(DAY_BEFORE);
  assert.notEqual(p.key(), key);
});

test("S-243: another day's session that was never saved has nothing to offer", async (t) => {
  const seen = (await open(t, NEXT_DAY, { saved: false })).look();
  assert.deepEqual(seen.chips, []);
  assert.deepEqual(seen.cautions, [ASKS]);
});

test("S-243: a case's numbers leave the open page with its link, overnight and on the same day", async (t) => {
  const p = await open(t, SAME_DAY, { params: { age: "48", weight: "17" } });
  const caseA = p.look();
  assert.deepEqual(caseA.fields, ["48", "17"]);
  p.at(NEXT_DAY);
  assert.deepEqual(p.look().fields, ["48", "17"], "at midnight the open page still has case A's link");
  p.go();
  assert.deepEqual(p.look().fields, ["", ""]);
  assert.deepEqual(p.look().rows, []);
  assert.deepEqual(p.look().chips, [CHIP]);
  // Without the night between: the day's own saved session, not case A.
  const q = await open(t, SAME_DAY, { params: { age: "48", weight: "17" } });
  q.look();
  q.go();
  assert.deepEqual(q.look().fields, ["14", "10"]);
  assert.notDeepEqual(q.look().rows, caseA.rows);
});

test("S-243: another case's link shows that case's numbers; the same link again keeps what was typed", async (t) => {
  const p = await open(t, NEXT_DAY, { params: { age: "48", weight: "17" } });
  p.look().type("Confirmed measured weight", "18");
  p.go({ age: "48", weight: "17" });
  assert.deepEqual(p.look().fields, ["48", "18"]);
  p.go({ age: "6", weight: "7" });
  const caseB = p.look();
  assert.deepEqual(caseB.fields, ["6", "7"]);
  assert.match(caseB.cautions[0], /^From the case: age 6 months, weight 7 kg\./);
  assert.deepEqual(caseB.rows, (await open(t, NEXT_DAY, { params: { age: "6", weight: "7" } })).look().rows);
});

test("S-243: midnight never puts the case's number back over the one the resident typed", async (t) => {
  const LATE = "2026-12-22T23:57:00",
    AFTER = "2026-12-23T00:02:00",
    WEIGHT = "Confirmed measured weight";
  // One number corrected, not saved and saved; then another child typed over the case's.
  for (const [typed, save] of [[["48", "14"], false], [["48", "14"], true], [["6", "7"], false]] as const) {
    const p = await open(t, LATE, { params: { age: "48", weight: "17" } });
    if (typed[0] !== "48") p.look().type("Age", typed[0]);
    p.look().type(WEIGHT, typed[1]);
    if (save) await p.look().save();
    const before = p.look();
    assert.equal(before.rows.length, 19);
    p.at(AFTER);
    const seen = p.look();
    assert.deepEqual(seen.fields, typed);
    assert.deepEqual(seen.rows, before.rows);
    assert.deepEqual(seen.chips, []);
    assert.equal(seen.cautions[1], ASKS);
  }
  // A box the resident emptied stays empty.
  const emptied = await open(t, LATE, { params: { age: "48", weight: "17" } });
  emptied.look().type(WEIGHT, "");
  emptied.at(AFTER);
  assert.deepEqual(emptied.look().fields, ["48", ""]);
  // A case with only an age never had the saved child's weight (S-473); the typed age stays past midnight.
  const ageOnly = await open(t, LATE, { params: { age: "48" } });
  assert.deepEqual(ageOnly.look().fields, ["48", ""]);
  assert.equal(ageOnly.look().checks, 0);
  ageOnly.at(AFTER);
  assert.deepEqual(ageOnly.look().fields, ["48", ""]);
  assert.equal(ageOnly.look().checks, 0);
  ageOnly.at(LATE);
  ageOnly.look().type("Age", "50");
  ageOnly.at(AFTER);
  assert.deepEqual(ageOnly.look().fields, ["50", ""]);
  assert.deepEqual(ageOnly.look().rows, []);
});

test("S-473: a case that gives only an age or only a weight takes nothing from the child saved that day", async (t) => {
  for (const [params, fields] of [
    [{ age: "48" }, ["48", ""]],
    [{ weight: "17" }, ["", "17"]],
  ] as const) {
    const seen = (await open(t, SAME_DAY, { params })).look();
    assert.deepEqual(seen.fields, fields);
    assert.deepEqual(seen.rows, [], "no size and no dose");
    assert.equal(seen.checks, 0);
  }
  // Both numbers and the saved child's ticks: only when both are the saved ones.
  assert.equal((await open(t, SAME_DAY, { params: { age: "48", weight: "17" } })).look().checks, 0);
  assert.equal((await open(t, SAME_DAY, { params: { age: "14", weight: "10" } })).look().checks, 2);
  assert.equal((await open(t, SAME_DAY, { params: { age: "14", weight: "10", caseId: "b" } })).look().checks, 0, "saved without this case");
});

test("S-472: Start new session on a case's page keeps what the boxes show, a correction too, and it can be saved", async (t) => {
  const p = await open(t, NEXT_DAY, { params: { age: "48", weight: "17" } });
  p.look().type("Confirmed measured weight", "14");
  const before = p.look();
  const ask = before.startNew();
  assert.match(ask.words, /Start a new session with the age and weight above\? Checkmarks are cleared\./);
  await ask.confirm();
  const seen = p.look();
  assert.deepEqual(seen.fields, ["48", "14"]);
  assert.deepEqual(seen.rows, before.rows);
  assert.equal(seen.checks, 0);
  await seen.save();
  const { ageMonths, weightKg } = p.data.pediatricStore.snapshot().data;
  assert.deepEqual([ageMonths, weightKg], [48, 14]);
  // Without a case it empties, as before.
  const q = await open(t, SAME_DAY);
  const clear = q.look().startNew();
  assert.match(clear.words, /Clear saved age, weight and checkmarks for a new session\?/);
  await clear.confirm();
  assert.deepEqual(q.look().fields, ["", ""]);
});

test("S-472: a session started in another copy of the page never fills this copy from its link again", async (t) => {
  const p = await open(t, SAME_DAY, { params: { age: "48", weight: "17" } });
  p.look().type("Confirmed measured weight", "14");
  const key = p.key();
  p.at("2026-12-22T18:30:00");
  await p.data.pediatricStore.update(() => ({ ...p.session, startedAt: new Date().toISOString(), savedAt: null, ageMonths: null, weightKg: null, checked: [] }));
  assert.equal(p.key(), key);
  assert.deepEqual(p.look().fields, ["48", "14"]);
});

test("S-472: ticks of an earlier session never come back in one started in another copy of the page", async (t) => {
  for (const day of [SAME_DAY, NEXT_DAY]) {
    const p = await open(t, day, { params: { age: "14", weight: "10" } });
    p.look();
    await p.data.pediatricStore.update(() => ({ ...p.session, startedAt: new Date().toISOString(), savedAt: null, ageMonths: null, weightKg: null, checked: [] }));
    assert.equal(p.look().checks, 0);
    await p.look().save();
    assert.deepEqual(p.data.pediatricStore.snapshot().data.checked, []);
  }
});

test("S-484: the weight typed for one case never shows under the next case of the same age", async (t) => {
  const p = await open(t, SAME_DAY, { params: { age: "48", caseId: "a" } });
  p.look().type("Confirmed measured weight", "25");
  assert.equal(p.look().rows.length, 19);
  p.go({ age: "48", caseId: "a" });
  assert.deepEqual(p.look().fields, ["48", "25"], "the same case keeps it");
  p.go({ age: "48", caseId: "b" });
  assert.deepEqual(p.look().fields, ["48", ""]);
  assert.deepEqual(p.look().rows, []);
});

test("S-484: ticks saved for one case show again on that case and never on another with the same numbers", async (t) => {
  const p = await open(t, SAME_DAY, { params: { age: "48", weight: "17", caseId: "a" } });
  p.look().tick();
  await p.look().save();
  p.go();
  p.look();
  p.go({ age: "48", weight: "17", caseId: "a" });
  assert.equal(p.look().checks, 1);
  p.go({ age: "48", weight: "17", caseId: "b" });
  assert.deepEqual([p.look().fields, p.look().checks], [["48", "17"], 0]);
});

test("S-484: a page opened without a case never shows its old ticks beside another case's numbers", async (t) => {
  const p = await open(t, SAME_DAY);
  assert.equal(p.look().checks, 2);
  await p.data.pediatricStore.update((s) => ({ ...s, ageMonths: 48, weightKg: 17, checked: [], caseId: "a" }));
  assert.equal(p.look().checks, 0);
});
