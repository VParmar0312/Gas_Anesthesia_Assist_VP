# Spike S4: zoom from a case card to the case page (decides the Zoom row of plan §3.4 and part of C3.5)

> **Integrator's corrections, 24 Dec (`check-materials.md` items 5 and 6).** (1) The push control marked the time a
> second time in `onPress`, so the push was timed from finger-up and the zoom from finger-down; the control's
> `onPress` now only pushes. (2) The list ran only as a root-stack page; in Gas the card sits inside the native tab
> shell's nested stack. A twin of the list under the Library tab is added (section 4.4) and steps 2, 4 and 8 are
> repeated from it.

Written 24 Dec 2026 by a read-only prep agent. Nothing here was run. Code was checked against the **installed**
package source in `expo/node_modules` (expo-router 58.0.35) and the app's files; file:line is given. `WT` is the
throwaway worktree's root. Synthetic text only. S4b (menus on a private row) has its own file,
`protocol-S4b.md`.

## 1. Question

Does `Link.AppleZoom` from a case card to the case page work well enough to ship: how long from tap to a usable
page (Expo's guide warns of "approximately 1 second", quoted in
`ops/audits/2026-12-24-craft-review/native-verify-materials.md` row 15), is there a header glitch, does it clash
with the swipe rows (on the list and on the page), and what happens under Reduce Motion? iOS 18 is the first
version with the transition.

## 2. What the app does today (read, with file:line)

- **No `<Link>` anywhere**: every open is `router.push` and the like (cross report §2.3; the plan, C3.5: "the app
  has 0 `<Link>` today").
- The case card is one button given display strings only: `expo/components/flow/CaseCard.tsx:19-62`
  (`onPress` is required, `:62`). On lists it sits inside `SwipeRow` (`expo/features/CaseList.tsx:186-212`).
- `SwipeRow` is a `PanResponder` that captures a clearly sideways drag (`expo/components/flow/SwipeRow.tsx:39-56`).
- The case page is a flat route of the root stack: `expo/app/case/[id].tsx` (the folder has no `_layout.tsx`:
  `ls expo/app/case` gives `[id].tsx new.tsx`). It is a private route (`expo/content/appLock.ts:55-58`).
- The demo scene's case id is `case-demo-lap-chole` (`expo/content/devScenes.ts:52`); the scene loads from
  `gas-anesthesia://dev/seed?scene=demo` (`expo/app/dev/seed.tsx:1-5`).
- Reduce Motion: every stack sets `animation: reducedMotion ? "none" : "default"`
  (`expo/components/ui/MotionStack.tsx:48`); the hook is `expo/components/ui/useReducedMotion.ts:12-33`.

## 3. API facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| `Link.AppleZoom`, `Link.AppleZoomTarget`, `Link.Trigger`, `Link.Menu`, `Link.MenuAction`, `Link.Preview` are members of `Link` | `expo/node_modules/expo-router/build/link/Link.d.ts:5-13` |
| `LinkAppleZoom(props)`, prop `alignmentRect?: { x, y, width, height }`, "@platform ios 18+" | `.../link/zoom/link-apple-zoom.d.ts:2-20` |
| `Link.Trigger` has `withAppleZoom?: boolean` ("ios 18+"), a shorthand that wraps the trigger in `Link.AppleZoom` | `.../link/elements.d.ts:249-259` |
| **The `Link` must have `asChild`**, or it throws "Link must be used with `asChild` prop to enable zoom transitions."; one zoom source per link; internal links only | `.../link/zoom/zoom-transition-context-providers.ios.js:50-61` |
| `Link.AppleZoom` takes a single child (more than one: a warning and nothing drawn) | `.../link/zoom/link-apple-zoom.js:52-62` |
| Zoom is on only when `process.env.EXPO_OS === 'ios'`; elsewhere `Link.AppleZoom` renders its child through a `Slot` | `.../link/zoom/ZoomTransitionEnabler.ios.js:52`, `link-apple-zoom.js:31-35` |
| `gestureEnabled: false` on the destination "automatically blocks the native zoom transition dismissal gesture" | `.../link/zoom/ZoomTransitionEnabler.ios.js:76-85` |
| `usePreventZoomTransitionDismissal({ unstable_dismissalBoundsRect })` is exported from `expo-router/link` | `.../link/index.d.ts:4-5`; option type at `.../link/zoom/usePreventZoomTransitionDismissal.types.d.ts:2-11` |
| A zoom from a link **preview** needs a modal destination (a warning otherwise) | `.../link/zoom/ZoomTransitionEnabler.ios.js:106-109` |
| Stack events `transitionStart` and `transitionEnd` (`data.closing`) | `.../react-navigation/native-stack/types.d.ts:10-25` |

The d.ts files carry **no "alpha" word**; that label is in Expo's guide (read by the 24 Dec verify report, not
re-read here).

