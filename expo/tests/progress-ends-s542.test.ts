/**
 * S-542, S-544, S-545, S-547, S-530: when intracerebral is behind and the words for it, its bar, why the year can hold more
 * cases than the minimums count, the Cases and Progress labels at the largest text, and Next on the number pad. The app's
 * own functions, screens and stores; synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { majorityShort, majorityWords, openOwed, paceRows, type RequirementRow, type Residency, withoutPace } from "../content/acgme/pace";
import { startingTotals } from "../content/acgme/startingTotals";
import { type CaseRecord, requirements } from "../content/cases";
import { textWidthEstimate } from "../content/toolLive";
import * as todayView from "../features/today/todayView";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, progressScreen, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-23";
const LAST_YEAR: Residency = { start: "2024-07-01", years: 3 };
type Data = ReturnType<typeof appStores>["data"];
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const words = (tree: Tree) => tree.filter((x) => x.type === "Txt" || x.type === "Notice").map((x) => textIn(x).replace(/\s+/g, " ").trim());
const LETTERS = "23456789ABCDEFGHJKLM";
const brains = (n: number, open: number) =>
  Array.from({ length: n }, (_, i) =>
    row(`G-${LETTERS[Math.floor(i / 20)]}${LETTERS[i % 20]}222`, "2026-10-01", {
      category: i < open ? "Intracerebral, open vascular" : "Intracerebral, endovascular",
    } as Partial<AcgmeCase>),
  );
/** Enough of everything but intracerebral, as ACGME's own numbers, so only the intracerebral cases decide. */
const others = Object.fromEntries(requirements.filter(([id]) => id !== "brain").map(([, , min, ruleId]) => [ruleId, min]));
const typed = (counts: Record<string, number>) => startingTotals("2026-09-01", counts, new Date(2026, 8, 1, 18), null);

async function app(t: TestContext, log: AcgmeCase[], residency: Residency | null = LAST_YEAR) {
  t.mock.reset();
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 23, 12) });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => log);
  await data.startingTotalsStore.update(() => typed(others));
  if (residency) await data.preferencesStore.update((p) => ({ ...p, residencyStart: residency.start, residencyYears: String(residency.years) as "3" | "4" }));
  return { data, progress: progressScreen(data) };
}
const weekly = (data: Data) => screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => TODAY } }).draw();
const ring = (data: Data) =>
  textIn(
    screen("app/(tabs)/today/index.tsx", data, {
      "features/today/todayView": todayView,
      "features/AppLock": { useLock: () => ({ locked: false }) },
      "features/QuickLog": { localDate: () => TODAY, summary: () => "" },
    })
      .draw()
      .filter((x) => x.type === "ChartValue"),
  );
/** The line under a minimum's bar, and the bar. */
const card = (tree: Tree, title: string) => {
  const parts = [tree.find((n) => n.type === "Card" && [n.props.children].flat().some((x: any) => x?.type === "Progress" && x.props.label === title))!.props.children].flat();
  return { bar: parts.find((x: any) => x?.type === "Progress").props, lines: parts.filter((x: any) => x?.type === "Txt").map(textIn) as string[] };
};
const BRAIN = "Intracerebral procedures";
const EVERY = "Every minimum is on pace or met.";

test("S-542: for every split, too few are open exactly when the cases up to the 20th cannot make 20 with an open majority, and the number owed is the least that does", () => {
  for (let completed = 0; completed <= 60; completed++)
    for (let open = 0; open <= completed; open++) {
      const r = { completed, open };
      // PR 4.4.c.6.a: "care for 20 patients, the majority of which must involve an open cranium": 20 of them with 11 open.
      const enough = (o: number) => Math.min(o, 20) + Math.min(completed - open, 20) >= 20 && o > 10;
      const lost = !enough(open + Math.max(0, 20 - completed));
      assert.equal(majorityShort(r), lost, `${open} of ${completed}`);
      let least = 0;
      if (lost) while (!enough(open + least)) least++;
      assert.equal(openOwed(r), least, `${open} of ${completed}`);
      if (!lost) continue;
      assert.equal(majorityWords(r), `${open} open of ${completed}; a majority of 20 needs ${least} more open`);
      // With imports that do not say, it is the most it can take.
      for (let unclassified = 1; unclassified <= completed - open; unclassified++) {
        assert.equal(majorityWords({ ...r, unclassified }), `${open} open of ${completed}, ${unclassified} unclassified; a majority of 20 needs up to ${least} more open`);
        assert.ok(openOwed({ completed, open: open + unclassified }) <= least);
      }
    }
  assert.equal(majorityShort({ completed: 30 }), false, "a number from ACGME does not say");
  assert.equal(openOwed({ completed: 30 }), 0);
});

