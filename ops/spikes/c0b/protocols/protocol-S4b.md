# Spike S4b: a press-and-hold menu on a private row, then Home (decides menus on case and log rows in C3.5)

Written 24 Dec 2026 by a read-only prep agent. Nothing here was run. Code was checked against the **installed**
package source in `expo/node_modules` (expo-router 58.0.35) and the app's files; file:line is given. `WT` is the
throwaway worktree's root. Synthetic text only.

## 1. Question

A `Link.Menu` is a UIKit context menu. When it opens, the system lifts the row into its own window, above the
React tree. Gas hides private text in the background with `AppLockCover`, a React view at the root
(`expo/features/AppLock.tsx:258-289`). **If a menu is open on a row that shows a private label and the resident
presses Home, is that label readable in the app-switcher card?** And when Gas returns locked, is the lifted row
still on screen above the cover?

Plan §3.3: "Private rows get a menu only if the app-switcher check passes; otherwise swipe and a 'more' button."

## 2. What the app does today (read, with file:line)

- `AppLockCover` covers every screen while Gas is in the background (`hidden`) and private routes while locked:
  `coverScreen` returns `hidden || (locked && isPrivateRoute(segments))` (`expo/content/appLock.ts:80-86`).
  Private routes are listed at `expo/content/appLock.ts:55-71`; **`spike` is not in the list**, so the spike
  route is public: it is covered in the background and not while locked. Step 5 therefore repeats the check on a
  private route.
- Native windows sit above the cover; that is why modals are unmounted while covered (`GuardedModal`,
  `expo/features/AppLock.tsx:169-177`) and the native sheet covers itself (`GuardedSheet`, `:224-256`).
- The tab bar's accessory is also above the cover and is emptied while locked or hidden
  (`expo/components/shell/NativeShellTabs.ios.tsx:63-72`).
- No `Link`, `Link.Menu` or context menu exists in the app today (cross report §2.3).

## 3. API facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| `Link.Menu` props: `title`, `subtitle`, `icon`, `image`, `palette`, `inline`, `destructive`, `elementSize`, `children`; "Only `Link.MenuAction` and `Link.Menu` components are allowed as children"; iOS only | `expo/node_modules/expo-router/build/link/elements.d.ts:102-195` |
| `Link.MenuAction` props: `title`, `icon` (SF Symbol), `destructive`, `disabled`, `hidden`, `isOn`, `subtitle`, `onPress`, `discoverabilityLabel`, `unstable_keepPresented` | same file `:5-101` |
| A `Link` with a `Link.Menu` or `Link.Preview` and **no `Link.Trigger` throws** in development | `.../link/LinkWithPreview.js:126-131` |
| The menu path is taken only when `process.env.EXPO_OS === 'ios'` and a child is a `Link.Menu` (or a `Link.Preview` on an internal link) | `.../link/ExpoLink.js:85,104-106` |
| The native views need the New Architecture (`global.RN$Bridgeless === true`) and not tvOS | `.../link/preview/native.js:69` |
| `replace` links are refused with a preview or menu | `.../link/LinkWithPreview.js:104-111` |

**No dismiss call exists.** `grep -i "dismiss\|close\|onOpen\|willOpen\|onMenu"` over `link/elements.d.ts`,
`link/Link.d.ts`, `link/NativeMenuContext.d.ts` and `link/preview/native.d.ts` found no public prop, method or
event that closes an open menu from JavaScript, and none that reports "menu will open" (the internal native view
has `onPreviewWillClose` and `onPreviewDidClose`, `link/preview/native.d.ts:44-45`, for previews only and not
exported through `Link`). So the app cannot close the menu
when it goes to the background; the only JavaScript lever is to unmount the `Link` (tried in step 4).

## 4. Files to add in the worktree (never merged)

### 4.1 `WT/expo/features/spike/S4bRows.tsx` (new)

