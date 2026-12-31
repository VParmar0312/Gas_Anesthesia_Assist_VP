/** S-570: the switch for "Ask for the attending's preferences after a case" is found by its group's name and by a search. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { asksForPreferences } from "../services/librarySearch";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";

const SWITCH = "Ask for the attending's preferences after a case";
const stores = async (t: Parameters<typeof appStores>[0]) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
};

test("S-570: the fold that holds the switch says so in its name", async (t) => {
  const page = screen("app/(tabs)/today/about.tsx", await stores(t), { "features/useAccount": { useAccount: () => ({}) }, "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} } });
  const fold = page.draw().find((n) => n.type === "Accordion" && /attending preferences/.test(n.props.title));
  assert.ok(fold, "a fold names them");
  assert.ok(JSON.stringify(fold.props.children).includes(SWITCH));
});

test("S-570: a Library search for them opens their page, from the row or the Search key, and the switch is there", async (t) => {
  const data = await stores(t);
  const went: unknown[] = [];
  const library = screen("features/Discovery.tsx", data, {
    "features/today/todayView": createRequire(__filename)("../features/today/todayView"),
    "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private" },
    "expo-router": { useRouter: () => ({ push: (to: unknown) => void went.push(to), setParams: () => {} }), useNavigation: () => ({ setParams() {} }), useLocalSearchParams: () => ({}) },
  });
  const field = () => library.draw().find((n) => n.type === "TextInput")!.props;
  const type = (q: string) => field().onChangeText(q);
  const link = () => library.draw().find((n) => n.props.onPress && /^Attending preferences/.test(textIn(n)));
  for (const q of ["attending preferences", "Attending", "prefs"]) {
    type(q);
    link()!.props.onPress();
    assert.ok(!library.draw().some((n) => n.props.title === "No matching references"), q);
    field().onSubmitEditing();
  }
  assert.deepEqual(went, Array(6).fill("/attending"));
  type("propofol");
  assert.equal(link(), undefined);

  const page = screen("app/attending/index.tsx", data, { "expo-router": { useRouter: () => ({}) } });
  const choice = () => page.draw().find((n) => n.props.label === SWITCH)!.props;
  assert.equal(choice().value, "on");
  choice().onChange("off");
  for (let i = 0; i < 100 && choice().value !== "off"; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(data.preferencesStore.snapshot().data.askPreferences, "off");
});

test("S-570: only a search for them brings the row", () => {
  for (const q of ["attending", "attending preferences", "atte", "Attending's prefs", "preferences", "prefer", "attending settings", "my attendings", "dr preferences", "what attendings prefer"]) assert.ok(asksForPreferences(q), q);
  for (const q of ["", "att", "pre", "preop", "preeclampsia", "pref lidocaine", "attention", "attending propofol", "settings", "what", "dr"]) assert.ok(!asksForPreferences(q), q);
});