test("S-542: 18 cases with none open are behind on Progress, Today and the weekly review, though 18 of 20 is on pace", async (t) => {
  for (const [n, open, short] of [
    [18, 0, "0 open of 18; a majority of 20 needs 11 more open"],
    [18, 5, "5 open of 18; a majority of 20 needs 6 more open"],
    [18, 8, "8 open of 18; a majority of 20 needs 3 more open"],
    [18, 9, null],
    [18, 18, null],
  ] as const) {
    const { data, progress } = await app(t, brains(n, open));
    const said = words(progress.folded());
    assert.ok(said.includes("14 of 15") && said.includes(short ? "1 behind" : "1 on pace"), said.join("\n"));
    assert.equal(said.includes("Behind · 1"), !!short);
    assert.equal(said.includes(`Furthest behind: ${BRAIN}.`), !!short);
    const { lines } = card(progress.folded(), BRAIN);
    assert.match(lines[0], short ? new RegExp(`^${short} · this year ${n} · ACGME PR `) : /^On pace \(expected \d+ by today\) · /);
    const week = words(weekly(data));
    assert.equal(week.includes(EVERY), !short, week.join("\n"));
    assert.equal(week.includes(`${BRAIN}: ${short}.`), !!short, week.join("\n"));
    assert.match(ring(data), short ? /93%/ : /100%/);
    // With no residency start it is not met yet, and says the same.
    const bare = await app(t, brains(n, open), null);
    assert.match(card(bare.progress.folded(), BRAIN).lines[0], short ? new RegExp(`^${short} · this year ${n}`) : new RegExp(`^this year ${n} · `));
  }
});

test("S-542: a target of the resident's own changes neither the rule nor the number", async (t) => {
  const { data, progress } = await app(t, brains(22, 5));
  await data.targetStore.update(() => ({ intracerebral: 24 }));
  assert.match(card(progress.folded(), BRAIN).lines[0], /^5 open of 22; a majority of 20 needs 6 more open · /);
  // Behind its number too: both are said, and the rate is for the larger need: the 8 up to 30, not the 6 open ones.
  for (const [target, need] of [
    [30, 8],
    [45, 23],
  ] as const) {
    await data.targetStore.update(() => ({ intracerebral: target }));
    const line = card(progress.folded(), BRAIN).lines[0];
    assert.match(line, /^Behind your target by \d+ \(expected \d+ by today\) · 5 open of 22; a majority of 20 needs 6 more open · forecast \d+ at this rate · /);
    const [paced] = paceRows([{ id: "brain", ruleId: "intracerebral", title: BRAIN, minimum: target, completed: 22, open: 5 }], LAST_YEAR, TODAY);
    // From 23 Dec 2026 to 1 Jul 2027 is 190 days, 6.24 months.
    assert.equal(paced.perMonth, Math.ceil((need / (190 / 30.44)) * 10) / 10);
    // S-392: the number is the resident's own, and the line says so.
    assert.ok(line.includes(` · ${paced.perMonth} a month to reach your target · `), line);
    assert.ok(words(weekly(data)).some((x) => x.includes(`${paced.perMonth} a month`)), words(weekly(data)).join("\n"));
  }
});

test("S-542: with a number from ACGME nothing is said of how many were open", async (t) => {
  const { data, progress } = await app(t, brains(12, 0));
  await data.startingTotalsStore.update(() => typed({ ...others, intracerebral: 18 }));
  const { bar, lines } = card(progress.folded(), BRAIN);
  assert.deepEqual([bar.value, bar.start, bar.owed], [30, 18, 0]);
  assert.match(lines[1], /check on ACGME how many were open: a majority of 20 is 11/);
  assert.equal(words(progress.folded()).some((x) => /more open|a majority of 20 needs/.test(x)), false);
  assert.ok(words(progress.folded()).includes("Not known · 1"));
  assert.ok(words(weekly(data)).some((x) => x.startsWith("No minimum is known to be behind.")));
});