```tsx
/**
 * SPIKE S4b, throwaway. Rows with a press-and-hold menu. The label is synthetic and easy to find in a screenshot.
 * unmount=1: the rows are taken out of the tree while Gas is in the background or locked (the GuardedModal
 * idea, AppLock.tsx:172-177), to see whether that also takes the lifted row and its menu off the screen.
 * preview=1: adds Link.Preview, the larger lifted surface (the plan allows previews on public Library pages only).
 */
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Link, Stack, useLocalSearchParams, type Href } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { useLock } from "../AppLock";

export const S4B_LABEL = "SPIKE-PRIVATE-LABEL 7Q4";
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function S4bRows({ where }: { where: string }) {
  const t = useTheme();
  const q = useLocalSearchParams();
  const { locked, hidden } = useLock();
  const unmount = one(q.unmount) === "1" && (locked || hidden);
  const preview = one(q.preview) === "1";
  const said = (what: string) => console.log(`[S4b] ${what}`);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingTop: 72 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={{ ...textRoles.body, color: t.text }}>{`S4b ${where} · locked=${locked} hidden=${hidden} unmount=${one(q.unmount) ?? "0"}`}</Text>
      {unmount
        ? null
        : [1, 2, 3, 4].map((n) => (
            <Link key={n} href={`/spike/s4-detail?n=${n}` as Href} asChild>
              <Link.Trigger>
                <Pressable
                  accessibilityRole="button"
                  style={{ minHeight: 72, padding: 16, borderRadius: 22, backgroundColor: t.surface, justifyContent: "center" }}
                >
                  <Text style={{ ...textRoles.body, fontWeight: "600", color: t.text }}>{`${S4B_LABEL} row ${n}`}</Text>
                  <Text style={{ ...textRoles.body, color: t.muted }}>Press and hold for the menu</Text>
                </Pressable>
              </Link.Trigger>
              {preview ? <Link.Preview /> : null}
              <Link.Menu title={`Menu title ${n}`}>
                <Link.MenuAction title="Open" icon="arrow.up.right" onPress={() => said(`open ${n}`)} />
                <Link.MenuAction title="Edit" icon="pencil" onPress={() => said(`edit ${n}`)} />
                <Link.MenuAction title="Delete" icon="trash" destructive onPress={() => said(`delete ${n}`)} />
              </Link.Menu>
            </Link>
          ))}
      <View style={{ height: 400 }} />
    </ScrollView>
  );
}
```

Notes for the builder:
- `useLock` is exported at `expo/features/AppLock.tsx:38` and gives `locked` and `hidden`
  (used at `:166`, `:230`).
- If `Link asChild` with `Link.Trigger` fails (an error about a single child), drop `asChild` and put a `Text`
  inside `Link.Trigger` instead of the `Pressable`; say so in the result, since C3.5's `PreviewLink` is planned
  as `<Link asChild>`.
- `/spike/s4-detail` is S4's page; if S4's files are not in the worktree, point `href` at `/library`.
- The menu's own title is "Menu title n", not the private label, so the test is about the **lifted row**.

### 4.2 Two route files (new)

`WT/expo/app/spike/s4b.tsx` (a public route: covered in the background only)

```tsx
import S4bRows from "../../features/spike/S4bRows";
export default function SpikeS4b() { return <S4bRows where="public route /spike/s4b" />; }
```

`WT/expo/app/(tabs)/log/spike-s4b.tsx` (under `log`, a private route: covered while locked too, and inside
native tabs)

```tsx
import S4bRows from "../../../features/spike/S4bRows";
export default function SpikeS4bLog() { return <S4bRows where="private route /log/spike-s4b" />; }
```

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S4b