## 4. Files to add in the worktree (never merged)

### 4.1 `WT/expo/features/spike/s4clock.ts` (new)

```ts
/** SPIKE S4, throwaway: when a card was pressed, and how the open was made. */
export const s4 = { pressedAt: 0, how: "" };
```

### 4.2 `WT/expo/app/spike/s4.tsx` (new): the list

Query: `zoom=1|0` (0 is the control: the same row opened with `router.push`), `card=plain|real`,
`to=spike|case` (the spike's own detail, or the real case page of the demo scene), `rm=respect|ignore`
(respect: no zoom when Reduce Motion is on, which is what C3.5 would ship).

```tsx
import React, { useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { Link, Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { useReducedMotion } from "../../components/ui/useReducedMotion";
import { CaseCard, SwipeRow } from "../../components/flow";
import { s4 } from "../../features/spike/s4clock";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const TITLES = ["Synthetic case A", "Synthetic case B", "Synthetic case C", "Synthetic case D", "Synthetic case E", "Synthetic case F", "Synthetic case G", "Synthetic case H"];

export default function SpikeS4() {
  const t = useTheme();
  const router = useRouter();
  const q = useLocalSearchParams();
  const reduced = useReducedMotion();
  const [swipes, setSwipes] = useState<string[]>([]);
  const wantZoom = one(q.zoom) !== "0";
  const zoom = wantZoom && !(one(q.rm) === "respect" && reduced);
  const real = one(q.card) === "real";
  const toCase = one(q.to) === "case";
  const header = one(q.header) ?? "1";
  const swiped = (what: string) => {
    console.log(`[S4] swipe ${what}`);
    setSwipes((s) => [...s, what].slice(-3));
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingTop: 72 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={{ ...textRoles.body, color: t.text }}>
        {`S4 list · zoom=${zoom ? 1 : 0} · reduceMotion=${reduced} · swipes: ${swipes.join(", ") || "none"}`}
      </Text>
      {TITLES.map((title, i) => {
        const href = (toCase ? "/case/case-demo-lap-chole" : `/spike/s4-detail?n=${i + 1}&header=${header}`) as Href;
        const mark = () => {
          s4.pressedAt = performance.now();
          s4.how = zoom ? "zoom" : "push";
        };
        const body = real ? (
          // The real card (CaseCard.tsx:19). Link's Slot gives it onPress; the one written here is replaced.
          <CaseCard title={title} when="07:30" facts={["Synthetic", "GA", "ETT"]} done={3} total={19} stage="preparing" onPress={() => {}} />
        ) : (
          <Pressable
            accessibilityRole="button"
            onPressIn={mark}
            style={{ minHeight: 96, padding: 16, borderRadius: 22, backgroundColor: t.surface, justifyContent: "center" }}
          >
            <Text style={{ ...textRoles.body, fontWeight: "600", color: t.text }}>{title}</Text>
            <Text style={{ ...textRoles.body, color: t.muted }}>3 / 19 · synthetic</Text>
          </Pressable>
        );
        return (
          <SwipeRow
            key={title}
            radius={22}
            left={{ label: "Delete", onAction: () => swiped(`left ${i + 1}`) }}
            right={{ label: "Edit", onAction: () => swiped(`right ${i + 1}`) }}
          >
            {zoom ? (
              <Link href={href} asChild>
                <Link.AppleZoom>{body}</Link.AppleZoom>
              </Link>
            ) : (
              // The control: the same body, opened the way the app opens pages today.
              // Corrected: onPressIn already marked the time; marking again here timed the push from finger-up.
              React.cloneElement(body, { onPress: () => router.push(href) })
            )}
          </SwipeRow>
        );
      })}
    </ScrollView>
  );
}
```

Notes for the builder:
- With `card=real` the press time is not marked (`CaseCard` has no `onPressIn`): use `card=plain` for timings
  and `card=real` for looks and the swipe clash. (With `card=real&zoom=0` the log line's `how` is stale for the
  same reason; ignore times from that combination.)
- If `Link asChild` warns that its child must take `onPress` and a ref, wrap `body` in a plain `View` inside
  `Link.AppleZoom` and say so: C3.5's `PreviewLink` would need the same.
- `CaseCard`'s required props are at `CaseCard.tsx:35-62`; `stage` values at `components/flow/model.ts:46`.

### 4.3 `WT/expo/app/spike/s4-detail.tsx` (new): the page

```tsx
import React, { useEffect, useLayoutEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Link, Stack, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { SwipeRow } from "../../components/flow";
import { s4 } from "../../features/spike/s4clock";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function SpikeS4Detail() {
  const t = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const q = useLocalSearchParams();
  const header = one(q.header) !== "0";
  const [line, setLine] = useState("");
  useLayoutEffect(() => {
    console.log(`[S4] detail laid out via ${s4.how} after ${Math.round(performance.now() - s4.pressedAt)} ms`);
  }, []);
  useEffect(
    () =>
      // native-stack/types.d.ts:18: fires when the open (closing false) or the close (closing true) ends.
      (navigation as any).addListener("transitionEnd", (e: { data: { closing: boolean } }) => {
        if (e.data.closing) return;
        const ms = Math.round(performance.now() - s4.pressedAt);
        console.log(`[S4] transition ended via ${s4.how} after ${ms} ms`);
        setLine(`${s4.how}: transition ended after ${ms} ms`);
      }),
    [navigation],
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingTop: header ? 16 : 72 }}>
      {/* header=1 is the real case: the kit turns the native bar on for every page (components/ui/index.tsx:323). */}
      <Stack.Screen options={{ headerShown: header, headerTitle: "", headerBackButtonDisplayMode: "minimal" }} />
      <Link.AppleZoomTarget>
        <View style={{ minHeight: 96, padding: 16, borderRadius: 22, backgroundColor: t.surface, justifyContent: "center" }}>
          <Text style={{ ...textRoles.body, fontWeight: "600", color: t.text }}>{`Synthetic case ${one(q.n) ?? "?"}`}</Text>
          <Text style={{ ...textRoles.body, color: t.muted }}>{line || "waiting for the transition to end"}</Text>
        </View>
      </Link.AppleZoomTarget>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ minHeight: 48, justifyContent: "center" }}>
        <Text style={{ ...textRoles.body, fontWeight: "600", color: t.accent }}>Back (button twin of the gesture)</Text>
      </Pressable>
      {Array.from({ length: 12 }, (_, i) => (
        <SwipeRow
          key={i}
          left={{ label: "Delete", onAction: () => console.log(`[S4] detail swipe left ${i + 1}`) }}
          right={{ label: "Done", onAction: () => console.log(`[S4] detail swipe right ${i + 1}`) }}
        >
          <View style={{ minHeight: 56, padding: 16, borderRadius: 12, backgroundColor: t.raised, justifyContent: "center" }}>
            <Text style={{ ...textRoles.body, color: t.text }}>{`Synthetic checklist row ${i + 1}: swipe me`}</Text>
          </View>
        </SwipeRow>
      ))}
    </ScrollView>
  );
}
```

### 4.4 `WT/expo/app/(tabs)/library/spike-s4.tsx` (new, added by the integrator): the same list inside the tabs

Move the body of `SpikeS4` into `WT/expo/features/spike/S4List.tsx` (same code, default export `S4List`, taking
`{ where: string }` and printing it in the first line), and make both routes two lines:

```tsx
// WT/expo/app/spike/s4.tsx
import S4List from "../../features/spike/S4List";
export default function SpikeS4() { return <S4List where="root stack" />; }
```

```tsx
// WT/expo/app/(tabs)/library/spike-s4.tsx
import S4List from "../../../features/spike/S4List";
export default function SpikeS4Library() { return <S4List where="library tab" />; }
```

In `S4List.tsx` the relative imports gain no level (`features/spike/` is as deep as `app/spike/`). Deep link:
`gas-anesthesia://library/spike-s4?zoom=1&card=plain`. This is the place C3.5 would use the zoom: the card in a tab's
nested stack, the case page a root-stack screen. expo/expo#47620 (closed; title only read) was about zoom with nested
native tabs and the toolbar.

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S4

Nothing beyond the planned stack: the zoom views are in expo-router's own native module (already linked). Two
conditions on **how** it is built and read:

1. expo/expo#43253 (open, labelled accepted and stale; filed on SDK 55; the last maintainer comment asks whether
   it still happens on 57 or 58) reports that the zoom **dismiss gesture does not animate in dev-client builds**
   while it does in a bare build. The candidate build is a dev client. If the dismiss gesture does not animate
   in step 5, that is this issue until shown otherwise: record it as "not judged on a dev client", do not call
   it a no-go, and ask the lead whether a Release-configuration simulator build is worth making.