/** Older cases that carry the intracerebral credit and do not say whether they were open. */
const unsaid = (n: number) =>
  Array.from({ length: n }, (_, i): CaseRecord => ({ id: `o${i}`, month: "2026-09", ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["general"], credits: ["brain"], note: "" }));

test("S-542: older cases that do not say open or closed leave it not known on the three screens, for as long as they could be enough", async (t) => {
  for (const [open, closed, unclassified, known, line] of [
    [8, 0, 12, false, "8 open of 20, 12 unclassified; a majority of 20 needs up to 3 more open"],
    // If the one was open only 9 were not, and 20 can still be enough.
    [7, 9, 1, false, "7 open of 17, 1 unclassified; a majority of 20 needs up to 4 more open"],
    [6, 4, 8, false, "6 open of 18, 8 unclassified; a majority of 20 needs up to 5 more open"],
    [7, 10, 1, true, "7 open of 18, 1 unclassified; a majority of 20 needs up to 4 more open"],
    [8, 10, 2, true, "8 open of 20, 2 unclassified; a majority of 20 needs up to 3 more open"],
  ] as const) {
    const n = open + closed + unclassified;
    const split = `${open}, ${closed}, ${unclassified}`;
    const { data, progress } = await app(t, brains(open + closed, open));
    await data.caseStore.update(() => unsaid(unclassified));
    const said = words(progress.folded());
    assert.deepEqual([said.includes("Behind · 1"), said.includes("Not known · 1")], [known, !known], split);
    const { bar, lines } = card(progress.folded(), BRAIN);
    assert.ok(lines[0].startsWith(`${line} · `), lines[0]);
    const spoken = screen("components/ui/clinical.tsx", data).draw("Progress", bar).find((x) => x.props.accessibilityRole === "progressbar")!.props["aria-valuetext"];
    assert.equal(spoken, `${n} of 20, ${known ? "not met" : "not known"}`, split);
    assert.match(ring(data), known ? /93%/ : /100%/, split);
    const week = words(weekly(data));
    assert.ok(week.includes(`${BRAIN}: ${line}.`), week.join("\n"));
    assert.equal(week.includes(EVERY), false);
    // With no residency start, fewer than 20 are not met yet, whatever the older ones were.
    const bare = await app(t, brains(open + closed, open), null);
    await bare.data.caseStore.update(() => unsaid(unclassified));
    const plain = words(bare.progress.folded());
    assert.equal(plain.includes("Not known · 1"), n >= 20 && !known, split);
    assert.equal(plain.includes("Not met yet · 1"), n < 20 || known, split);
    assert.ok(card(bare.progress.folded(), BRAIN).lines[0].startsWith(`${line} · `), split);
  }
});

test("S-542: the weekly review says how many open ones it takes when the number is behind too, once", async (t) => {
  for (const [n, open, target, line] of [
    [10, 0, null, "0 open of 10; a majority of 20 needs 11 more open"],
    [22, 5, 45, "5 open of 22; a majority of 20 needs 6 more open"],
    // Behind its number only: 9 not open can still be enough.
    [9, 0, null, null],
    [12, 7, null, null],
  ] as const) {
    const { data, progress } = await app(t, brains(n, open));
    if (target) await data.targetStore.update(() => ({ intracerebral: target }));
    const drawn = weekly(data);
    assert.ok(drawn.some((x) => x.type === "BehindRow" || (x.props.accessibilityLabel ?? "").startsWith(`${BRAIN}, `)), `${open} of ${n}`);
    const of = words(drawn).filter((x) => /more open/.test(x));
    assert.deepEqual(of, line ? [`${BRAIN}: ${line}.`] : []);
    assert.equal(card(progress.folded(), BRAIN).lines[0].includes(line ?? "more open"), !!line);
  }
});

