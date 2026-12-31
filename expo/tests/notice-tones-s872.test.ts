/**
 * S-872: a message that says something failed is drawn as an error, one that asks the resident to check or change
 * something as a caution, and one that says it is done as a note (components/ui/Appear.tsx draws each with its own mark;
 * tests/colour-meaning.test.ts lists them all). The real screens over the real stores: what each tap comes to, its words
 * as they were and its tone. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { curatedChecklists } from "../content/caseChecklists";
import * as undoDelete from "../features/case/undoDelete";
import * as logBatch from "../features/log/logBatch";
import * as wrapUpModel from "../features/log/wrapUpModel";
import * as wrapUpValues from "../features/log/wrapUpValues";
import * as wrapUpWrite from "../features/log/wrapUpWrite";
import { NOT_SAVED } from "../services/store";
import { NOW, page, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";

const DAY = "2026-12-22";
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
};
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
/** Each notice drawn: its tone, then its words. */
const notices = (tree: Tree) =>
  tree
    .filter((n) => n.type === "Notice")
    .map((n) => `${[n.props.error && "error", n.props.caution && "caution"].filter(Boolean).join("+") || "note"}: ${textIn(n).replace(/\s+/g, " ")}`);

async function stores(t: TestContext) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const app = appStores(t, new Disk());
  await Promise.all(app.data.allStores.map(({ store }) => store.load()));
  return app;
}
const unlocked = { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) };
const day = { "services/useServiceDay": { useLocalDay: () => DAY } };

test("S-872: ticked items that could not be added to a case are an error; added, or there already, is a note", async (t) => {
  const { data, raw } = await stores(t);
  await data.workspaceStore.update(() => [page("p1", "G-AAAA2", false, DAY)]);
  const list = curatedChecklists[0];
  const part = screen("features/case/AddToCase.tsx", data, {
    ...day,
    "features/AppLock": unlocked,
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false } },
    "expo-router": { useRouter: () => ({}), useLocalSearchParams: () => ({ caseId: "p1" }) },
  });
  const draw = () => part.draw("AddPartToCase", { list, keys: [`${list.phases[0].phase}|0`], label: "Setup" });
  const add = async (tree = draw()) => {
    await press(tree, tree.find((n) => /^Add the 1 ticked/.test(n.props.title ?? ""))!.props.title);
    await settle();
    return notices(draw());
  };
  raw.refuse = () => true;
  assert.deepEqual(await add(), ["error: Not added: the case could not be saved. Try again."]);
  raw.refuse = () => false;
  const [added] = await add();
  assert.match(added, /^note: Added 1 to /);
  assert.match((await add())[0], /^note: Already on /);
  // Deleted between the draw and the tap. The case is back for the next draw, or nothing is drawn at all.
  const [was, tree] = [data.workspaceStore.snapshot().data, draw()];
  await data.workspaceStore.update(() => []);
  await press(tree, tree.find((n) => /^Add the 1 ticked/.test(n.props.title ?? ""))!.props.title);
  await settle();
  await data.workspaceStore.update(() => was);
  assert.deepEqual(notices(draw()), ["error: Not added: the case is no longer on this phone."]);
});

test("S-872: a message to the attending that could not be copied or shared is an error, what was taken out a caution, Copied a note", async (t) => {
  const { data } = await stores(t);
  let fails = true;
  const send = async () => {
    if (fails) throw Error("synthetic");
  };
  const s = screen("features/attending/MessageAttending.tsx", data, {
    "react-native": { Platform: { OS: "ios" }, Share: { share: send } },
    "expo-clipboard": { setStringAsync: send },
  });
  const c = page("p1", "G-AAAA2", false, DAY);
  const draw = () => s.draw("MessageAttending", { c, staff: [] });
  press(draw(), draw().find((n) => /^Message to /.test(n.props.title ?? ""))!.props.title);
  for (const how of ["Copy", "Share"]) {
    await press(draw(), how);
    assert.deepEqual(notices(draw()), ["error: That did not work. Try again."], how);
  }
  fails = false;
  await press(draw(), "Copy");
  assert.deepEqual(notices(draw()), ["note: Copied."]);
  const field = draw().find((n) => n.props.label === "Message")!.props;
  field.onChange(`${field.value}\nJohn Zebra in OR 7`);
  await press(draw(), "Copy");
  assert.match(notices(draw()).join(), /^caution: Taken out: /);
});

