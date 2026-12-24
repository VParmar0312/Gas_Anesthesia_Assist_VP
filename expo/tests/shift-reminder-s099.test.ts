/**
 * S-099: the end-of-shift reminder is on weekdays only, says only what stays true, asks iOS once when it is turned on,
 * and turning it off (or the erase) leaves nothing scheduled. Synthetic only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import * as filingReminderModule from "../content/acgme/filingReminder";
import { checklistFor } from "../content/caseChecklists";
import { startFromText, type GasCase } from "../content/caseWorkspace";
import { nextShiftAt, SHIFT_HOURS, shiftReminder } from "../content/shiftReminder";
import { eraseGas } from "../services/account";
import { appStores, screen, textIn } from "./helpers/screen";
import { Disk } from "./helpers/iosStorage";

const { nextReminderAt } = filingReminderModule;
const FILE = "features/FilingReminder.tsx";
const LABEL = "Remind me to log the day's cases";
const mk = (text: string, date: string, id: string): GasCase =>
  startFromText(text, date, { yearInProgram: 2, site: "Main OR" }, [], id, new Date(2026, 11, 9, 8, 0), checklistFor, (s) => s, () => [])!.case;
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
};

/** expo-notifications, with what iOS holds. Every call takes a turn, as the phone's do. */
function phone(granted = true) {
  const p = { granted, asked: 0, sent: 0, scheduled: new Map<string, { trigger: { date: Date } }>() };
  const module = {
    setNotificationHandler: () => {},
    SchedulableTriggerInputTypes: { DATE: "date" },
    requestPermissionsAsync: async () => (p.asked++, { granted: p.granted }),
    getPermissionsAsync: async () => ({ granted: p.granted }),
    cancelScheduledNotificationAsync: async (id: string) => {
      await new Promise((r) => setImmediate(r));
      p.scheduled.delete(id);
    },
    scheduleNotificationAsync: async (n: { identifier: string; trigger: { date: Date } }) => {
      await new Promise((r) => setImmediate(r));
      // As iOS does: UNUserNotificationCenter gives an error when notifications are not allowed.
      if (!p.granted) throw Error("ERR_NOTIFICATIONS_FAILED_TO_SCHEDULE");
      p.sent++;
      p.scheduled.set(n.identifier, n);
    },
    getLastNotificationResponseAsync: async () => null,
    addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
  };
  return { p, module };
}

/** Just enough React to draw a hook again and again and run its effects when their list changes. */
function effects() {
  const lists: unknown[][] = [];
  let at = 0;
  const react = {
    useEffect: (run: () => unknown, list: unknown[]) => {
      const i = at++;
      if (lists[i]?.every((x, k) => Object.is(x, list[k]))) return;
      lists[i] = list;
      run();
    },
    useMemo: (f: () => unknown) => f(),
    useCallback: (f: unknown) => f,
    useRef: (current: unknown) => ({ current }),
    useState: (v: unknown) => [typeof v === "function" ? v() : v, () => {}],
    useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
    createContext: () => ({}),
    useContext: () => undefined,
    memo: (f: unknown) => f,
  };
  return { react: { ...react, default: react }, again: () => void (at = 0) };
}

/** The root hook over the app's own stores, with one case to log. */
async function root(t: TestContext) {
  const { data } = appStores(t, new Disk());
  const { p, module } = phone();
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("lap chole", "2026-12-09", "a")]);
  const fx = effects();
  const s = screen(FILE, data, { react: fx.react, "expo-notifications": module });
  const draw = () => {
    fx.again();
    s.module.useFilingReminder();
  };
  const set = (shiftHour?: 17) => data.filingReminderStore.update((x) => ({ ...x, shiftHour }));
  draw();
  return { data, p, draw, set };
}

