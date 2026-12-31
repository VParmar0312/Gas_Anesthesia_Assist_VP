/**
 * S-892, S-866 (T-C3.6a): an answer typed in the log sheet and not sent, or a set of answers half chosen, is not lost. Close
 * and the escape gesture ask first, as on every other sheet; Crisis and the app lock keep it; an empty field asks nothing, and
 * a refused text is never saved as an answer. It is held in memory only, for half an hour of the same day, and an erase
 * empties it. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { confirmAsks, newCase, type GasCase } from "../content/caseWorkspace";
import { ANSWER_HOLD_TTL_MS, answerHold } from "../content/answerHold";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";
import { until } from "./helpers/underReact";

const TODAY = "2026-12-22", NOW = new Date(2026, 11, 22, 12);

/** The case page's log sheet: its own questions, its own sheet. `away`: another page is in front, or Gas is locked. */
async function sheet(t: TestContext, draft: Partial<AcgmeCase>, owed: Parameters<typeof confirmAsks>[0] = [], id = "c1", page = true) {
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [{ ...newCase(id, row("G-7K3Q1", TODAY, draft), "name", "synthetic", NOW), asks: confirmAsks(owed) }]);
  let away = false;
  const went: string[] = [], said: (string | undefined)[] = [];
  let closed = 0;
  const Leaving = { value: false, Provider: ({ value, children }: { value: boolean; children: unknown }) => ((Leaving.value = value), children) };
  const open = () =>
    screen("features/LogFlow.tsx", data, {
      "components/flow": DRAWN, "components/flow/QuestionCard": DRAWN, "components/flow/model": DRAWN, "features/CaseEditorSheet": DRAWN,
      "components/ui/Pressable": { Leaving },
      "features/AppLock": { GuardedModal: (props: object) => (away ? null : { type: "Modal", props }), GuardedSheet: "GuardedSheet" },
      "services/useServiceDay": { useLocalDay: () => TODAY },
      // S-951: false on Android and the web, whose sheet no finger pulls.
      "features/useSheetRoute": { sheetIsPage: () => page },
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
      "expo-router": { useRouter: () => ({ push: (to: string) => void went.push(to), canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {} }) },
    });
  let flow = open();
  const now = () => data.workspaceStore.snapshot().data[0] as GasCase;
  const draw = () => flow.draw("LogFlow", { c: now(), acgme: true, onClose: (x?: string) => (closed++, said.push(x)) });
  const field = () => draw().find((n) => n.type === "Field");
  const find = (words: string) =>
    draw().find((n) => (n.props.onPress || n.props.action) && (n.props.title === words || n.props.accessibilityLabel === words || (!n.props.title && textIn(n) === words)));
  const tap = (words: string) => {
    const at = find(words);
    assert.ok(at, `${words} is there: ${draw().map((n) => n.props.title ?? n.props.accessibilityLabel).filter(Boolean).join(" | ")}`);
    (at.props.onPress ?? at.props.action)();
    return draw();
  };
  return {
    data, raw, went, said, now, draw, field, find, tap,
    type: (text: string) => (field()!.props.onChange(text), draw()),
    asks: () => draw().some((n) => /Discard your changes\?/.test(textIn(n))),
    closed: () => closed,
    away: (on: boolean) => ((away = on), draw()),
    /** The page itself was taken away and is opened anew (the OR tab under the lock; Crisis from a native sheet). */
    anew: () => ((flow = open()), draw()),
  };
}
const typing = async (t: TestContext, field: "attending" | "site", text: string, page = true) => {
  const p = await sheet(t, { [field]: "" }, [], "c1", page);
  if (!p.field()) p.tap(p.draw().find((n) => / Other$/.test(n.props.accessibilityLabel ?? ""))!.props.accessibilityLabel);
  assert.ok(p.field(), "the question has its field");
  p.type(text);
  return p;
};
const KEPT = { attending: "Attending Q", site: "Synthetic Hospital" } as const;