test("S-872: a new sign-in code that was refused is an error; Signed in is a note, also after it", async (t) => {
  const { data } = await stores(t);
  let refuses = false;
  const user = { id: "synthetic" };
  const auth = {
    signInWithOtp: async () => (refuses ? { error: { message: "synthetic", status: 500 } } : { error: null }),
    verifyOtp: async () => ({ data: { user }, error: null }),
  };
  const s = screen("app/account.tsx", data, {
    "services/supabase": { supabase: () => ({ auth, from: () => ({ upsert: async () => ({ error: null }) }) }), keychain: () => null },
    "features/useAccount": { useAccount: () => ({ email: null, loaded: true }) },
  });
  s.draw().find((n) => n.props.label === "Email address")!.props.onChange("resident@example.com");
  await press(s.draw(), "Email me a code");
  assert.deepEqual(notices(s.draw()), []);
  refuses = true;
  s.draw().find((n) => /^Send a new code/.test(n.props.title ?? ""))!.props.onPress();
  await settle();
  const [said, ...more] = notices(s.draw());
  assert.match(said, /^error: \S/);
  assert.deepEqual(more, []);
  s.draw().find((n) => n.props.label === "Code from the email")!.props.onChange("123456");
  await press(s.draw(), "Sign in");
  assert.deepEqual(notices(s.draw()), ["note: Signed in."]);
});

test("S-872: a refused new code leaves the page once a code is sent, or another address is chosen", async (t) => {
  const { data } = await stores(t);
  for (const next of ["sent", "another address"])
    await t.test(next, async () => {
      let refuses = false;
      const auth = { signInWithOtp: async () => (refuses ? { error: { message: "synthetic", status: 500 } } : { error: null }) };
      const s = screen("app/account.tsx", data, {
        "services/supabase": { supabase: () => ({ auth }), keychain: () => null },
        "features/useAccount": { useAccount: () => ({ email: null, loaded: true }) },
      });
      const again = async () => {
        s.draw().find((n) => /^Send a new code/.test(n.props.title ?? ""))!.props.onPress();
        await settle();
      };
      s.draw().find((n) => n.props.label === "Email address")!.props.onChange("resident@example.com");
      await press(s.draw(), "Email me a code");
      refuses = true;
      await again();
      assert.match(notices(s.draw()).join(), /^error: \S/, next);
      refuses = false;
      if (next === "sent") await again();
      else s.draw().find((n) => n.props.title === "Use a different address")!.props.onPress();
      const page = s.draw();
      assert.deepEqual(notices(page), [], next);
      assert.equal(page.some((n) => n.props.label === "Email address"), next !== "sent", "the step it leads to");
    });
});

test("S-872: the Sunday reminder: refused by the phone's storage an error, kept away by its Settings a caution, on a note", async (t) => {
  const { data, raw } = await stores(t);
  let granted = false;
  const s = screen(
    "features/FilingReminder.tsx",
    data,
    {
      "features/case/undoDelete": undoDelete,
      "expo-notifications": {
        setNotificationHandler: () => {},
        SchedulableTriggerInputTypes: {},
        requestPermissionsAsync: async () => ({ granted }),
        getPermissionsAsync: async () => ({ granted }),
      },
    },
    true,
  );
  t.after(s.close);
  const draw = async () => {
    s.draw("WeeklyReminderOptIn");
    await settle();
    return s.draw("WeeklyReminderOptIn");
  };
  const tap = async (title: string) => {
    press(await draw(), title);
    await settle();
    return notices(await draw());
  };
  assert.deepEqual(notices(await draw()), []);
  assert.deepEqual(await tap("Remind me on Sundays"), ["caution: Notifications for Gas are off. You can turn them on in the phone's Settings."]);
  granted = true;
  raw.refuse = () => true;
  assert.deepEqual(await tap("Remind me on Sundays"), [`error: ${NOT_SAVED}`]);
  raw.refuse = () => false;
  assert.deepEqual(await tap("Remind me on Sundays"), ["note: Gas will remind you on Sundays at 6 pm when cases are waiting."]);
  raw.refuse = () => true;
  assert.deepEqual(await tap("Turn off the Sunday reminder"), [`error: ${NOT_SAVED}`]);
});

test("S-872: the Sunday reminder is on and the phone lets none through: a caution", async (t) => {
  const { data } = await stores(t);
  await data.filingReminderStore.update((x) => ({ ...x, weekly: true }));
  const s = screen(
    "features/FilingReminder.tsx",
    data,
    { "features/case/undoDelete": undoDelete, "expo-notifications": { setNotificationHandler: () => {}, getPermissionsAsync: async () => ({ granted: false }) } },
    true,
  );
  t.after(s.close);
  s.draw("WeeklyReminderOptIn");
  await settle();
  assert.deepEqual(notices(s.draw("WeeklyReminderOptIn")), [
    "caution: The Sunday reminder is on but can't reach you. Allow notifications for Gas in the phone's Settings.",
  ]);
});

