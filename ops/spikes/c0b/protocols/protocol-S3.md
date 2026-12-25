# Spike S3: one native sheet (decides unit C3.6)

> **Integrator's corrections, 24 Dec (`check-materials.md` item 7).** Link B was not "today's way": `router.dismissTo`
> "will instead replace the current screen" when the href is not in the stack
> (`expo-router/build/global-state/router.d.ts:57-59`), and the spike's landing page never is. Link B2 is added with
> the app's real case, a target inside the tabs. Section 4.1 now points at the one `SHEET_SCREENS` array shared with the
> keyboard part. The taps in step 7 use React Native's `Pressable`, not `features/Pressable.tsx`, so the app's bounce
> guard is not in play: the counts are raw platform behaviour.

Written 24 Dec 2026 by a read-only prep agent (the "materials" family). Nothing here was run. Code was checked
against the **installed** package source in `expo/node_modules` (expo-router 58.0.35, react-native-screens
4.31.0) and the app's own files; file:line is given. `WT` is the throwaway worktree's root. Synthetic text only.

**History of this file.** It was first written at about 18:37, overwritten at 18:44 by the motion-family agent
(which then left a notice here and moved its own part to `protocol-S3-keyboard.md`), and written again from the
same content at about 18:50. This is the sheets part of S3. The keyboard-controller part is
**`protocol-S3-keyboard.md`** in this folder (its route is `expo/app/spike/s3kc.tsx`). The integrator read both files on 24 Dec: they do not overlap except in
the `SHEET_SCREENS` constant (section 4.1).

## 1. Question

Can the log sheet (today a drawn sheet inside a React Native `Modal`) be a native form sheet with **two detents
and a grabber**, wrapped in `GuardedSheet`, with the **discard guard** still stopping a swipe-down on a dirty
draft, and can **a link inside the sheet land on a visible page** (not under the sheet)? The plan's S3 row adds
"keyboard-controller inside it": see §9.

## 2. What the app does today (read, with file:line)

- One native sheet exists: `/capture`, `presentation: "formSheet"`, grabber, `sheetAllowedDetents: [1]`
  (`expo/app/_layout.tsx:54-63`). The root stack fixes the presentation when it mounts (`_layout.tsx:49-52`,
  `expo/content/shell.ts:14-15`), so a sheet route is declared in the root layout, not in the page.
- The log sheet is drawn: `features/LogFlow.tsx` uses `CaseEditorSheet` with no `nativeSheet`, which renders a
  `GuardedModal` (`expo/features/CaseEditorSheet.tsx:340,513-521`; `GuardedModal` at
  `expo/features/AppLock.tsx:172-177` unmounts while covered or unfocused).
- `GuardedSheet` (`expo/features/AppLock.tsx:224-256`): draws a blank page while Gas is in the background, the
  unlock card with "Crisis protocols" and "Tools in the room" while locked, else the children. Its buttons call
  `onLeave` then `router.dismissTo(...)`. States come from `sheetCover` (`expo/content/appLock.ts:95-101`).
- Discard guard on the native sheet: `usePreventRemove(...)` returns `allowLeave`
  (`expo/features/CaseEditorSheet.tsx:185-192`); the gesture is switched off during a save with
  `navigation.setOptions({ gestureEnabled })` (`expo/features/useSheetGesture.ts:10-18`).
- **The known fault a link must avoid:** "react-native-screens shows a screen pushed after a presented sheet
  under that sheet", so today every link from the sheet holds the draft, lets the guard go and calls
  `router.dismissTo(href)`, which pops back to the tabs (`expo/features/CaseEditorSheet.tsx:222-240`). A deep link
  that arrives while the sheet is up is routed the same way (`expo/content/sheetOpener.ts:14-42`,
  `expo/app/+native-intent.tsx:9-19`).
- Lock timeouts are 1, 5 or 15 minutes (`expo/content/appLock.ts:10`).