test("S-542: generated rows: behind, short, not known, on pace and met each say only what is known of the open cases", () => {
  const seen: Record<string, number> = {};
  for (let completed = 0; completed <= 40; completed++)
    for (let open = 0; open <= completed; open++)
      for (let unclassified = 0; unclassified <= completed - open; unclassified++)
        for (const minimum of [20, 30]) {
          const r: RequirementRow = { id: "brain", ruleId: "intracerebral", title: BRAIN, minimum, completed, open, unclassified };
          // Whether 20 cases, or those there are, can still have an open majority: with none of the unsaid open, and with all.
          const can = (o: number) => o + Math.max(0, 20 - completed) >= 11;
          const [least, most] = [can(open), can(open + unclassified)];
          for (const today of ["2024-08-01", "2025-12-01", TODAY, "2027-06-30", null]) {
            const [paced] = today ? paceRows([r], LAST_YEAR, today) : [];
            const status = paced?.status ?? withoutPace([r])[0].status;
            const where = `${open} open, ${unclassified} unsaid of ${completed}, ${minimum}, ${today}: ${status}`;
            const few = !!paced && completed < paced.expected;
            const want = completed >= minimum && least ? "met"
              : few ? "behind"
              : !most ? "majority short"
              : today ? (least ? "on pace" : "unsure")
              : completed >= minimum ? "unsure" : "not met";
            assert.equal(status, want, where);
            seen[status] = (seen[status] ?? 0) + 1;
          }
        }
  for (const status of ["met", "behind", "majority short", "on pace", "unsure", "not met"]) assert.ok(seen[status] > 100, `${status}: ${seen[status]}`);
});

test("S-542: 20 with 11 open stay met when endovascular cases follow, on Progress, Today and the weekly review", async (t) => {
  for (const n of [20, 22, 40]) {
    const { data, progress } = await app(t, brains(n, 11));
    const said = words(progress.folded());
    assert.ok(said.includes("15 of 15"), said.join("\n"));
    assert.ok(words(weekly(data)).includes(EVERY));
    assert.match(ring(data), /100%/);
  }
});

test("S-545: the bar of a number without its open majority is not full, is said to be not met, and every other bar is as it was", async (t) => {
  const { data, progress } = await app(t, brains(25, 5));
  const props = card(progress.folded(), BRAIN).bar;
  assert.deepEqual([props.value, props.total, props.owed], [25, 20, 6]);
  const kit = screen("components/ui/clinical.tsx", data);
  const drawn = (p: object) => {
    const tree = kit.draw("Progress", { label: BRAIN, ...p });
    const bar = tree.find((x) => x.props.accessibilityRole === "progressbar")!.props;
    return { bar, share: tree.filter((x) => x.type === "View" && typeof x.props.style?.width === "string").map((x) => parseFloat(x.props.style.width)) };
  };
  const { bar, share } = drawn(props);
  assert.deepEqual(share.map(Math.round), [Math.round((25 / 31) * 100)]);
  assert.equal(bar["aria-valuetext"], "25 of 20, not met");
  assert.deepEqual([bar["aria-valuenow"], bar["aria-valuemax"], bar.accessibilityValue], [25, 31, { min: 0, max: 31, now: 25, text: "25 of 20, not met" }]);
  // Not full at any split; full again with 11 open.
  for (let completed = 10; completed <= 60; completed++)
    for (let open = 0; open <= completed; open++) {
      const owed = openOwed({ completed, open });
      const full = drawn({ value: completed, total: 20, owed }).share[0] >= 100;
      assert.equal(full, completed >= 20 && open >= 11, `${open} of ${completed}`);
    }
  // A target above what the majority takes is still the end of the track.
  assert.deepEqual(drawn({ value: 25, total: 50, owed: 16 }).share, [50]);
  // Under "Not known" the bar is as short, and does not say "not met".
  assert.equal(drawn({ value: 20, total: 20, owed: 5, known: false }).bar["aria-valuetext"], "20 of 20, not known");
  const plain = drawn({ value: 25, total: 20 });
  assert.deepEqual([plain.share, plain.bar["aria-valuetext"], plain.bar["aria-valuenow"], plain.bar["aria-valuemax"]], [[100], "25 of 20", 20, 20]);
});