test("S-099: only on weekdays, so never on the filing reminder's day; a weekend moves to Monday", () => {
  const monday = new Date(2026, 11, 14, 17, 0);
  for (const now of [new Date(2026, 11, 11, 18, 30), new Date(2026, 11, 12, 9, 0), new Date(2026, 11, 13, 17, 0)])
    assert.deepEqual(nextShiftAt(now, 17), monday, now.toString());
  for (let d = 0; d < 366; d++)
    for (const hour of SHIFT_HOURS)
      for (const at of [9, 20]) {
        const now = new Date(2026, 11, 9 + d, at, 0);
        const next = nextShiftAt(now, hour);
        assert.ok(next > now && next.getHours() === hour && next.getDay() % 6 !== 0, next.toString());
        assert.notEqual(next.toDateString(), nextReminderAt(now).toDateString());
      }
});

test("S-099: the words hold a count only and stay true however old the schedule is", () => {
  const r = shiftReminder([mk("lap chole with Dr. Example", "2026-12-08", "a"), mk("cesarean", "2026-12-09", "b")], new Date(2026, 11, 9, 9), 17)!;
  assert.equal(r.title, "2 cases to log");
  assert.equal(r.body, "Counted when Gas was last open. Tap to log them.");
  const one = shiftReminder([mk("cesarean", "2026-12-09", "b")], new Date(2026, 11, 9, 9), 17)!;
  assert.deepEqual([one.title, one.body], ["1 case to log", "Counted when Gas was last open. Tap to log it."]);
});

test("S-099: off until turned on; turning it on asks once and starts at 5 pm; a new time does not ask", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.filingReminderStore.load();
  const { p, module } = phone();
  const s = screen(FILE, data, { "expo-notifications": module });
  const choice = (label: string) => s.draw("ShiftReminderSettings").find((n) => n.props.label === label)?.props;
  assert.deepEqual([choice(LABEL)?.options, choice(LABEL)?.value], [["off", "on"], "off"]);
  assert.equal(choice("Reminder time"), undefined);
  assert.equal(p.asked, 0, "drawing it asks nothing");

  choice(LABEL)!.onChange("on");
  await settle();
  assert.deepEqual([p.asked, choice(LABEL)!.value, choice("Reminder time")!.value], [1, "on", "5 pm"]);
  choice("Reminder time")!.onChange("6 pm");
  await settle();
  assert.equal(p.asked, 1);
  // On again asks again (iOS shows its question only once) and keeps the time.
  choice(LABEL)!.onChange("on");
  await settle();
  assert.deepEqual([p.asked, data.filingReminderStore.snapshot().data], [2, { weekly: false, shiftHour: 18 }]);

  choice(LABEL)!.onChange("off");
  await settle();
  assert.equal(data.filingReminderStore.snapshot().data.shiftHour, undefined);
  assert.equal(choice("Reminder time"), undefined);
});

/** The settings, their first choice, and what is said under them: the help, or in its place an answer that is spoken. */
function settings(data: Parameters<typeof screen>[1], module: object) {
  const s = screen(FILE, data, { "expo-notifications": module });
  const tree = () => s.draw("ShiftReminderSettings");
  return {
    choice: () => tree().find((n) => n.props.label === LABEL)!.props,
    said: () => {
      const answer = tree().find((n) => n.type === "Revealed");
      const lines = tree().filter((n) => n.type === "Txt").map(textIn);
      if (answer) assert.deepEqual(lines, [answer.props.say], "in place of the help, and spoken");
      return { answer: answer?.props.say as string | undefined, lines };
    },
  };
}

test("S-099: a refusal leaves it off and says, in place of the help, that it is off and what to do", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.filingReminderStore.load();
  const { p, module } = phone(false);
  const { choice, said } = settings(data, module);
  assert.match(said().lines.join("\n"), /^On weekdays, only when/);
  choice().onChange("on");
  await settle();
  assert.deepEqual([p.asked, choice().value], [1, "off"]);
  assert.equal(said().answer, "The reminder is still off. Allow notifications for Gas in the phone's Settings, then tap On again.");
  p.granted = true;
  choice().onChange("on");
  await settle();
  assert.deepEqual([choice().value, said().answer], ["on", undefined]);
});