## 3. API facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| `presentation: 'formSheet'` | `expo/node_modules/expo-router/build/react-navigation/native-stack/types.d.ts:642` |
| `sheetAllowedDetents?: number[] \| 'fitToContents'`, ascending fractions, default `[1.0]`; "Works only when `presentation` is set to `formSheet`" | same file `:661` and the comment above it |
| `sheetInitialDetentIndex?: number \| 'last'` | `:700` |
| `sheetGrabberVisible?: boolean` (iOS) | `:708` |
| `sheetLargestUndimmedDetentIndex?: number \| 'none' \| 'last'`; "On iOS, the native implementation might resize the sheet w/o explicitly changing the detent level, e.g. in case of keyboard appearance" | `:727` and the comment above it |
| `sheetExpandsWhenScrolledToEdge?: boolean` (iOS, default true) | `:679` |
| `sheetCornerRadius?: number` | `:688` |
| Event `sheetDetentChange` with `{ index, stable }`; on iOS `stable` is always true | `:30-42` |
| `unstable_sheetFooter` exists and is marked unstable: not used | `:822` |
| `sheetBackgroundEffect?: 'automatic' \| 'color'` is a react-native-screens prop | `expo/node_modules/react-native-screens/src/types.tsx:477`; **not** found in expo-router's `NativeStackNavigationOptions` by `grep` (it would need `unstable_nativeProps`, `types.d.ts:395`): not used here |
| `usePreventRemove(preventRemove, callback, options): () => void`; the callback gets `{ data: { action }, repeat }` | `expo/node_modules/expo-router/build/react-navigation/core/usePreventRemove.d.ts:9-47`, exported at `build/exports.d.ts:33` |
| `router.dismiss(count?)`, `router.dismissTo(href)`, `router.dismissAll()`, `router.canDismiss()` | `expo/node_modules/expo-router/build/global-state/router.d.ts:55-70` |

**Names the plan uses that are not API names:** "detents" is `sheetAllowedDetents`; "grabber" is
`sheetGrabberVisible`; "a dirty-state guard" is `usePreventRemove`. `GuardedSheet` is the app's own component.

## 4. Files in the worktree (never merged)

### 4.1 Edit `WT/expo/app/_layout.tsx` lines 54 to 63: declare the spike sheet beside `/capture`

Replace the `SHEET_SCREENS` constant with an array (module-level, so `MotionStack`'s memo still holds). The keyboard
part registers `spike/s3kc` in the same constant: use the merged three-entry array in `protocol-S3-keyboard.md`
section 3.6. This file's own two entries, for reference:

```tsx
const SHEET_SCREENS = nativeSheetOn(Platform.OS, NATIVE_SHEET)
  ? [
      <Stack.Screen
        key="capture"
        name="capture"
        options={{
          presentation: "formSheet",
          sheetGrabberVisible: true,
          sheetAllowedDetents: [1],
        }}
      />,
      // SPIKE S3, throwaway: two detents, opening at the lower one.
      <Stack.Screen
        key="spike-s3-sheet"
        name="spike/s3-sheet"
        options={{
          presentation: "formSheet",
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.5, 1],
          sheetInitialDetentIndex: 0,
        }}
      />,
    ]
  : null;
```

The screen name `spike/s3-sheet` follows the app's own nested names (`expo/app/appstore/_layout.tsx:84,88` use
`crisis/index`). If the router warns that no route is named `spike/s3-sheet`, read the warning for the name it
expects and use that.

### 4.2 `WT/expo/features/spike/s3clock.ts` (new)

```ts
/** SPIKE S3, throwaway: when the link was tapped, and a link the page under the sheet should open. */
export const s3 = { tappedAt: 0, how: "", pending: "" };
```

### 4.3 `WT/expo/app/spike/s3.tsx` (new): the page under the sheet

```tsx
import React, { useCallback } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { Stack, useFocusEffect, useRouter, type Href } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { s3 } from "../../features/spike/s3clock";

export default function SpikeS3() {
  const t = useTheme();
  const router = useRouter();
  // Strategy "focus": the sheet dismissed itself and left a link; open it when this page is in front again.
  useFocusEffect(
    useCallback(() => {
      if (!s3.pending) return;
      const href = s3.pending;
      s3.pending = "";
      console.log(`[S3] under-page focused ${Math.round(performance.now() - s3.tappedAt)} ms after the tap`);
      router.push(href as Href);
    }, [router]),
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingTop: 80 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={{ ...textRoles.body, color: t.text }}>S3 under-page. Synthetic.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/spike/s3-sheet" as Href)}
        style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 16, borderRadius: 12, backgroundColor: t.accent }}
      >
        <Text style={{ ...textRoles.body, fontWeight: "600", color: t.onAccent }}>Open the sheet</Text>
      </Pressable>
      {Array.from({ length: 20 }, (_, i) => (
        <Text key={i} style={{ ...textRoles.body, color: t.muted }}>{`Under-page row ${i + 1}`}</Text>
      ))}
    </ScrollView>
  );
}
```

