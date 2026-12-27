// S-515 (B-14b): while Gas is locked, a Library setup's list ticks but saves no list of the resident's own, favourites
// are hidden on My checklists as on Today, and the training card keeps a site half typed. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checklistFor } from "../content/caseChecklists";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";

const lockModule = (lock: { locked: boolean }) => ({
  "features/AppLock": {
    useLock: () => lock,
    Private: ({ children, fallback = { type: "UnlockCard", props: {} } }: any) => (lock.locked ? fallback : children),
  },
  "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}) },
  "services/useServiceDay": { useLocalDay: () => "2026-12-23" },
});
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const titles = (tree: Tree) => tree.map((n) => n.props.title).filter(Boolean) as string[];

test("S-515: a Library setup's list ticks while locked and offers no copy of it", async (t) => {
  const { data } = appStores(t, new Disk());
  const lock = { locked: false };
  const view = screen("features/CaseChecklist.tsx", data, lockModule(lock));
  const draw = () => view.draw("default", { list: checklistFor("setup-cabg")!, title: "CABG", mode: "quick" });
  const tick = (tree: Tree) => tree.find((n) => n.type === "Check")!.props.onPress();
  tick(draw());
  const own = (tree: Tree) => titles(tree).filter((x) => /^(Make it mine|Copy the \d+ ticked to my checklists)$/.test(x));
  assert.deepEqual(own(draw()), ["Make it mine", "Copy the 1 ticked to my checklists"]);
  lock.locked = true;
  assert.deepEqual(own(draw()), []);
  assert.doesNotMatch(draw().map(textIn).join(), /Make it mine/, "nor a sentence about a button that is not there");
  const ticked = () => draw().filter((n) => n.type === "Check" && n.props.checked).length;
  assert.equal(ticked(), 1);
  draw().filter((n) => n.type === "Check")[1].props.onPress();
  assert.equal(ticked(), 2, "it still ticks");
});

test("S-515: My checklists shows favourite setups only when unlocked", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.preferencesStore.update((p) => ({ ...p, favorites: ["setup-cabg"] }));
  const lock = { locked: false };
  const page = screen("app/my-checklists/index.tsx", data, lockModule(lock));
  // C2.7 (S-871 item 20), table procedure: was "Favourite"; Gas writes American English.
  const favourites = () => page.draw().filter((n) => n.type === "RelatedRow" || textIn(n) === "Favorite setup checklists").length;
  assert.equal(favourites(), 2, "the heading and one row");
  lock.locked = true;
  assert.equal(favourites(), 0);
});

test("S-515: the training card hides while locked and keeps the site half typed", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const lock = { locked: false };
  const card = screen("features/TrainingSetup.tsx", data, lockModule(lock));
  const draw = () => card.draw("TrainingQuestion");
  const site = () => draw().find((n) => n.props.label === "Main site (optional)");
  site()!.props.onChange("Synthetic Gen");
  lock.locked = true;
  assert.deepEqual(draw(), []);
  lock.locked = false;
  assert.equal(site()!.props.value, "Synthetic Gen");
});
