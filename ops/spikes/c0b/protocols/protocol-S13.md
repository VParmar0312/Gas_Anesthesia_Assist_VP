# Spike S13: long lists (core FlatList against FlashList)

> **Integrator's correction, 24 Dec (`check-motion.md` item 3).** `expo/app/about.tsx` is a redirect to
> `/(tabs)/today/about`, not a screen, so "Push another screen" now pushes a plain spike route, `/spike/blank`
> (section 4.1b). W4 and N6 depend on it.

Throwaway worktree **A** (HEAD, JavaScript only, today's dev client). Never merged. Synthetic case rows; the setup rows
are the app's own catalogue titles (content, not anyone's data). Decides the kit primitive `VirtualList` (craft unit
C1.1) and whether `@shopify/flash-list` joins Build A.

Code below was checked against: installed `react-native` 0.88.2 `FlatList` (props used are the documented core ones),
installed `react-native-web`'s virtualised list (`dist/vendor/react-native/VirtualizedList/index.js:787,932`: sticky
headers exist on the web; `dist/modules/createDOMProps/index.js:410`: `testID` becomes `data-testid`), installed
`expo-router` (`useLocalSearchParams`, used in `expo/app/case-plan.tsx:96`), `expo/content/caseSetupIndex.ts:8-32`
(the `CaseSetupSummary` shape and the exported array), and the **registry tarball** of `@shopify/flash-list@2.3.3`
(not installed today): `src/index.ts`, `src/FlashListProps.ts:55-56,262,424-466`, `src/FlashListRef.ts:96`. Nothing
here was run.

## 1. Question