### 4.4 `WT/expo/app/spike/s3-sheet.tsx` (new): the sheet

```tsx
import React, { useEffect, useState } from "react";
import { Alert, Keyboard, Pressable, ScrollView, Text, TextInput } from "react-native";
import { useNavigation, usePreventRemove, useRouter, type Href } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { GuardedSheet } from "../../features/AppLock";
import { s3 } from "../../features/spike/s3clock";

const LANDING = "/spike/s3-landing";

export default function SpikeS3Sheet() {
  const t = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const [text, setText] = useState("");
  const [detent, setDetent] = useState("not reported yet");
  const dirty = text.length > 0;

  // The discard guard, as CaseEditorSheet.tsx:185-192 does it. `allowLeave` lets one leave through.
  const allowLeave = usePreventRemove(dirty, ({ data, repeat }) => {
    console.log(`[S3] removal blocked: ${data.action.type}`);
    Keyboard.dismiss();
    Alert.alert("Discard this draft?", undefined, [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => (setText(""), repeat()) },
    ]);
  });

  useEffect(
    () =>
      // The event is in NativeStackNavigationEventMap (native-stack/types.d.ts:37); useNavigation is untyped here.
      (navigation as any).addListener("sheetDetentChange", (e: { data: { index: number; stable: boolean } }) => {
        console.log(`[S3] detent ${e.data.index} stable=${e.data.stable}`);
        setDetent(String(e.data.index));
      }),
    [navigation],
  );

  const go = (how: string, run: () => void) => {
    s3.tappedAt = performance.now();
    s3.how = how;
    console.log(`[S3] link tapped: ${how}`);
    run();
  };
  const row = (title: string, onPress: () => void) => (
    <Pressable
      key={title}
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 16, borderRadius: 12, backgroundColor: t.raised }}
    >
      <Text style={{ ...textRoles.body, fontWeight: "600", color: t.accent }}>{title}</Text>
    </Pressable>
  );

  return (
    <GuardedSheet onLeave={allowLeave}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: t.bg }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        <Text style={{ ...textRoles.body, color: t.text }}>
          {`S3 sheet. Detent index: ${detent}. Draft: ${dirty ? "dirty" : "clean"}.`}
        </Text>
        <Text style={{ ...textRoles.body, color: t.text }}>SPIKE-PRIVATE-DRAFT 7Q4 (must never show in the app switcher)</Text>
        <TextInput
          accessibilityLabel="Draft"
          value={text}
          onChangeText={setText}
          placeholder="Type to make the draft dirty"
          placeholderTextColor={t.muted}
          style={{ ...textRoles.body, color: t.text, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: t.line }}
        />
        {/* A: a plain push. Expected from CaseEditorSheet.tsx:223-225: the page opens UNDER the sheet. */}
        {row("Link A: push", () => go("push", () => router.push(LANDING as Href)))}
        {/* B: dismissTo a page that is NOT in the stack. Corrected: router.d.ts:57-59 says it then replaces the
            current screen, so the sheet is replaced by the landing page and Back returns to the under-page. */}
        {row("Link B: dismissTo (target not in the stack)", () => go("dismissTo", () => (allowLeave(), router.dismissTo(LANDING as Href))))}
        {/* B2: today's way in the app (AppLock.tsx:232-235, CaseEditorSheet.tsx:237-240): the target is inside the
            tabs, which are under everything, so dismissTo pops back to them. No LANDED line: judge by eye and Back. */}
        {row("Link B2: dismissTo the Library tab", () => go("dismissTo-tabs", () => (allowLeave(), router.dismissTo("/(tabs)/library" as Href))))}
        {/* C: close only the sheet, then the page under it pushes when it is focused again. */}
        {row("Link C: dismiss, then push on focus", () =>
          go("dismiss+focus", () => {
            s3.pending = LANDING;
            allowLeave();
            router.dismiss();
          }),
        )}
        {/* D: close only the sheet and push in the same handler: react-native-screens#5245 and expo/expo#51740
            report a second presentation lost while a sheet is still closing. */}
        {row("Link D: dismiss and push at once", () =>
          go("dismiss+push", () => {
            allowLeave();
            router.dismiss();
            router.push(LANDING as Href);
          }),
        )}
        {row("Cancel (goes through the guard)", () => router.dismiss())}
        {Array.from({ length: 24 }, (_, i) => (
          <Text key={i} style={{ ...textRoles.body, color: t.muted }}>{`Sheet row ${i + 1}`}</Text>
        ))}
        <Text style={{ ...textRoles.body, color: t.text }}>SHEET LAST ROW</Text>
      </ScrollView>
    </GuardedSheet>
  );
}
```