test("S-544: a year with a case that is not counted says so, beside its number", async (t) => {
  const year = (log: AcgmeCase[]) =>
    app(t, log).then(({ data, progress }) => {
      const tree = progress.folded();
      const recorded = tree.find((x) => x.type === "Panel")!.props.title;
      const props = tree.find((x) => x.type === "YearInGas")!.props;
      return { recorded, said: words(screen("features/log/YearInGas.tsx", data).draw("YearInGas", props)) };
    });
  const two = [row("G-22222", "2026-12-01"), row("G-22223", "2026-12-02")];
  const all = await year(two);
  assert.deepEqual([all.recorded, all.said[0]], ["2 recorded cases in Gas", "Jul 2026 to Jun 2027: 2 cases in Gas on 2 days."]);
  assert.equal(all.said.some((x) => /missing details/.test(x)), false);
  const one = await year([...two, row("G-22224", "2026-12-02", { site: "" })]);
  assert.deepEqual([one.recorded, one.said[0]], ["2 recorded cases in Gas", "Jul 2026 to Jun 2027: 3 cases in Gas on 2 days."]);
  assert.equal(one.said[1], "1 is missing details, so it does not count toward the minimums.");
  const more = await year([...two, row("G-22224", "2026-12-02", { site: "" }), row("G-22225", "2026-12-03", { attending: "" }), row("G-22226", "2025-12-03", { site: "" })]);
  assert.equal(more.said[1], "2 are missing details, so they do not count toward the minimums.", "last year's is not in this one");
});

test("S-547: at the largest text the Cases and Progress labels fit their track with 8 pt on each side", (t) => {
  const { data } = appStores(t, new Disk());
  const phone = (fontScale: number) => ({ "react-native": new Proxy({ Platform: { OS: "ios" }, useWindowDimensions: () => ({ width: 375, height: 667, fontScale }) } as Record<string, unknown>, { get: (o, k) => (typeof k === "string" && k in o ? o[k] : k) }) });
  const props = { label: "Show", options: ["cases", "progress"], value: "progress", onChange: () => {}, display: (k: string) => (k === "cases" ? "Cases" : "Progress") };
  const labels = (fontScale: number, width?: number) => {
    const s = screen("components/ui/Segmented.tsx", data, { "components/ui/Txt": { capAt: (cap?: number) => ({ maxFontSizeMultiplier: cap }), largeContent: () => ({}) }, ...phone(fontScale) });
    if (width) s.draw("Segmented", props).find((x) => x.props.accessibilityRole === "tablist")!.props.onLayout({ nativeEvent: { layout: { width } } });
    return s.draw("Segmented", props).filter((x) => x.type === "Text").map((x) => ({ text: textIn(x), size: x.props.style.fontSize * Math.min(fontScale, x.props.maxFontSizeMultiplier) }));
  };
  for (const width of [180, 236, 335]) {
    const drawn = labels(3.571, width);
    assert.deepEqual(drawn.map((l) => l.text), ["Cases", "Progress"]);
    assert.equal(drawn[0].size, drawn[1].size);
    for (const { text, size } of drawn) assert.ok(textWidthEstimate(text, size) <= width - 8 - 16, `${text} at ${width}`);
  }
  // Up to twice the size nothing changes on the smallest phone.
  for (const scale of [1, 1.353, 2]) assert.deepEqual(labels(scale, 236).map((l) => l.size), [16 * scale, 16 * scale]);
});