With 1,000 case rows under month headers, and the 457 setups under their section headers, both with sticky headers
and rows of uneven height: which list keeps mounted rows at or under 40 (the plan's guard, §4 Build A), scrolls
without blank areas, keeps the right header pinned, survives a search that shrinks the data, and has the lower p95
frame interval on the web at 4x CPU throttle? Is FlashList better by enough to add a dependency?

Known before measuring (issue bodies read 24 Dec 2026, `family-motion.md` section 2):

- FlashList #2522 (open, confirmed on 2.3.3): on the web, a list that re-renders inside a hidden (`display: none`)
  container mounts every item. A second reporter hits it by pushing a screen and going back in an Expo Router stack.
- FlashList #2509 (open): the sticky-header code throws when the data is replaced by a shorter array.
- FlashList #2540 (open): its types import `ViewabilityConfig`, which React Native 0.87+ does not export. Confirmed
  absent in the installed 0.88.2 types; hidden by `skipLibCheck: true` (`expo/node_modules/expo/tsconfig.base.json`).
- Core `FlatList` renders 21 screens of rows by default (`windowSize`), far over 40; it must be tuned.

## 2. What the one candidate build must already contain

Nothing. FlashList 2.3.x has no native code (its file list is `dist`, `src`, `jestSetup.js`), so S13 runs on today's
dev client and on the web export. If S13 chooses FlashList, Build A needs only the JavaScript dependency.

## 3. Setup in worktree A

1. `cd expo && npx expo install @shopify/flash-list` (throwaway worktree only; rules block 5). Record the version
   installed (`~2.3.2` resolves to 2.3.3 today).
2. Do not touch `react-native-worklets` or `react-native-reanimated` in this worktree: the dev client holds the
   0.13.0 pod.

## 4. Files to add

### 4.1 `expo/app/spike/s13.tsx`

Route: `gas-anesthesia://spike/s13?list=flat&data=cases`. Parameters: `list` = `flat` or `flash`; `data` = `cases` or
`setups`; `auto=1` scrolls by itself for 20 s; `filter=1` swaps the data for a shorter array at 6 s and back at 10 s;
`tick=1` re-renders the list every second (for the hidden-container check).

```tsx
import React from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { caseSetupIndex } from "../../content/caseSetupIndex";

type Item =
  | { kind: "header"; key: string; title: string; count: number }
  | { kind: "row"; key: string; title: string; sub: string; section: string };

const PROCEDURES = ["Lap chole", "TKA", "Cesarean", "Hernia repair", "Craniotomy", "CABG", "Tonsillectomy", "ORIF wrist"];
const TECHNIQUES = ["General", "Spinal", "Epidural", "MAC"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 1,000 synthetic cases under 36 month headers, newest first. Every third row has a long second line. */
function caseItems(): Item[] {
  const out: Item[] = [];
  const perMonth = Math.ceil(1000 / 36);
  let n = 0;
  for (let m = 0; m < 36 && n < 1000; m++) {
    const title = `${MONTHS[11 - (m % 12)]} ${2026 - Math.floor(m / 12)}`;
    const count = Math.min(perMonth, 1000 - n);
    out.push({ kind: "header", key: `h-${m}`, title, count });
    for (let i = 0; i < count; i++, n++) {
      out.push({
        kind: "row",
        key: `c-${n}`,
        title: `${PROCEDURES[n % PROCEDURES.length]} synthetic ${n}`,
        sub:
          n % 3 === 0
            ? `${TECHNIQUES[n % TECHNIQUES.length]} · ASA ${1 + (n % 4)} · arterial line, central line, fibreoptic airway · filed`
            : `${TECHNIQUES[n % TECHNIQUES.length]} · ASA ${1 + (n % 4)} · ready to file`,
        section: title,
      });
    }
  }
  return out;
}

/** The 457 setups under their section's chapter (the part of jaffeSection before the dot), in catalogue order. */
function setupItems(): Item[] {
  const groups = new Map<string, typeof caseSetupIndex>();
  for (const s of caseSetupIndex) {
    const chapter = s.jaffeSection ? `Section ${s.jaffeSection.split(".")[0]}` : "Other";
    groups.set(chapter, [...(groups.get(chapter) ?? []), s]);
  }
  const out: Item[] = [];
  for (const [chapter, list] of groups) {
    out.push({ kind: "header", key: `h-${chapter}`, title: chapter, count: list.length });
    for (const s of list) out.push({ kind: "row", key: `s-${s.id}`, title: s.title, sub: s.summary, section: chapter });
  }
  return out;
}

const live = { rows: 0, max: 0 };
const listeners = new Set<() => void>();
function useLive(): { rows: number; max: number } {
  const [, force] = React.useReducer((x: number) => x + 1, 0);
  React.useEffect(() => {
    listeners.add(force);
    return () => void listeners.delete(force);
  }, []);
  return live;
}
const notify = () => listeners.forEach((l) => l());

function Row({ item }: { item: Extract<Item, { kind: "row" }> }) {
  React.useEffect(() => {
    live.rows += 1;
    live.max = Math.max(live.max, live.rows);
    notify();
    return () => {
      live.rows -= 1;
      notify();
    };
  }, []);
  return (
    <View
      testID={`s13-row-${item.key}`}
      style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: "#e5e7eb", backgroundColor: "#fff" }}
    >
      <Text style={{ fontSize: 17, fontWeight: "600" }}>{item.title}</Text>
      <Text style={{ fontSize: 15, color: "#475569" }}>{item.sub}</Text>
    </View>
  );
}

function Header({ item }: { item: Extract<Item, { kind: "header" }> }) {
  return (
    <View testID={`s13-head-${item.key}`} style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "#f1f5f9" }}>
      <Text style={{ fontSize: 15, fontWeight: "700" }}>{`${item.title} (${item.count})`}</Text>
    </View>
  );
}

const renderItem = ({ item }: { item: Item }) => (item.kind === "header" ? <Header item={item} /> : <Row item={item} />);
const keyOf = (item: Item) => item.key;

type Frames = { n: number; p50: number; p95: number; max: number; over33: number };
function summarise(intervals: number[]): Frames {
  const s = [...intervals].sort((a, b) => a - b);
  const at = (q: number) => (s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))] * 10) / 10 : 0);
  return { n: s.length, p50: at(0.5), p95: at(0.95), max: at(1), over33: s.filter((x) => x > 33.4).length };
}

export default function SpikeS13() {
  const router = useRouter();
  const p = useLocalSearchParams<{ list?: string; data?: string; auto?: string; filter?: string; tick?: string }>();
  const kind = p.list === "flash" ? "flash" : "flat";
  const all = React.useMemo(() => (p.data === "setups" ? setupItems() : caseItems()), [p.data]);
  const [short, setShort] = React.useState(false);
  const [tick, setTick] = React.useState(0);
  const [frames, setFrames] = React.useState<Frames | null>(null);
  const [top, setTop] = React.useState("");
  const counts = useLive();
  // filter=1: every fifth section only, as a search would leave.
  const data = React.useMemo(() => {
    if (!short) return all;
    const keep = new Set(all.filter((i) => i.kind === "header").filter((_, n) => n % 5 === 0).map((i) => i.title));
    return all.filter((i) => keep.has(i.kind === "header" ? i.title : i.section));
  }, [all, short]);
  const sticky = React.useMemo(
    () => data.map((item, index) => (item.kind === "header" ? index : -1)).filter((index) => index >= 0),
    [data],
  );
  const flat = React.useRef<FlatList<Item>>(null);
  const flash = React.useRef<FlashListRef<Item>>(null);

  // Frame intervals of the JavaScript thread while the list is moving (any cause: a finger, a wheel, auto=1).
  const moving = React.useRef(0);
  const intervals = React.useRef<number[]>([]);
  React.useEffect(() => {
    let last = performance.now();
    let id = requestAnimationFrame(function loop(now: number) {
      if (now - moving.current < 250) intervals.current.push(now - last);
      last = now;
      id = requestAnimationFrame(loop);
    });
    const report = setInterval(() => setFrames(summarise(intervals.current)), 1000);
    return () => {
      cancelAnimationFrame(id);
      clearInterval(report);
    };
  }, []);
  const onScroll = React.useCallback(() => {
    moving.current = performance.now();
  }, []);

  React.useEffect(() => {
    if (p.auto !== "1") return;
    let offset = 0;
    let id = 0;
    const started = performance.now() + 1500;
    const step = (now: number) => {
      if (now > started && now < started + 20000) {
        offset += 24;
        flat.current?.scrollToOffset({ offset, animated: false });
        flash.current?.scrollToOffset({ offset, animated: false });
      }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [p.auto]);

  React.useEffect(() => {
    if (p.filter !== "1") return;
    const a = setTimeout(() => setShort(true), 6000);
    const b = setTimeout(() => setShort(false), 10000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [p.filter]);

  React.useEffect(() => {
    if (p.tick !== "1") return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [p.tick]);

  const onViewable = React.useRef(({ viewableItems }: { viewableItems: { item: Item }[] }) => {
    const first = viewableItems.find((v) => v.item.kind === "row");
    if (first && first.item.kind === "row") setTop(first.item.section);
  }).current;

  const readout = {
    list: kind,
    data: p.data === "setups" ? "setups" : "cases",
    items: data.length,
    headers: sticky.length,
    mountedRows: counts.rows,
    maxMountedRows: counts.max,
    topSection: top,
    frames,
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      {kind === "flat" ? (
        <FlatList
          ref={flat}
          testID="s13-list"
          data={data}
          extraData={tick}
          renderItem={renderItem}
          keyExtractor={keyOf}
          stickyHeaderIndices={sticky}
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          windowSize={3}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewable}
        />
      ) : (
        <FlashList
          ref={flash}
          testID="s13-list"
          data={data}
          extraData={tick}
          renderItem={renderItem}
          keyExtractor={keyOf}
          getItemType={(item) => item.kind}
          stickyHeaderIndices={sticky}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewable}
        />
      )}
      <View
        testID="s13-ready"
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: "rgba(15,23,42,0.92)" }}
      >
        <Text testID="s13-readout" selectable style={{ color: "#fff", fontFamily: "Menlo", fontSize: 10 }}>
          {JSON.stringify(readout)}
        </Text>
        <Pressable testID="s13-push" accessibilityRole="button" onPress={() => router.push("/spike/blank" as Href)}>
          <Text style={{ color: "#5eead4", fontSize: 15, paddingTop: 6 }}>Push another screen</Text>
        </Pressable>
      </View>
    </View>
  );
}
```

Type notes for the builder, to settle with `npx tsc --noEmit -p .` (through the queue) before the first run, fixing to
what the installed types say and recording each change:

- `FlashListRef<Item>` as the ref type and `scrollToOffset({ offset, animated })` are from the tarball
  (`src/FlashListRef.ts:96`).
- The `onViewableItemsChanged` callback is typed loosely here; each list has its own `ViewToken` type. Cast at the
  prop if `tsc` objects. FlashList's own prop types reach for React Native's missing `ViewabilityConfig` (#2540): note
  whether `tsc` reports anything from this file because of it.
- `router.push("/spike/blank" as Href)`: typed routes are on (`expo/app.json`, `experiments.typedRoutes`), and the
  route is new, so the href is cast. (`/about` was wrong here: `expo/app/about.tsx` is
  `<Redirect href="/(tabs)/today/about" />`, which lands in the tab shell, and Back from there goes to Today.)
- The setups data gives 16 chapter headers plus "Other" (457 ids; 54 non-empty `jaffeSection` values, "" on 2
  setups; counted by the checker).
- `/spike/s13` itself is new, so `expo/.expo/types` may be stale until Metro or an export regenerates it; a deep link
  does not depend on it.

### 4.1b `expo/app/spike/blank.tsx` (the screen that is pushed over the list)

```tsx
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";

export default function SpikeBlank() {
  const router = useRouter();
  return (
    <View testID="spike-blank" style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }}>
      <Pressable testID="spike-blank-back" accessibilityRole="button" onPress={() => router.back()} style={{ minHeight: 48, justifyContent: "center" }}>
        <Text style={{ fontSize: 17 }}>Back to the list</Text>
      </Pressable>
    </View>
  );
}
```

### 4.2 `<session scratch>/s13/scroll-check.js` (outside the repository's folders)

```js
/**
 * S13: p95 frame interval, mounted rows and blank samples while wheel-scrolling a list on the web export.
 *   node scroll-check.js <worktree>/expo <dist dir> [--throttle 4] [--json out.json]
 * Chromium, CPU throttled through CDP (the method of scripts/perf-check.js). One run at a time.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const expoDir = path.resolve(process.argv[2]);
const dist = path.resolve(process.argv[3]);
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const throttle = Number(arg("throttle", "4"));
const jsonOut = arg("json", "");
const { chromium } = require(path.join(expoDir, "node_modules", "playwright"));

const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(dist)) f = path.join(dist, "index.html");
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f.endsWith("/") ? f + "index.html" : f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const pct = (sorted, q) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] * 10) / 10 : null);
const rowsInDom = (page) => page.evaluate(() => document.querySelectorAll('[data-testid^="s13-row-"]').length);

async function run(browser, base, list, data, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}`);
  await page.waitForSelector('[data-testid="s13-ready"]', { timeout: 60000 });
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.waitForTimeout(1500);
  const atRest = await rowsInDom(page);

  // W1: frame intervals in the page, and every 250 ms the mounted rows and whether a row or header is under the middle.
  await page.evaluate(() => {
    const w = window;
    w.__s13 = { intervals: [], samples: [], on: true };
    let last = performance.now();
    requestAnimationFrame(function loop(now) {
      if (w.__s13.on) w.__s13.intervals.push(now - last);
      last = now;
      requestAnimationFrame(loop);
    });
    w.__s13.timer = setInterval(() => {
      const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      const hit = el && el.closest('[data-testid^="s13-row-"],[data-testid^="s13-head-"]');
      w.__s13.samples.push({ rows: document.querySelectorAll('[data-testid^="s13-row-"]').length, blank: !hit });
    }, 250);
  });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(16);
  }
  const back = Date.now() + 5000;
  while (Date.now() < back) {
    await page.mouse.wheel(0, -240);
    await page.waitForTimeout(16);
  }
  const got = await page.evaluate(() => {
    const w = window;
    w.__s13.on = false;
    clearInterval(w.__s13.timer);
    return { intervals: w.__s13.intervals, samples: w.__s13.samples };
  });
  const sorted = got.intervals.slice().sort((a, b) => a - b);
  const readout = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="s13-readout"]');
    return el ? el.textContent : "";
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  // W4 (FlashList #2522): push a screen, let the hidden list re-render (tick=1), count rows while hidden and after Back.
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}&tick=1`);
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.waitForTimeout(1000);
  const before = await rowsInDom(page);
  await page.click('[data-testid="s13-push"]');
  await page.waitForSelector('[data-testid="spike-blank"]', { timeout: 15000 }); // the pushed screen is really in front
  await page.waitForTimeout(4000);
  const hidden = await rowsInDom(page);
  await page.goBack();
  await page.waitForTimeout(2000);
  const after = await rowsInDom(page);

  // W5 (FlashList #2509): the data shrinks at 6 s and returns at 10 s while the list is scrolled down.
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}&filter=1`);
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const end = Date.now() + 13000;
  while (Date.now() < end) {
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(50);
  }
  const alive = (await rowsInDom(page)) > 0;
  await ctx.close();
  return {
    list, data, viewport: `${viewport.width}x${viewport.height}`, throttle,
    frames: sorted.length, p50: pct(sorted, 0.5), p95: pct(sorted, 0.95), max: pct(sorted, 1),
    rowsAtRest: atRest,
    maxRowsWhileScrolling: Math.max(0, ...got.samples.map((s) => s.rows)),
    blankSamples: got.samples.filter((s) => s.blank).length, samples: got.samples.length,
    hiddenCheck: { before, hidden, after },
    filterCheck: { rowsShownAtEnd: alive },
    pageErrors: errors, readout,
  };
}