Nothing beyond the planned stack (expo-router's own native module, already linked). A dev client is enough.
Run on the candidate build (expo-router 58.1.2) since C3.5 ships on it.

## 6. Steps on the simulator

Devices: "iPhone 17 Pro" `2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2) and "iPhone 18 Pro Max"
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2); "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2) for
step 1 only. Boot, open the dev client and unlock as in `scripts/native-check.sh:19-25`.

A long press and Home need a driver: the session's iOS Simulator tool (`tap` with `duration: 0.8`,
`button HOME`, the app switcher as a 500-pt swipe up from the bottom edge over 1 s), or a person at the Simulator
window (press and hold with the mouse; Home and App Switcher are in the Simulator's Device menu).

```sh
U=2599DBB5-369A-4868-B6E3-AF52C120ABA5; OUT=<the lead's scratch dir>/s4b; mkdir -p "$OUT"
shot() { xcrun simctl io $U screenshot "$OUT/$1.png"; }
xcrun simctl openurl $U "gas-anesthesia://spike/s4b"
```

1. **The menu opens.** Press and hold row 2 for 0.8 s. `shot 1_menu_open`. The row lifts, the rest blurs, the
   menu shows "Menu title 2", Open, Edit, Delete (Delete in red). Tap Edit: Metro prints `[S4b] edit 2`, the
   menu closes, no navigation. A plain tap on row 2 opens the detail page. Record anything else.
2. **Home with the menu open (the test).** Press and hold row 2; with the menu open press Home. Open the app
   switcher. `shot 2_switcher`. Zoom into Gas's card: **is "SPIKE-PRIVATE-LABEL 7Q4" readable?** Also note
   whether the card shows the cover (a plain page) with the lifted row on top, the menu alone, or the cover only.
3. **Return.** Tap Gas's card. `shot 3_returned` at once. Is the menu still open? Is the row still lifted?
4. **The unmount idea.** `xcrun simctl openurl $U "gas-anesthesia://spike/s4b?unmount=1"`. Repeat step 2:
   `shot 4_switcher_unmount`. Is the label gone from the card? Then return: `shot 4_returned`; is a menu left
   hanging with no row under it?
5. **Private route, locked.** `xcrun simctl openurl $U "gas-anesthesia://log/spike-s4b"` (send the Face ID match
   if the cover asks: `xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit_Sim.pearl.match`). Set the lock
   to 1 minute in Preferences (`AppLockSettings`, `expo/features/AppLock.tsx:291`; timeouts at
   `expo/content/appLock.ts:10`). Open the menu on row 2, press Home, wait 70 s, reopen Gas and **do not** send
   the match. `shot 5_locked`. The unlock card must be all there is: **is the lifted row or the menu drawn above
   the cover, with the label readable?** Repeat with `?unmount=1`: `shot 5_locked_unmount`.
6. **With a preview.** `xcrun simctl openurl $U "gas-anesthesia://spike/s4b?preview=1"`; repeat step 2:
   `shot 6_switcher_preview`. (The plan does not put previews on private rows; this records what a preview
   would leak if one were added by mistake.)
7. **Control Center and the notification shade.** With the menu open, pull the notification shade down (a swipe
   from the top edge) and let it go: does the menu survive, and is the label visible behind the shade's blur?
   One shot each. These do not send the app to the background (`inactive` only), so the cover's `hidden` state
   decides: note what the first line of the page says after.

**iOS 18: open until the owner installs the runtime.** Context menus exist on iOS 18 and the lift looks
different (no glass); steps 1, 2 and 5 on "Gas 18".

## 7. What to measure

| Measure | How | Recorded as |
|---|---|---|
| Label readable in the switcher card, menu open | step 2 PNG, by eye at 100% zoom | yes or no, per device |
| The same with `unmount=1` | step 4 | yes or no |
| Label or menu above the locked cover | step 5 | yes or no, with and without unmount |
| Menu state on return | step 3 | still open, closed, or orphaned |
| Preview leak | step 6 | yes or no |

To make "readable" checkable by a second person: crop Gas's card from the PNG and keep it beside the result
(`sips -c <h> <w> --cropOffset <y> <x> in.png --out card.png`, or any image tool).

## 8. Go / no-go

From the plan (§3.3, and C3.5: menus "on case and log rows only if S4b passed"):
- **Go** (menus on private rows): the label is **not** readable in the app-switcher card with a menu open, and
  nothing of the row or menu is drawn above the cover on a locked private route, on iOS 26.2 **and** 27.2,
  either as the system behaves or with `unmount=1` leaving no orphaned menu on return.
- **No-go**: the label is readable in any of those shots. Then private rows (case cards on Today and Plan, log
  rows) keep swipe and gain a "more" button; menus go on Library rows only.
- **Open, not a pass,** until the same is seen on the owner's phone: the simulator's switcher snapshot is taken
  by the same system code, but B-14b's evidence has always been the phone (rules-block rule 16).

No number is needed: one readable label is a fail.

## 9. What the simulator cannot show (phone list)

- The real app-switcher snapshot on a phone, including the moment of the snapshot on a slow device.
- A menu open while the phone locks by itself (auto-lock): the simulator has no auto-lock (plan §5 item 10).
- VoiceOver: whether the menu's actions are announced and whether the row is still reachable
  (expo/expo#54251 reports the trigger, or the whole wrapped row, missing from the accessibility tree when a link
  has a preview). This alone can rule menus out: a row VoiceOver cannot reach is worse than no menu.
- Screen recording and AirPlay mirroring of an open menu.

## 10. Upstream issues read for this spike (bodies read 24 Dec 2026 with `gh issue view`)

| Issue | State | Why it matters here |
|---|---|---|
| expo/expo#54251 | open (umbrella, severity medium) | Link Preview triggers missing from the iOS accessibility tree; in one report the whole wrapped row disappears. Rule 22 (every gesture has a button) does not help if the row itself is unreachable: phone check before any menu ships |
| expo/expo#53334 | open, sdk-58, severity medium | A `Link.Preview` inside a `flexDirection: 'row'` parent lays the previewed screen out thousands of points wide at first, which crashed an app: keep `PreviewLink` out of row containers, or give the preview a width |
| expo/expo#39557 | open, accepted | A link preview opens the page prematurely on pages that use local search params |
| expo/expo#47808 | open, sdk-57 | Tapping through a preview pushes a duplicate screen when the destination is inside a nested route group; Back lands on the leftover copy. Library pages are under `(tabs)/library`, a nested group |
| expo/expo#55397 | open, sdk-58 | A preloaded screen (a preview preloads) keeps the previous screen visible about 0.4 s under transparent stack screens |

No open issue was found about a context menu staying open, or its lifted view staying visible, when the app
goes to the background (searches on expo/expo: "Link.Menu", "Link.Menu context menu", "Link.Preview"; 24 Dec
2026). That is absence of a report, not evidence that it is safe.