for (const field of ["attending", "site"] as const)
  test(`S-892: ${field}: Close over typed words asks first; Keep editing has them as they were, Discard alone drops them`, async (t) => {
    const p = await typing(t, field, KEPT[field]);
    p.tap("Close");
    assert.equal(p.closed(), 0, "nothing is closed over them");
    assert.ok(p.asks(), "it asks");
    assert.equal(p.now().draft[field], "", "and saves nothing by itself");
    p.tap("Keep editing");
    assert.equal(p.asks(), false);
    assert.equal(p.field()!.props.value, KEPT[field]);
    p.tap("Close");
    p.tap("Discard");
    assert.equal(p.closed(), 1);
    p.anew();
    assert.equal(p.field()?.props.value ?? "", "", "dropped");
    assert.equal(p.now().draft[field], "");
  });

test("S-892: the escape gesture and Android's back ask as Close does; an empty field, or spaces, ask nothing", async (t) => {
  const p = await typing(t, "attending", "   ", false);
  p.tap("Close");
  assert.equal(p.closed(), 1, "spaces are no answer");
  p.type("Attending Q");
  p.draw().find((n) => n.props.accessibilityViewIsModal)!.props.onAccessibilityEscape();
  assert.ok(p.asks() && p.closed() === 1, "the two-finger scrub asks");
  p.tap("Keep editing");
  p.draw().find((n) => n.type === "Modal")!.props.onRequestClose();
  assert.ok(p.asks() && p.closed() === 1, "and so does Android's back");
  p.tap("Keep editing");
  p.type("");
  p.tap("Close");
  assert.equal(p.closed(), 2, "nothing typed, nothing asked");
});

test("S-892: the way out itself does not take the focus from the field before it asks: a browser would save the words", () => {
  const src = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.match(src, /if \(dirty\) return setConfirm\(!confirm\); Keyboard\.dismiss\(\); onCancel\(\);/);
});

test("S-892: while it asks, the field that loses the focus saves nothing", async (t) => {
  const p = await typing(t, "attending", "Attending Q");
  p.tap("Close");
  p.field()!.props.onBlur();
  p.draw();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(p.now().draft.attending, "");
});

test("S-866, S-892: the words are there again after the app lock and after Crisis, and nothing of them is stored", async (t) => {
  const p = await typing(t, "attending", "Attending Q");
  p.away(true);
  p.away(false);
  assert.equal(p.field()!.props.value, "Attending Q", "the lock");
  p.tap("Crisis");
  assert.deepEqual(p.went, ["/(tabs)/or/crisis"]);
  assert.equal(p.asks(), false, "Crisis never asks");
  p.anew();
  assert.equal(p.field()!.props.value, "Attending Q", "the page was drawn anew");
  assert.equal(p.now().draft.attending, "", "and it is no answer");
  assert.doesNotMatch(JSON.stringify([...p.raw.disk.files, p.raw.disk.manifest]), /Attending Q/, "in memory only");
});

test("S-892: Crisis closes the keyboard, and the field that loses the focus by it saves no half a name", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const p = await typing(t, "attending", "Attend");
  p.tap("Crisis");
  p.field()!.props.onBlur();
  p.draw();
  await new Promise((r) => setImmediate(r));
  assert.equal(p.now().draft.attending, "", "half a name is no attending");
  assert.equal(answerHold.get("c1", "attending")?.typed, "Attend", "it is held");
  // Should no page come up, the form is no dead one: a moment later it answers again.
  t.mock.timers.tick(1_000);
  t.mock.timers.reset();
  p.field()!.props.onSubmit();
  await until(() => p.now().draft.attending);
  assert.equal(p.now().draft.attending, "Attend");
});

test("S-866: a choice of several, half made, is kept over the lock and asked about at Close; as it was, it asks nothing", async (t) => {
  const p = await sheet(t, { anesthesia: [] });
  const boxes = () => p.draw().filter((n) => n.props.accessibilityRole === "checkbox");
  const chosen = () => boxes().filter((n) => n.props["aria-checked"]).map((n) => n.props.accessibilityLabel);
  const free = boxes().find((n) => !n.props["aria-checked"])!;
  assert.ok(free, "a question that takes several");
  const was = chosen();
  free.props.onPress();
  const now = chosen();
  assert.equal(now.length, was.length + 1);
  p.away(true);
  p.anew();
  p.away(false);
  assert.deepEqual(chosen(), now, "as it was left");
  p.draw().find((n) => n.props.accessibilityRole === "checkbox" && n.props.accessibilityLabel === free.props.accessibilityLabel)!.props.onPress();
  p.tap("Close");
  assert.equal(p.closed(), 1, "back as it was: nothing to ask");
  boxes().find((n) => !n.props["aria-checked"])!.props.onPress();
  p.tap("Close");
  assert.ok(p.asks() && p.closed() === 1);
  p.tap("Discard");
  assert.equal(p.closed(), 2);
});