/** The Data page of a phone with nothing on it, and what it says after a file is restored. */
async function dataPage(t: TestContext) {
  const { data } = await stores(t);
  const files: Record<string, string> = {};
  const about = screen("app/(tabs)/today/about.tsx", data, {
    ...day,
    "services/export": { exportText: async (name: string, text: string) => ((files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text), true) },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
  });
  const last = () => notices(about.draw()).at(-1)!;
  return {
    data,
    files,
    last,
    tap: (title: string) => press(about.draw(), title),
    restore: async (text: string) => {
      about.draw().find((n) => n.props.label === "Backup JSON")!.props.onChange(text);
      await press(about.draw(), "Check and restore");
      return last();
    },
  };
}

test("S-872: a restore that leaves cases to look for on ACGME is a caution; one that leaves nothing to do is a note", async (t) => {
  const a = await dataPage(t);
  await a.data.acgmeCaseStore.update(() => [row("G-AAAA2")]);
  await a.data.workspaceStore.update(() => [page("p1", "G-AAAA2", true, DAY)]);
  await a.tap("Back up Gas");
  await a.tap("Export plans and checklists (JSON)");
  const [full, plans] = [a.files["gas-backup.json"], a.files["gas-plans-and-checklists.json"]];
  assert.match(await a.restore(full), /^note: Case log: added 0, already here 1\./, "everything is here already");

  const b = await dataPage(t);
  assert.match(await b.restore(full), /^caution: .*\b1 to check on your ACGME list before filing\.$/);
  await b.tap("Save local notes");
  assert.equal(b.last(), "note: Local notes saved.", "the next message has its own tone");
  assert.match(await b.restore(full), /^note: /, "and so has the same file again");

  const c = await dataPage(t);
  assert.match(await c.restore(plans), /^caution: .*\b1 logged before: restore your case log backup too\./);
});

test("S-872: Wrap up: cases to check on the ACGME list first are a caution; logged and ready is a note", async (t) => {
  for (const held of [true, false]) {
    const { data } = await stores(t);
    await data.workspaceStore.update(() => [page("p1", "G-AAAA2", false, DAY)]);
    if (held) await data.filingStore.update(() => ({ "G-AAAA2": { status: "held", heldAt: NOW.toISOString(), from: "restore" } }));
    const s = screen("features/log/WrapUp.tsx", data, {
      ...day,
      "features/log/logBatch": logBatch,
      "features/log/WrapUpRow": DRAWN,
      "content/shell": { nativeSheetOn: () => false },
      "features/log/wrapUpModel": wrapUpModel,
      "features/log/wrapUpValues": wrapUpValues,
      "features/log/wrapUpWrite": wrapUpWrite,
      "features/case/undoDelete": undoDelete,
      "features/log/IncludeValues": { withValues: (values: unknown) => values },
      "expo-router": { useIsFocused: () => true, useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}), useNavigation: () => ({ setParams: () => {} }) },
    });
    const draw = () => s.draw("WrapUp");
    draw().find((n) => n.props.title === "Wrap up")!.props.onPress();
    draw().find((n) => n.type === "Check")!.props.onPress();
    await press(draw(), draw().find((n) => n.type === "AsyncButton" || /^Log \d/.test(n.props.title ?? ""))!.props.title);
    await settle();
    const [said] = notices(draw());
    // C3.6d (S-888, 93), table procedure: was "them" for the one case logged.
    if (held) assert.match(said, /^caution: Logged 1\. Check it on your ACGME list first\./);
    else assert.match(said, /^note: Logged 1\. File it from Ready to file\./);
  }
});

test("S-872: an imported checklist with lines left out is a caution, as one with identifiers removed is; a whole one is a note", async (t) => {
  const { data } = await stores(t);
  const s = screen("app/my-checklists/index.tsx", data, { ...day, "features/AppLock": unlocked, "expo-router": { useRouter: () => ({}), useLocalSearchParams: () => ({}) } });
  const bring = async (lines: string[]) => {
    s.draw().find((n) => n.props.label === "Checklist text")!.props.onChange(lines.join("\n"));
    await press(s.draw(), "Import");
    return notices(s.draw()).at(-1)!;
  };
  const items = (n: number) => Array.from({ length: n }, (_, i) => `Check item ${"abcdefghij"[i % 10]}${"abcdefghijklmnopqrstuvwxyz"[Math.floor(i / 10)]}`);
  assert.match(await bring(items(203)), /^caution: Imported .* Only the first 200 items were kept; 3 more lines were left out\.$/);
  assert.match(await bring(items(3)), /^note: Imported .* with 3 items\.$/, "the next import has its own tone");
});