test("S-099: on, then notifications turned off in Settings: On says so, and once allowed sets the reminder again at the same time", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("lap chole", "2026-12-09", "a")]);
  await data.filingReminderStore.update((x) => ({ ...x, shiftHour: 18 }));
  const { p, module } = phone(false);
  const { choice, said } = settings(data, module);
  choice().onChange("on");
  await settle();
  assert.deepEqual([p.asked, choice().value, p.scheduled.size], [1, "on", 0]);
  assert.equal(said().answer, "The reminder can't reach you. Allow notifications for Gas in the phone's Settings, then tap On again.");
  p.granted = true;
  choice().onChange("on");
  await settle();
  assert.deepEqual([p.asked, said().answer, data.filingReminderStore.snapshot().data.shiftHour], [2, undefined, 18]);
  assert.deepEqual([...p.scheduled.values()].map((n) => n.trigger.date.getHours()), [18]);
});

test("S-099: on schedules one reminder; off cancels it, also straight after on", async (t) => {
  const { p, draw, set } = await root(t);
  await settle();
  assert.equal(p.scheduled.size, 0, "off by default");
  await set(17);
  draw();
  await settle();
  assert.deepEqual([...p.scheduled.keys()], ["gas-shift-reminder"]);
  await set();
  draw();
  await settle();
  assert.equal(p.scheduled.size, 0);

  await set(17);
  draw();
  await set();
  draw();
  await settle();
  assert.equal(p.scheduled.size, 0, "off right after on");
});

test("S-099: Erase, and account deletion with the erase choice, cancels it, also straight after on, and nothing sets it again", async (t) => {
  for (const wait of [true, false]) {
    const { data, p, draw, set } = await root(t);
    await set(17);
    draw();
    if (wait) await settle();
    // What app/account.tsx passes when "Also erase everything" is ticked.
    await eraseGas(data.gasStorage, {
      stores: data.allStores.map(({ store }) => store),
      links: null,
      linkKeys: [],
      notifications: { cancelAll: async () => p.scheduled.clear() },
    });
    draw();
    await settle();
    assert.deepEqual([p.sent, p.scheduled.size, data.filingReminderStore.snapshot().data], [1, 0, { weekly: false }], `wait ${wait}`);
  }
});

/** The settings as React draws them: their effects run, `front` brings Gas to the front again. */
async function shown(t: TestContext, granted: boolean, shiftHour?: 17 | 18) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("lap chole", "2026-12-09", "a")]);
  await data.filingReminderStore.update((x) => ({ ...x, shiftHour }));
  const { p, module } = phone(granted);
  const active = new Set<(state: string) => void>();
  const AppState = { currentState: "active", addEventListener: (_: string, f: (state: string) => void) => (active.add(f), { remove: () => active.delete(f) }) };
  const native = { AppState, Platform: { OS: "ios" }, useWindowDimensions: () => ({ width: 375, fontScale: 1 }) };
  const s = screen(FILE, data, { "expo-notifications": module, "react-native": native }, () => {});
  const tree = () => s.draw("ShiftReminderSettings");
  const seen = async () => (tree(), await settle(), { on: tree().find((n) => n.props.label === LABEL)!.props.value, said: tree().find((n) => n.type === "Revealed")?.props.say });
  return { data, p, module, seen, active, tap: (v: string) => tree().find((n) => n.props.label === LABEL)!.props.onChange(v), front: async () => (active.forEach((f) => f("active")), await seen()) };
}
const CANNOT = "The reminder can't reach you. Allow notifications for Gas in the phone's Settings, then tap On again.";

test("S-476: notifications turned off in the phone's Settings are said when the block opens and when Gas is in front again, without asking", async (t) => {
  const s = await shown(t, false, 18);
  assert.deepEqual(await s.seen(), { on: "on", said: CANNOT });
  s.p.granted = true;
  assert.deepEqual(await s.front(), { on: "on", said: undefined });
  assert.deepEqual([...s.p.scheduled.values()].map((n) => n.trigger.date.getHours()), [18], "allowed again, it is set again at its own time");
  s.p.granted = false;
  assert.equal((await s.front()).said, CANNOT);
  assert.equal(s.p.asked, 0);
  // Off: nothing to say, and nothing is watched.
  s.tap("off");
  await settle();
  assert.deepEqual([await s.seen(), s.active.size], [{ on: "off", said: undefined }, 0]);
  const off = await shown(t, false);
  assert.deepEqual([await off.seen(), off.p.asked], [{ on: "off", said: undefined }, 0]);
});