test("S-892: words the phone refuses are asked about, and are never saved as an answer", async (t) => {
  const p = await typing(t, "attending", "555-123-4567");
  assert.ok(p.draw().some((n) => n.type === "Notice" && n.props.error), "refused");
  p.field()!.props.onBlur();
  p.tap("Close");
  assert.ok(p.asks() && !p.closed(), "it asks");
  p.away(true);
  p.away(false);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(p.now().draft.attending, "");
});

test("S-892: sent, it is held no more; refused by the phone's storage, it is there again", async (t) => {
  const p = await typing(t, "attending", "Attending Q");
  p.raw.refuse = () => true;
  p.field()!.props.onSubmit();
  await until(() => p.draw().some((n) => /Could not save this answer/.test(textIn(n))));
  assert.equal(answerHold.get("c1", "attending")?.typed, "Attending Q", "not saved, so held");
  p.raw.refuse = () => false;
  p.field()!.props.onSubmit();
  await until(() => p.now().draft.attending);
  assert.equal(p.now().draft.attending, "Attending Q");
  assert.equal(answerHold.get("c1", "attending"), undefined);
});

test("S-892: Skip for now, and Keep it as it is on a reopened row, drop what was typed for that question", async (t) => {
  const p = await typing(t, "attending", "Attending Q");
  assert.equal(p.find("Skip for now"), undefined, "no Skip over typed words");
  p.type("");
  assert.equal(answerHold.get("c1", "attending")?.typed, "");
  p.tap("Skip for now");
  assert.equal(answerHold.get("c1", "attending"), undefined);
  const q = await sheet(t, {});
  q.draw().find((n) => n.type === "LogConfirmCard")!.props.onEdit("attending");
  if (!q.field()) q.draw().find((n) => / Other$/.test(n.props.accessibilityLabel ?? ""))!.props.onPress();
  q.type("Attending Z");
  assert.equal(answerHold.get("c1", "change-attending")?.typed, "Attending Z", "held apart from the question that was asked");
  q.tap("Close");
  assert.ok(q.asks() && !q.closed(), "a reopened row asks too");
  q.tap("Keep editing");
  q.tap("Keep it as it is");
  assert.equal(answerHold.get("c1", "change-attending"), undefined);
  assert.notEqual(q.now().draft.attending, "Attending Z");
});

test("S-892: what is held lapses after half an hour or on another day, is by case, and an erase empties it", () => {
  const half = { typed: "Attending Q", picked: [], other: true };
  const at = new Date(2026, 11, 22, 23, 50).getTime();
  answerHold.put("c1", "attending", half, at);
  answerHold.forgetLapsed(at + 5 * 60_000);
  assert.deepEqual(answerHold.get("c1", "attending"), half);
  assert.equal(answerHold.get("c2", "attending"), undefined, "another case");
  answerHold.forgetLapsed(at + 15 * 60_000);
  assert.equal(answerHold.get("c1", "attending"), undefined, "another day");
  const noon = NOW.getTime();
  answerHold.put("c1", "attending", half, noon);
  answerHold.forgetLapsed(noon + ANSWER_HOLD_TTL_MS + 1);
  assert.equal(answerHold.get("c1", "attending"), undefined, "half an hour");
  answerHold.put("c1", "attending", half);
  answerHold.forget();
  assert.equal(answerHold.snapshot().size, 0);
  // The erase calls it with the other things kept in memory; and nothing here can write, log or send.
  assert.match(fileText("app/account.tsx"), /afterLog\.forget\(\);\s*answerHold\.forget\(\);/);
  assert.doesNotMatch(fileText("content/answerHold.ts"), /^import|require\(|console\.|fetch\(|Storage\b/m);
});