2. Run on the candidate build (expo-router 58.1.2). 58.1.0's changelog has one zoom line: "preserve same-source
   zoom transitions" when `replace` or `dismissTo` opens a prefetched screen.

## 6. Steps on the simulator

Devices: "iPhone 17 Pro" `2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "Gas SE"
`4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667), "iPhone 18 Pro Max"
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2). Boot, open the dev client, load the demo scene and unlock as
in `scripts/native-check.sh:19-25`. Keep Metro's log.

```sh
U=2599DBB5-369A-4868-B6E3-AF52C120ABA5; OUT=<the lead's scratch dir>/s4; mkdir -p "$OUT"
open_() { xcrun simctl openurl $U "gas-anesthesia://$1"; sleep 2; }
rec()   { xcrun simctl io $U recordVideo --codec=h264 "$OUT/$1.mp4"; }   # Ctrl-C to stop
```

1. **Control timing.** `open_ "spike/s4?zoom=0&card=plain"`. Tap card A, wait for the page, go back. Ten times.
   Metro gives ten `[S4] transition ended via push after N ms`.
2. **Zoom timing.** `open_ "spike/s4?zoom=1&card=plain"`. Same ten taps: `... via zoom after N ms` and
   `[S4] detail laid out via zoom after N ms`. First check it zoomed at all: the card grows into the page. If it
   **slides**, record that (expo/expo#51521: zoom fell back to a slide for a nested destination from 58.0.18;
   this destination is flat, so a slide here is a new finding).
