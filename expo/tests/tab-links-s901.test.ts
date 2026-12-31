/**
 * S-901: a button of Today that opens another tab with something to do works at every press, also when its first press is what
 * first shows that tab. The router's setParams then still goes to the page before (here it does nothing); the page's own does not.
 */
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { useContext, useEffect } from "react";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores } from "./helpers/screen";
import { Address, underReact } from "./helpers/underReact";

type Page = Awaited<ReturnType<typeof underReact>>;
type Link = Record<string, string | undefined>;
const stores = async (t: TestContext) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
};

/** expo-router for a page whose address is `address` and changes only by the page's own navigation. */
function own(page: () => Page) {
  const asked: Link[] = [];
  const navigation = { setParams: (to: Link) => void (asked.push(to), page().link(to)) };
  return { asked, router: { useNavigation: () => navigation, useFocusEffect: (f: () => void) => useEffect(f, [f]) } };
}

test("S-901: Today's search bar gives Library's field the focus at each press", async (t) => {
  let focused = 0;
  const { asked, router } = own(() => p);
  const p: Page = await underReact(t, "features/Discovery.tsx", await stores(t), (m) => m.default, {
    "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private" },
    "features/today/todayView": { todayFavorites: () => ({ shown: [] }) },
    "expo-router": router,
  });
  p.part("TextInput").ref.current = { focus: () => void focused++ };
  for (let press = 1; press <= 3; press++) {
    await p.link({ focus: "1" });
    assert.deepEqual([focused, asked.length], [press, press], `press ${press}`);
    await p.redraw();
    assert.equal(focused, press, "once for each");
  }
  await p.close();
});

test("S-901: Repeat last and a case to correct each open the confirm sheet at every press", async (t) => {
  const data = await stores(t);
  const last = row("s901", "2026-12-20");
  const begun: string[] = [];
  let draft: object | null = null;
  const { asked, router } = own(() => p);
  const none = { data: {}, loaded: true, error: null };
  const p: Page = await underReact(t, "features/log/useQuickLogArrival.ts", data, (m) => function Log() {
    m.useQuickLogArrival(
      useContext(Address),
      { cases: [last], given: [last], loaded: true, pagesLoaded: true, error: null, own: { ...none, data: [] }, filing: none },
      { draft, writing: { current: false }, begin: (c: { caseId: string }) => begun.push(c.caseId === last.caseId ? "that case" : "a copy"), setEditing() {}, setSaved() {} },
    );
    return null;
  }, { "expo-router": router });
  for (const [press, link] of [{ repeat: "last" }, { repeat: "last" }, { repeat: last.caseId }, { edit: last.caseId }, { edit: last.caseId }].entries()) {
    await p.link(link);
    await p.redraw();
    assert.deepEqual([begun.length, asked.length], [press + 1, press + 1], JSON.stringify(link));
  }
  assert.deepEqual(begun, ["a copy", "a copy", "a copy", "that case", "that case"]);
  // One being typed is never replaced, and the address is free for the next press.
  draft = {};
  await p.link({ repeat: "last" });
  draft = null;
  await p.link({ repeat: "last" });
  assert.deepEqual([begun.length, asked.length], [6, 7]);
  await p.close();
});