### 4.5 `WT/expo/app/spike/s3-landing.tsx` (new)

```tsx
import React, { useLayoutEffect, useState } from "react";
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { s3 } from "../../features/spike/s3clock";

export default function SpikeS3Landing() {
  const t = useTheme();
  const [ms, setMs] = useState(0);
  useLayoutEffect(() => {
    const d = Math.round(performance.now() - s3.tappedAt);
    console.log(`[S3] landing laid out via ${s3.how} after ${d} ms`);
    setMs(d);
  }, []);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: t.bg }}>
      <Stack.Screen options={{ headerShown: true, headerTitle: "Landed" }} />
      <Text style={{ ...textRoles.body, color: t.text }}>{`LANDED via ${s3.how} · ${ms} ms`}</Text>
    </View>
  );
}
```

Notes for the builder:
- `t.accent`, `t.onAccent`, `t.raised`, `t.line`, `t.muted`, `t.text`, `t.bg` are palette keys
  (`expo/constants/theme.ts:113-125`).
- Link B's target is a root-stack page that is not in the stack, so `dismissTo` replaces the sheet with it
  (`router.d.ts:57-59`); step 5 records what that looks like. Link B2 is the app's own case.
- To time B2, add to a layout effect of the Library tab's root, in the worktree only, the two lines that
  `s3-landing.tsx` has (`console.log` of `performance.now() - s3.tappedAt` when `s3.how === "dismissTo-tabs"`).

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S3

- Nothing for §6 below: react-native-screens and expo-router are already linked.
- For the keyboard part (`protocol-S3-keyboard.md`): **`react-native-keyboard-controller` 1.22.7** (Expo 58.1.5's
  pin, read from `https://unpkg.com/expo@58.1.5/bundledNativeModules.json`) in the prebuild, and the Reanimated
  stub lifted in the worktree. That package's API was **not read** by this agent.

## 6. Steps on the simulator

Devices: "iPhone 17 Pro" `2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2) first, then "Gas SE"
`4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667) and "iPhone 18 Pro Max"
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2). Boot, open the dev client and unlock as in
`scripts/native-check.sh:19-25` (bundle id `app.rork.anesthassist-medical-suite.dev`). Keep Metro's log; every
measurement prints a `[S3]` line.

```sh
U=2599DBB5-369A-4868-B6E3-AF52C120ABA5; OUT=<the lead's scratch dir>/s3; mkdir -p "$OUT"
xcrun simctl openurl $U "gas-anesthesia://spike/s3"
```

1. **Detents.** Tap "Open the sheet". Shot `1_half.png`: the sheet rests at half height with a grabber, the
   under-page dimmed. Drag the grabber up: Metro prints `[S3] detent 1 stable=true`, shot `2_full.png`. Drag down
   to half: `[S3] detent 0`. Scroll the sheet's list at half: it should grow to full first
   (`sheetExpandsWhenScrolledToEdge`, default true); note what happens.