/** A page whose fields have a place, for the DOM calls Next makes. `keyboard`: where its top edge is. */
function phonePage(keyboard: number) {
  const did: string[] = [];
  const place = { offset: 0, view: { top: 100, bottom: 700 } };
  const at = new Map<object, { order: number; top: number; height: number; label: string }>();
  const box = (top: number, bottom: number) => ({ top, bottom });
  const node = (of: () => { top: number; bottom: number }, more = {}) => ({ getBoundingClientRect: of, ...more });
  const view = node(() => box(place.view.top, place.view.bottom), {
    getInnerViewRef: () => node(() => box(place.view.top - place.offset, 5000)),
    scrollTo: ({ y, animated }: { y: number; animated: boolean }) => {
      place.offset = y;
      did.push(`scroll ${animated ? "slowly" : "at once"}`);
    },
  });
  /** Gives every input, and the field around it, its place, as a layout does. */
  const lay = (tree: Tree) => {
    tree.find((n) => n.type === "ScrollView" && n.props.ref)!.props.ref.current = view;
    const fields = tree.filter((n) => n.type === "TextInput");
    fields.forEach((n, i) => {
      const input = (n.props.ref.current ??= {
        focus: () => did.push(`focus ${at.get(input)!.label}`),
        compareDocumentPosition: (other: object) => (at.get(other)!.order > at.get(input)!.order ? 4 : 2),
      });
      at.set(input, { order: i, top: i * 100, height: 80, label: n.props.accessibilityLabel });
      const around = tree.find((x) => x.type === "View" && x.props.ref && [x.props.children].flat(3).some((c: any) => c?.props?.ref === n.props.ref));
      assert.ok(around, "the field is measured with its label");
      around!.props.ref.current = node(() => {
        const { top, height } = at.get(input)!;
        return box(place.view.top - place.offset + top, place.view.top - place.offset + top + height);
      });
    });
    return fields;
  };
  const native = new Proxy(
    {
      AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
      Platform: { OS: "ios", select: (o: any) => o.ios ?? o.default },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }),
      Keyboard: { metrics: () => ({ screenY: keyboard }), dismiss: () => did.push("dismiss"), addListener: () => ({ remove: () => {} }) },
      AccessibilityInfo: { announceForAccessibility: () => {}, isReduceMotionEnabled: async () => false, addEventListener: () => ({ remove: () => {} }) },
    } as Record<string, unknown>,
    { get: (o, k) => (typeof k === "string" && k in o ? o[k] : k) },
  );
  return { did, place, lay, native };
}
const FIELDS = { "components/ui/Field": DRAWN, "components/ui/AdaptiveSlider": DRAWN, "features/KeyboardDone": DRAWN, "features/NumberFields": DRAWN, "features/V1Scroll": DRAWN };
const PHONE = {
  "components/ui/useReducedMotion": { useReducedMotion: () => false },
  "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
};
/** The bar over the number pad for the field with this spoken name: its buttons, in order. */
const barOf = (tree: Tree, label: string) => {
  const id = tree.find((n) => n.type === "TextInput" && n.props.accessibilityLabel === label)!.props.inputAccessoryViewID;
  const bar = tree.findIndex((n) => n.type === "InputAccessoryView" && n.props.nativeID === id);
  assert.ok(bar >= 0, label);
  const end = tree.findIndex((n, i) => i > bar && n.type === "InputAccessoryView");
  return tree.slice(bar, end < 0 ? undefined : end).filter((n) => n.type === "Button" && ["Next", "Done"].includes(n.props.title)).map((n) => n.props);
};
const titles = (tree: Tree, label: string) => barOf(tree, label).map((b) => b.title);

test("S-530: on the totals sheet Next goes from each number to the one after it, in view above the pad; the last has only Done", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const phone = phonePage(420);
  const sheet = screen("features/log/StartingTotalsSheet.tsx", data, {
    ...FIELDS, ...PHONE, "react-native": phone.native, "features/CaseEditorSheet": DRAWN, "components/ui": DRAWN,
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "expo-router": { useNavigation: () => ({ setOptions: () => {} }), usePreventRemove: () => () => {}, useIsFocused: () => true, useRouter: () => ({ canGoBack: () => true }) },
    "content/shell": { nativeSheetOn: () => false },
  }, true);
  press(sheet.draw("StartingTotalsEntry"), "Start from your ACGME totals");
  const draw = () => {
    const tree = sheet.draw("StartingTotalsEntry");
    phone.lay(tree);
    return tree;
  };
  draw();
  const names = requirements.map(([, title, min]) => `${title} (minimum ${min})`);
  const tree = draw();
  assert.deepEqual(names.map((n) => titles(tree, n).join()), names.map((_, i) => (i < 14 ? "Next,Done" : "Done")));
  // The day above them is typed on the full keyboard, which has a Return key.
  assert.equal(tree.filter((n) => n.type === "InputAccessoryView").length, 15);
  // S-648: React Native leaves the bar's empty holder over the field, so each is in a box that takes no touch.
  assert.equal(tree.filter((n) => n.type === "View" && n.props.pointerEvents === "none" && n.props.children?.type === "InputAccessoryView").length, 15);
  assert.equal(barOf(tree, names[0])[0].hint, "Goes to the next number field.");
  names.slice(0, 14).forEach((name, i) => {
    phone.did.length = 0;
    barOf(draw(), name)[0].onPress();
    assert.equal(phone.did[0], `focus ${names[i + 1]}`);
    // Field i + 1 is the (i + 2)th of the sheet, 100 pt apart and 80 high: whole between the bar and the pad.
    const top = 100 - phone.place.offset + (i + 2) * 100;
    assert.ok(top >= 108 && top + 80 <= 412, `${names[i + 1]} at ${top}`);
  });
  phone.did.length = 0;
  barOf(draw(), names[14])[0].onPress();
  assert.deepEqual(phone.did, ["dismiss"]);
});