(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  for (const viewport of [{ width: 375, height: 667 }, { width: 393, height: 852 }])
    for (const data of ["cases", "setups"])
      for (const list of ["flat", "flash", "flat", "flash"]) // each list twice, alternating
        results.push(await run(browser, base, list, data, viewport));
  await browser.close();
  server.close();
  console.log("list | data | viewport | p50 ms | p95 ms | max ms | rows at rest | max rows | blank/samples | hidden before/hidden/after | filter alive | errors");
  for (const r of results)
    console.log([r.list, r.data, r.viewport, r.p50, r.p95, r.max, r.rowsAtRest, r.maxRowsWhileScrolling, `${r.blankSamples}/${r.samples}`,
      `${r.hiddenCheck.before}/${r.hiddenCheck.hidden}/${r.hiddenCheck.after}`, r.filterCheck.rowsShownAtEnd, r.pageErrors.length].join(" | "));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ throttle, results }, null, 1));
})();
```

Limits of this script, to state with its numbers: the page's `requestAnimationFrame` intervals show how long the main
thread was held, not compositor frames (a browser can keep scrolling a native scroller while script is busy, which is
then seen as blank samples rather than long frames); headless Chromium on macOS was not checked for overlay against
classic scrollbars (FlashList #2562 and #2334 are about classic ones); wheel events are not a finger.

## 5. Steps

### 5.1 Web (the gate's surface)

1. In worktree A: `zsh <root>/scratch/ultracode/heavy.sh 'cd <W>/expo && npx tsc --noEmit -p .'`. Fix type notes of 4.1.
2. `zsh <root>/scratch/ultracode/heavy.sh 'cd <W>/expo && npx expo export --platform web --output-dir <OUT>/s13-web --clear'`
3. `zsh <root>/scratch/ultracode/heavy.sh 'node <scratch>/s13/scroll-check.js <W>/expo <OUT>/s13-web --throttle 4 --json <OUT>/s13-web.json'`
4. Run step 3 a second time into another JSON file. Report, per list, data and viewport, the median p95 of the four
   runs (two per invocation) and the smallest and largest.

### 5.2 Simulator (today's dev client, worktree A's Metro)

Metro in production mode, so development checks do not inflate the numbers:
`cd <W>/expo && EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client --no-dev --minify --port 8081`
(flags read from `npx expo start --help`). Open the dev client on the device as `scripts/native-check.sh:24-26` does.

On **Gas SE** (`4C711ACD-0141-4787-8F87-EE298B4361A5`) and **iPhone 17 Pro** (`2599DBB5-369A-4868-B6E3-AF52C120ABA5`),
for each of the four combinations of `list` and `data`:

- N1. `xcrun simctl openurl <udid> "gas-anesthesia://spike/s13?list=<list>&data=<data>&auto=1"`. Start
  `xcrun simctl io <udid> recordVideo <OUT>/s13_<device>_<list>_<data>.mov` before, stop it after 25 s. Read the
  readout (the element with `testID` `s13-readout`, by the simulator inspect tool or a screenshot): `maxMountedRows`,
  `frames.p95`, `frames.max`, `frames.over33`.
- N2. Step through the video at five points: is any part of the list area empty (no row, no header)? Is the pinned
  header's title the same as `topSection` in the readout?
- N3. By hand or with the simulator swipe tool: three fast flings down, one to the very end, tap the status bar (scroll
  to top). Does the list reach the end and the top? Does a pinned header cover part of the
  first row under it (FlashList #2249 is about a header's container taking touches meant for what is beneath; rows have
  no action in this spike, so record only the overlap)?
- N4. `...&filter=1`, scroll down by hand to about the middle before 6 s: does the list survive the data shrinking at
  6 s and returning at 10 s (no error screen, rows drawn, a header pinned)?
- N5. Largest text: `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large` (the value
  `scripts/native-check.sh` uses), repeat N1 for `data=setups`, then switch back to `large` **while the list is open and
  scrolled** and look for a jump or overlapping rows (FlashList #2567, #2175). Reset to `large` at the end.
- N6. Push and return: tap "Push another screen" (it opens `/spike/blank`), tap "Back to the list" or swipe back:
  same position, `mountedRows` not higher than before.

On **iPhone 18 Pro Max** (`F4E203EA-E1C5-42AE-9F9A-46C4D268348D`, iOS 27.2): N1 and N4 for `data=cases`, both lists.

**iOS 18: open until the owner installs the runtime.** Then N1 and N4 for `data=cases`, both lists, on "Gas 18".

Not exercised by this spike, and to be checked by the unit that builds the real lists: the list inside native tabs
(`ops/audits/2026-12-24-craft-review/research-rn-expo.md` R5 reports the native-tabs guide as saying scroll-to-top
and minimise are not supported for `FlatList`; the guide itself was not read this session, nor whether it holds for FlashList), large titles, OR-dim and glove mode (row height 64 pt, `expo/constants/theme.ts:104`), swipe
rows inside the list.

## 6. What to report

| List | Data | Device or viewport | Max mounted rows | Web p95 ms (median of 4, min, max) | Web blank samples | Hidden check before/hidden/after | Filter survives | Sim JS p95 ms | Sim frames over 33 ms | Blank seen in video | Header right | Largest text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

Plus: the FlashList version installed; what `tsc` said about FlashList's types; the web JavaScript bytes of the export
with FlashList imported against HEAD's (`find <dist>/_expo/static/js/web -name '*.js' -exec stat -f '%z' {} + | awk '{s+=$1} END {print s}'`),
since the dependency's size is part of its cost.

## 7. Go / no-go

From the plan: "mounted rows ≤ 40 (test)" (§4, Build A), and FlashList only "if spike S13 says so". The plan gives no
frame-time number; the margins below are this protocol's proposal and the lead may change them before the run.

**A list is disqualified** if, on the web or on either main simulator, any of: max mounted rows over 40 (after tuning:
for `FlatList`, `windowSize` may be lowered to 2 and raised to 5 and the best setting that shows no blank sample is
kept; say which); a page error or error screen; the filter check fails; the hidden check mounts more rows while hidden
or after Back than 40; the pinned header is wrong; rows overlap at the largest text.

**Choose core `FlatList`** (no new dependency) when it is not disqualified, unless FlashList is also not disqualified
**and** is better by both: web p95 at 4x lower by 20 % or more on both data sets at 375x667, and fewer blank samples
or blank video frames. A tie or a mixed result goes to `FlatList`.

**Choose FlashList** only under that rule. Then Build A adds `@shopify/flash-list@~2.3.2` and C1.1's brief carries the
open issues that apply (#2509, #2522, #2540, #2567).

**No-go for `VirtualList` as planned** if both are disqualified: C1.1 keeps today's paging
(`expo/features/log/OlderHistory.tsx:29`, `expo/features/Discovery.tsx:279`) and C6.1 and C8.1 are rewritten before
any builder starts. Say which rule each list failed, with the numbers.

## 8. What a simulator cannot show (phone checks, never marked done here)

- Scroll smoothness at 120 Hz under a real finger, and blank areas during a hard fling on a phone's processor.
- Memory after ten minutes of scrolling the Log on a phone.
- VoiceOver order and rotor headings through sticky headers and recycled rows.
- The status-bar tap and tab re-tap scroll-to-top inside the native tab shell.