test("S-476: an Off tapped while iOS is still asking about On is kept", async (t) => {
  for (const hour of [undefined, 18] as const) {
    const s = await shown(t, true, hour);
    await s.seen();
    let answer = () => {};
    s.module.requestPermissionsAsync = () => new Promise((r) => (answer = () => r({ granted: true })));
    s.tap("on");
    s.tap("off");
    await settle();
    answer();
    assert.equal((await s.seen()).on, "off", String(hour));
  }
});

test("S-476: the Sunday reminder too: off right after on leaves nothing scheduled", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 9, 9) });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const { p, module } = phone();
  const fx = effects();
  const ready = { ready: 2, firstCaseId: "G-AAAA2", title: "2 cases ready to file", body: "" };
  const s = screen(FILE, data, { react: fx.react, "expo-notifications": module, "content/acgme/filingReminder": { ...filingReminderModule, filingReminder: () => ready } });
  const draw = () => (fx.again(), s.module.useFilingReminder());
  const set = (weekly: boolean) => data.filingReminderStore.update((x) => ({ ...x, weekly }));
  await set(true);
  draw();
  await settle();
  assert.equal(p.scheduled.size, 1);
  await set(false);
  draw();
  await settle();
  await set(true);
  draw();
  await set(false);
  draw();
  await settle();
  assert.equal(p.scheduled.size, 0);
});

test("S-684 close test: with the Sunday reminder on and notifications refused, Weekly review says so and offers Off; allowed again, it is set again", async (t) => {
  // The screen waits for midnight (useLocalDay), and this file would with it.
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.filingReminderStore.update((x) => ({ ...x, weekly: true, shiftHour: 18 }));
  const { p, module } = phone(false);
  const active = new Set<(state: string) => void>();
  const AppState = { currentState: "active", addEventListener: (_: string, f: (state: string) => void) => (active.add(f), { remove: () => active.delete(f) }) };
  const native = { AppState, Platform: { OS: "ios" }, useWindowDimensions: () => ({ width: 375, fontScale: 1 }) };
  const ready = { ready: 2, firstCaseId: "G-AAAA2", title: "2 cases ready to file", body: "" };
  const s = screen(FILE, data, { "expo-notifications": module, "react-native": native, "content/acgme/filingReminder": { ...filingReminderModule, filingReminder: () => ready } }, () => {});
  const tree = () => s.draw("WeeklyReminderOptIn");
  const seen = async () => (tree(), await settle(), { offers: tree().filter((n) => n.type === "Button").map((n) => n.props.title), said: tree().filter((n) => n.type === "Notice").map(textIn) });
  const [ON, OFF] = ["Remind me on Sundays", "Turn off the Sunday reminder"];
  const silent = { offers: [OFF], said: ["The Sunday reminder is on but can't reach you. Allow notifications for Gas in the phone's Settings."] };
  const fine = { offers: [OFF], said: ["Gas will remind you on Sundays at 6 pm when cases are waiting."] };
  assert.deepEqual(await seen(), silent);
  p.granted = true;
  active.forEach((f) => f("active"));
  assert.deepEqual([await seen(), [...p.scheduled.keys()], p.asked], [fine, ["gas-filing-reminder"], 0]);
  await tree().find((n) => n.props.title === OFF)!.props.onPress();
  await settle();
  // The other reminder is left as it was.
  assert.deepEqual([await seen(), data.filingReminderStore.snapshot().data], [{ offers: [ON], said: [] }, { weekly: false, shiftHour: 18 }]);
  // As the root layout does with it: nothing stays scheduled.
  s.draw("useFilingReminder");
  await settle();
  assert.equal(p.scheduled.has("gas-filing-reminder"), false);
  await tree().find((n) => n.props.title === ON)!.props.onPress();
  await settle();
  assert.deepEqual([await seen(), p.asked], [fine, 1]);
});