test("S-530: on a calculator page Next skips what is not a number, keeps up with fields that come and go, and is never on a lone field", (t) => {
  const { data } = appStores(t, new Disk());
  const phone = phonePage(300);
  let fields: { label: string; keyboard?: string }[] = [];
  const page = screen("components/ui/index.tsx", data, {
    ...FIELDS, ...PHONE, "react-native": phone.native,
    "expo-router": { useNavigation: () => ({ getState: () => undefined, isFocused: () => true, setOptions: () => {} }), usePathname: () => "/tool/x", useRoute: () => ({ key: "x" }), useRouter: () => ({}) },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
  }, true);
  const draw = () => {
    const { Field } = page.module;
    const children = fields.map((f) => ({ type: Field, key: f.label, props: { value: "", onChange: () => {}, ...f } }));
    const tree = page.draw("Screen", { title: "A calculator", back: true, children });
    phone.lay(tree);
    return tree;
  };
  const settled = () => (draw(), draw());
  const n = (label: string) => ({ label, keyboard: "decimal-pad" });
  fields = [n("Weight")];
  assert.deepEqual(titles(settled(), "Weight"), ["Done"]);
  fields = [n("Weight"), { label: "Note" }, n("Age")];
  const tree = settled();
  assert.deepEqual([titles(tree, "Weight"), titles(tree, "Age")], [["Next", "Done"], ["Done"]]);
  barOf(tree, "Weight")[0].onPress();
  assert.equal(phone.did[0], "focus Age");
  // One that comes later in time and earlier on the page is the next one.
  fields = [n("Weight"), n("Height"), n("Age")];
  const three = settled();
  phone.did.length = 0;
  barOf(three, "Weight")[0].onPress();
  assert.equal(phone.did[0], "focus Height");
  // The last one goes: the one before it is the last now.
  fields = [n("Weight"), n("Height")];
  const two = settled();
  assert.deepEqual([titles(two, "Weight"), titles(two, "Height")], [["Next", "Done"], ["Done"]]);
  // Already in view: the page stays where it is.
  phone.place.offset = 0;
  phone.did.length = 0;
  barOf(two, "Weight")[0].onPress();
  assert.deepEqual(phone.did, ["focus Height"]);
});

test("S-530: the v1.0.0 calculators' typed values have Next too, each page and tab its own", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.preferencesStore.update((p) => ({ ...p, sliderEntry: "keypad" as const }));
  const phone = phonePage(420);
  const palette: any = new Proxy({}, { get: () => "#000" });
  const styles: any = new Proxy({}, { get: () => ({}) });
  const open = (file: string) => {
    const s = screen(file, data, {
      ...FIELDS, ...PHONE, "react-native": phone.native,
      "features/V1Frame": { V1Title: "V1Title", V1Text: "Text", useTitleOnScroll: () => ({}) },
      "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: palette, styles }) },
      "components/ui/clinical": { gridStacked: () => false },
      "expo-router": { useLocalSearchParams: () => ({}) },
    }, true);
    const draw = () => {
      const tree = s.draw();
      phone.lay(tree);
      return tree;
    };
    return () => (draw(), draw());
  };
  const bars = (tree: Tree) => tree.filter((n) => n.type === "TextInput").map((n) => [n.props.accessibilityLabel, titles(tree, n.props.accessibilityLabel).join()]);
  const child = open("app/appstore/pediatric.tsx");
  assert.deepEqual(bars(child()), [["Age (yr)", "Next,Done"], ["Weight (kg)", "Done"]]);
  barOf(child(), "Age (yr)")[0].onPress();
  assert.equal(phone.did[0], "focus Weight (kg)");
  const adult = open("app/appstore/calculators.tsx");
  assert.deepEqual(bars(adult()), [["Weight (kg)", "Next,Done"], ["Height (cm)", "Done"]]);
  const blood = adult().find((n) => n.type === "Pressable" && textIn(n) === "Blood");
  assert.ok(blood);
  blood.props.onPress();
  assert.deepEqual(bars(adult()).map(([, b]) => b), ["Next,Done", "Next,Done", "Next,Done", "Done"]);
});