3. **Reopen latency.** Tap card A, swipe down to dismiss, and tap card A again at once. Five times, recorded
   (`rec reopen`). Read the second tap's `transition ended` time (expo/expo#42797 and
   react-native-screens#5571: a push waits for the settling dismissal, up to about 0.45 s).
4. **Header glitch.** `rec header1` over one open and close with `header=1` (the default), then
   `open_ "spike/s4?zoom=1&card=plain&header=0"` and `rec header0`. Step through the videos frame by frame
   (QuickTime, arrow keys). Look for: the bar's Back appearing late or jumping; the page staying a rounded card
   after it reaches full size, with the list showing in the corners (expo/expo#54520 measured about 0.5 s on the
   iOS 27.2 simulator); bar items shifting (react-native-screens#5000). Write the number of frames each lasts
   (the file's frame rate: `ffprobe` if installed, else QuickTime's inspector).
5. **Dismiss gestures.** On the detail: drag down from the middle; pinch; swipe from the left edge. Each should
   shrink the page back into its card. Note which work and which animate (see §5 item 1).
6. **Swipe clash on the page.** On the detail, swipe "Synthetic checklist row 3" left, then right, ten each.
   Metro must print `[S4] detail swipe left 3` or `right 3` each time, and the page must not start to dismiss.
   Then start a sideways swipe on a row from within 20 pt of the left edge: record whether the row or the
   system's back gesture wins.
7. **Swipe clash on the list.** On the list, swipe card B left and right, ten each: `[S4] swipe left 2` and
   `right 2` each time, and the page never opens. Then tap card B: it opens. Then, during a dismissal (the card
   still shrinking), scroll the list (expo/expo#50049: the source view stops following its ScrollView during the
   dismissal). `rec scroll_during_dismiss`.
8. **Real card and real page.** `open_ "spike/s4?zoom=1&card=real&to=case"` (the demo scene must be loaded and
   Gas unlocked). Tap a card: the real case page opens with its own bar. `rec real`. Go back with the bar's Back
   and with the swipe-down. Look for the header glitches of step 4 and a wrong shape (the card's 22-pt corners
   against the page).
9. **Reduce Motion.** Turn Reduce Motion on in the simulator's Settings (Accessibility, Motion); the list's
   first line must then say `reduceMotion=true`.
   - `open_ "spike/s4?zoom=1&card=plain&rm=ignore"`: tap a card, `rec rm_ignore`. Does it zoom, cross-fade or
     cut? (Not known: the 24 Dec verify report lists it as not verified.)
   - `open_ "spike/s4?zoom=1&card=plain&rm=respect"`: the page must open with no animation
     (`MotionStack.tsx:48`).
   Turn Reduce Motion off again.
9b. **From inside the tabs (added).** Repeat steps 2, 4 and 8 with `library/spike-s4` in place of `spike/s4`
    (`open_ "library/spike-s4?zoom=1&card=plain"`, and `...&card=real&to=case`). Record separately: does it zoom or
    slide, the header faults of step 4, and whether the tab bar shows through or jumps during the transition. A go
    from the root-stack list alone says nothing about the place the app would use it.
10. **Lock.** With the real page open (step 8), press Home and reopen after the lock's timeout, or cold start:
    the private page must be covered as today. A zoomed page is still a pushed screen, so no change is expected;
    one screenshot as evidence.

**iOS 18: open until the owner installs the runtime.** Zoom is "ios 18+" (`link-apple-zoom.d.ts:5,17`), so
iOS 18 is its lowest version: steps 1, 2, 4, 5 and 9 on "Gas 18". Nothing can be said about iOS 18 until then.

## 7. What to measure

| Measure | How | Recorded as |
|---|---|---|
| Tap to transition end, push | step 1 | median and worst of 10, ms |
| Tap to transition end, zoom | step 2 | median and worst of 10, ms |
| Tap to first layout of the page, zoom | step 2 | median of 10, ms |
| Reopen right after a dismissal | step 3 | median of 5, ms |
| Rounded-corner or header fault | step 4 videos | frames and ms, per device |
| Swipes that fired | steps 6 and 7 | n of 20 on the page, n of 20 on the list |
| Opens by accident during a swipe | step 7 | count (must be 0) |
| Reduce Motion | step 9 | what was seen, in words |

The times come from `performance.now()` in JavaScript at `onPressIn` and at the stack's `transitionEnd`, so they
include the JavaScript thread's own delay. They compare push and zoom on one device; they are not absolute.

## 8. Go / no-go

The plan gives the rule's shape, not numbers: "`Link.AppleZoom` only if spike S4 passes; otherwise the system
push" (§3.4), and the motion rule "interaction motion at most 240 ms; excepted: springs ..." (§3.4). Reduce
Motion "draws the end state on the first frame" (§3.4).

Proposed numbers, for the lead to accept or change before the run:
- **Go** needs all of: zoom's median tap-to-transition-end within **+150 ms** of the push's on each device, and
  its worst of 10 under **1,000 ms**; reopen after a dismissal within **+250 ms** of a first open; no frame in
  which the previous screen shows through the page's corners for longer than **100 ms**; no bar item that jumps;
  20 of 20 swipes on the page and on the list; 0 accidental opens; with `rm=respect` no animation under Reduce
  Motion.
- **No-go** (C3.5 keeps the system push; the card still becomes a `Link` only if S4b passes) on any one of
  those failing on iOS 26.2 or 27.2.
- **Open, not a pass,** while iOS 18 has not been run, and while the dismiss animation has only been seen on a
  dev client (§5 item 1).

## 9. What the simulator cannot show (phone list)

- Real frame pacing: the simulator runs on the Mac's GPU. The feel of the zoom and of an interrupted dismissal
  is a phone check.
- The dismiss gesture with a thumb at the screen edge of a phone in a case.
- Haptics, VoiceOver (does the destination get focus; is the card still announced as a button under `Link`).
- A Release build's behaviour (§5 item 1).

## 10. Upstream issues read for this spike (bodies read 24 Dec 2026 with `gh issue view`)

| Issue | State | Why it matters here |
|---|---|---|
| expo/expo#54252 | open (umbrella, severity medium) | Zoom "can fall back to a slide when opening a nested route, and the dismissal hook can ignore gesture bounds or trigger repeated updates"; a maintainer-side reproduction on `main` says three sub-items still reproduce |
| expo/expo#51521 | open | `Link.Trigger withAppleZoom` slides when the destination is inside a nested layout, from expo-router 58.0.18; the fix is the open pull request expo/expo#52174. Gas's `case/[id]` is flat, so step 2 should zoom; a page under a nested layout (for example anything under `app/(tabs)/…`) would slide |
| expo/expo#54520 | open, sdk-58 | The destination stays a rounded card for about 0.5 s after reaching full size; the previous screen shows in the corners (iOS 27.2 simulator, with a transparent header) |
| expo/expo#42797 | open, upstream in screens | High latency when opening, closing and reopening quickly |
| react-native-screens#5571 | open | The cause of the above: every stack update is deferred until the transition coordinator completes; up to about 0.45 s late |
| expo/expo#43253 | open, stale | Dismiss gesture does not animate in dev-client builds and Expo Go (§5 item 1) |
| expo/expo#52257 | open, sdk-58 | `usePreventZoomTransitionDismissal`'s `unstable_dismissalBoundsRect` never applies: the documented way to limit the dismiss gesture to the left edge (to protect swipe rows) does not work today |
| expo/expo#52258 | open, sdk-58, severity medium | The same hook beside `<Stack.Screen options>` in one component loops ("Maximum update depth exceeded"). The spike's detail page does not call the hook for this reason |
| expo/expo#50049 | open, sdk-57 and 58 | The source card stops following its ScrollView during the dismissal (step 7) |
| expo/expo#43558 | open | Box shadows draw wrongly during the zoom (title and the umbrella's summary read; body not read) |
| react-native-screens#3768 | open | iOS 26: the source screen has sharp corners during the pushback (title only read) |
| expo/expo#55397 | open, sdk-58 | Pushing a **preloaded** screen keeps the previous one visible about 0.4 s when stack screens are transparent, as under native tabs with glass: do not prefetch the case page |