2. **Keyboard at half.** In the Simulator's I/O menu turn off the hardware keyboard so the software one shows.
   At half, tap the field. Shot `3_keyboard_half.png`. Record: does the sheet grow, is the field above the
   keyboard, does a `sheetDetentChange` fire (the type comment says iOS may resize without one)? Dismiss the
   keyboard: does the sheet return to half?
3. **Clean dismiss.** With an empty draft, swipe the sheet down from half: it closes, no alert.
4. **Dirty guard.** Open, type "abc", swipe down from half, then from full, then tap "Cancel (goes through the
   guard)". Each time: Metro prints `[S3] removal blocked: ...`, the alert shows, the sheet is still up and the
   text is still "abc" after "Keep editing". Then "Discard": the sheet closes. Shot `4_guard.png` of the alert.
5. **Links, clean draft**, each from a fresh open, at half and again at full; record a screen video for A and D
   (`xcrun simctl io $U recordVideo --codec=h264 $OUT/linkA.mp4`, Ctrl-C to stop):
   - A push: is "LANDED" visible, or is the sheet still on top? (expected: under the sheet)
   - B dismissTo (target not in the stack): "LANDED via dismissTo · N ms" visible; press Back: where does it land?
     (expected from the type comment: the under-page, because the sheet was replaced)
   - B2 dismissTo the Library tab: is the Library tab in front with no sheet and no under-page left in the stack
     (Back does nothing)? This is the path the app uses today.
   - C dismiss, push on focus: "LANDED via dismiss+focus · N ms" visible; Back returns to the under-page.
   - D dismiss and push at once: visible, under, or nothing (the stuck state of expo/expo#51740)?
   Do each five times; write down N from Metro.
6. **Links, dirty draft.** Type "abc", tap Link B, then Link C: the page must open with no alert (the handler
   calls `allowLeave()` first), as crisis must never be blocked by a draft (`AppLock.tsx:221-222`).
7. **Tap under a closing sheet.** Swipe the clean sheet down and, while it is closing, tap "Open the sheet" on
   the under-page twice quickly (expo/expo#52757). Record: one sheet, two, or a stuck stack.
8. **Lock cover in the background.** Sheet open at full, with "SPIKE-PRIVATE-DRAFT 7Q4" on screen. Press Home
   (simulator tool `button HOME`, or the Simulator's Device menu), open the app switcher (a 500-pt swipe up from
   the bottom edge held 1 s, or the Device menu), and take `xcrun simctl io $U screenshot $OUT/8_switcher.png`.
   **The string must not be readable in the card.** Do it again at the half detent, where the under-page shows
   behind the sheet: `8_switcher_half.png`.
9. **Lock cover when locked.** In Preferences set the lock to 1 minute (`AppLockSettings`,
   `expo/features/AppLock.tsx:291`). Open the sheet at half, press Home, wait 70 s, reopen Gas, and do **not**
   send the Face ID match yet. Shot `9_locked.png`: the sheet shows the unlock card and the two buttons, not the
   draft. Tap "Crisis protocols": the crisis list opens and is visible (not under a sheet). Then send the match
   (`xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit_Sim.pearl.match`).
10. **A deep link while the sheet is up.** Sheet open and clean:
    `xcrun simctl openurl $U "gas-anesthesia://library"`. Record where it lands. (The spike sheet does not
    register with `content/sheetOpener.ts`; this shows the raw behaviour C3.6 has to route.)
11. **Largest text, SE.** `xcrun simctl ui $U content_size accessibility-extra-extra-extra-large` on the SE, step
    1 again. Shot `11_se_largest_half.png`: can the field and the first link be reached at half?
12. **Reduce Motion.** Turn it on in the simulator's Settings (Accessibility, Motion). `MotionStack.tsx:48` sets
    `animation: "none"`. Open and close the sheet and run Link C: note whether the sheet still slides and
    whether C still lands.

**iOS 18: open until the owner installs the runtime.** Then steps 1 to 5 and 8 on "Gas 18". Whether detents
behave the same there is not known until it is run.

## 7. What to measure

| Measure | How | Recorded as |
|---|---|---|
| Detent events | Metro `[S3] detent` lines against what was dragged | n matching of n drags |
| Guard | step 4 | blocked n of n; draft kept n of n |
| Link lands visible | step 5, by eye and from the video | visible n of 5 for each of A, B, C, D, at half and at full |
| Tap to landing layout | Metro `[S3] landing laid out via ... after N ms` | median of 5 per strategy |
| Switcher privacy | step 8 screenshots | string readable: yes or no, at full and at half |
| Locked cover | step 9 | card shown, draft hidden, crisis visible |

## 8. Go / no-go

From the plan (§3.3): "Every editor and info sheet is a native form sheet with a grabber and detents, wrapped in
`GuardedSheet` (B-14b) ... A link inside a sheet lands on a visible page." And C3.6: "the discard guard kept; an
exiting animation never keeps private text mounted under the cover."

- **Go** needs all of: the dirty guard blocks 100% of swipe-downs at both detents; at least one link strategy
  (B, B2, C or D) lands visible 5 of 5 at both detents on all three devices; the private string is not readable in
  the app switcher at either detent; the locked sheet shows the cover and Crisis opens visible.
- **No-go on detents only** (C3.6 keeps `[1]`, as `/capture` has today) if the guard holds at full but fails at
  half, or the keyboard at half hides the field with no way to reach it.
- **No-go on native sheets for the log flow** (C3.6 keeps the drawn sheet there) if the private string is
  readable in the switcher, or no link strategy lands visible.

Numbers the plan does not give; proposed here: tap to landing layout, median at most **700 ms** for the chosen
strategy (a sheet's closing animation is part of it). **Corrected:** "Back loses the page under the sheet" is true
of B2 (the app's way, the accepted cost recorded at `CaseEditorSheet.tsx:226-232`), not of B, whose Back returns to
the under-page. Say which of B and B2 passed; a pass of B alone says nothing about the app's own calls.

## 9. Keyboard-controller inside the sheet

The plan installs `react-native-keyboard-controller` "only if spike S3 passes **and** the engine is `reanimated`"
(plan §4). That part of S3 is the motion family's: **`protocol-S3-keyboard.md`**. Run this file's steps 1 to 12
first; the keyboard part can then be mounted inside this sheet (`WT/expo/app/spike/s3-sheet.tsx`) and steps 2
and 11 repeated.

## 10. What the simulator cannot show (phone list)

- The feel of the detent drag and whether a detent crossing wants a haptic (`detentCrossed`, plan §3.4).
- The software keyboard's real height on a phone.
- The real app switcher snapshot timing on a phone (step 8 is the simulator's; the phone check stays on the
  list, B-14b).
- Face ID itself (the simulator's match is a notification).
- VoiceOver focus when the sheet opens and when the guard's alert closes.

## 11. Upstream issues read for this spike (bodies read 24 Dec 2026 with `gh issue view`)

| Issue | State | Why it matters here |
|---|---|---|
| expo/expo#51740 | open, sdk-58, severity medium | A form sheet linked to in another tab while a sheet is still closing never appears and the stack stays stuck until reload: Link D and step 10 |
| expo/expo#52757 | open, sdk-58 | A tap under a form sheet that is still closing pushes a second copy: step 7 |
| react-native-screens#5245 | open | A form sheet does not present when another closes in the same render (sheet to sheet `replace`): C3.6 must not chain two sheets in one handler |
| react-native-screens#4769 | open | A form sheet with a native header sizes its ScrollView to the full sheet, last rows unreachable: the spike sheet has no native header; check "SHEET LAST ROW" is reachable at full |
| react-native-screens#4726 | open | The tab's inset override reaches into form sheets, so content shifts by the header height depending on mount timing |
| react-native-screens#3660 | open | Buttons dead in a form sheet with `headerTransparent: true` and `contentInsetAdjustmentBehavior="automatic"`: do not combine them in C3.6 |
| react-native-screens#5408 | open | iOS 27.1, iPhone Duo only (an iPhone 17 on iOS 27.0 was not affected): a form sheet whose root is a ScrollView cannot be dragged down from its content; the grabber still works. Try the drag from the list on the iOS 27.2 device |
| react-native-screens#4331 | open, Android | `usePreventRemove` does not stop a form sheet's gesture on Android: Gas's native sheet is iOS only (`content/shell.ts:21-23`) |
