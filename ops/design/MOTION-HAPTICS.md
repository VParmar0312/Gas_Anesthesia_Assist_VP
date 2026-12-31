# Motion, haptics and feel (Y-07)

Written 11 Dec 2026 (117th run); sections 1 to 3 rewritten on 29 Dec 2026 from the code of T-C3.1 and T-C3.2. The one specification of motion and haptics, with the rules every new screen follows. Sources: Apple
Human Interface Guidelines (Motion; Playing haptics; Feedback), WCAG 2.2 SC 2.3.3 (Animation from Interactions) and the
clinical context of `ops/design/IA.md` §1 (gloved hands, interruptions, a crisis now and then).

## 1. Principles

1. **Quiet and fast.** Motion only shows where something came from or went; nothing decorative, nothing that delays a
   tap. In the OR a screen that is still animating is a screen that cannot be read.
2. **The system decides first.** Reduce Motion turns movement off everywhere (B-13); System Haptics off silences Gas
   (iOS suppresses the generator); Gas's own Haptics switch silences it too.
3. **Haptics confirm the case log.** The strong patterns mean "your record changed" (success) or "it did not"
   (error), so they keep that meaning. A light tap or a tick answers the finger and says nothing about the record.
4. **Never the only signal.** Every haptic has a visible counterpart (a notice, a changed button), because the web
   preview has none and some phones have them off.
5. **Nothing that leads to Crisis depends on the motion engine** (T-C3.1). On the crisis pages, and on every control that
   opens one, a press is an immediate dim and a message is there at once (`StaticScope`, `features/CrisisWay.tsx`).
6. **No clinical number moves** (design rule 15): no dose, rate, volume, weight or calculator result is handed to a motion.

## 2. Motion

One engine draws all of it, chosen when the app is built (`GAS_MOTION_ENGINE`: `legacy`, React Native's Animated, by default;
or `reanimated`). Every time and curve is a token (`constants/theme.ts`); no file writes its own.

| Token | Value |
|---|---|
| `pressMs`, `exitMs`, `settleMs`, `swapMs`, `expandMs`, `fillMs`, `sweepMs` | 90, 120, 160, 180, 200, 240, 480 ms |
| `staggerMs`, `staggerCap`, `foldDelayMs` | 60 ms, 6 items, 600 ms (a wait, not a movement) |
| Curves | `enter` (fast, then slow), `exit` (slow, then fast), `move` (slow at both ends), `linear` |
| Springs (stiffness, damping) | `press` 400, 40; `move` 260, 30; `pop` 300, 28; `toss` 250, 27 |

### The press

One component, `PressableScale` (`components/ui/PressableScale.tsx`), for every control outside the v1.0.0 screens. The one
exception is the year's picture (`features/log/YearInGas.tsx`): an image that asks where it was touched, not a control.

| Look | Where | What moves | Reduce Motion | Crisis page, or no engine |
|---|---|---|---|---|
| Dim (the default) | Chips, bar buttons, quiet buttons, small controls | Opacity 1 → 0.75, 90 ms, `enter`; back on the `press` spring | the same two looks, at once | at once |
| `scale` | Cards, tiles, filled buttons | The dim, and 3% smaller | at once | the dim alone, at once |
| `highlight` | Rows of a grouped list, the log entry's fields and its Emergency switch among them | The row's ground turns `raised` to the sides of its surface: 90 ms, `enter`; out 160 ms, `exit`. The words keep their opacity | at once | the dim, at once |

- In OR-dim a row dims instead: there `raised` is 1.08:1 on the surface, too little to see. Everywhere else it is 1.23:1 (light)
  or 1.17:1 (dark), and the same in increased contrast, so the ground turns and the words keep their full contrast. On the held
  ground muted text is 5.16:1 in light and 7.32:1 in dark, and 12.4:1 or more in increased contrast.
- A row that stands in from the sides of its surface says how far (`highlight={16}`, `SwitchRow bleed`, `PanelRows bleed`), so the
  ground reaches them. Rows flush with a card draw no corner of their own; the card cuts the ground at its own.
- Disabled is half opacity. `busy` says when to dim in its place, for a control that is off for another reason and says so;
  `restOpacity` is for a control with a rest of its own (a check box, a source badge).
- The ground is mounted by a row's first press, so a list at rest holds nothing for it.
- The press tells the bounce guard (`components/ui/useLeaveGuard.ts`, 500 ms) before anything else. The wait starts when the
  control starts to leave, not when its motion is over.

### Messages and content

| Where | What moves | Duration and curve | Reduce Motion, crisis page | Code |
|---|---|---|---|---|
| Push and pop between screens | Native slide | the system's | none: the screen swaps | `components/ui/MotionStack.tsx`, `app/appstore/_layout.tsx` |
| Tab change | Nothing | at once | at once | `app/(tabs)/_layout.tsx` |
| A message (toast) comes | Opacity 0 → 1 | 160 ms, `enter` | at once | `components/ui/Toast.tsx` |
| A case is logged (the receipt) | Opacity, and up 8 pt; its check pops from 0.6 | `move` spring; `pop` spring | at once | `Toast` with `receipt` |
| A message leaves | Opacity 1 → 0. It takes the touches on it, does nothing for them or for a key (Return on an Undo that still has the focus), and is not read out | 120 ms, `exit` | at once | `MotionLeave`; `MessageFooter` for a pinned footer |
| A message on the OR tab's case leaves | Nothing: the next one may be there, and two would cover the Crisis row (D-74) | at once | at once | `features/case/CasePage.tsx`, `features/log/NotMine.tsx` |
| A notice that answers a tap; an opened fold | Opacity 0 → 1 | 160 ms, `enter` | at once | `Appear`, `Notice appear` |
| A page whose loading shape was drawn first | Opacity 0 → 1, once. What was read in time is simply there | 160 ms, `enter` | at once | `useShapeDrawn`, Screen `arrived`: Account only |
| A chevron turns; a rail fills | Turn; fill | 200 ms, `move`; 240 ms, `enter` | at once | `components/flow/SectionMotion.tsx`, `Appear.tsx` |
| A line is ticked | The box fills and its check pops from 0.6; unticked, both fade. The words turn muted at once | 90 ms, `enter`, and the `pop` spring; out 90 ms, `exit` | at once | `MotionTick` in `components/flow/TodoItem.tsx` |
| The last line of a section is ticked | A check pops where the count stood and stays 600 ms (`foldDelayMs`), then the section folds. From AX1 the count stays | `pop` spring | folds at once, no check | `MotionComplete` in `components/flow/ChecklistSection.tsx` |
| A section or a fold opens or closes | What is under it takes its new place at once; the content fades in and the chevron turns | 160 ms, `enter`; 200 ms, `move` | at once | `MotionFold`, `Appear` |
| A segment is chosen | One thumb travels to it, at the new width from the start and never outside the track; it is there only on the way. No haptic. Stacked or wrapped, the segment is filled at once | `move` spring | at once | `MotionSlide` in `components/ui/Segmented.tsx` |
| Cases and Progress on the Log tab | The new body is there at once under a veil in the page's colour, which goes. Off from font scale 1.35. The case page's body is cut, as it holds doses | 180 ms, `enter` | at once | `MotionSwap` in `app/(tabs)/log/index.tsx` |
| A question of the log sheet is answered, or a row of the entry is opened or left | The old card goes up 8 pt and out; when it is gone the next one rises 8 pt. The old one takes the touches on it and does nothing; the new one takes none until it can be seen. VoiceOver is moved to the new question, and while it runs nothing moves. The sheet goes to its top in the same frame, with no animation, so the next question or the entry starts at its first line; four questions or more together stay where they are The sheet's title is that of the card that is seen: it changes once the old one has gone (`onHere`). In a sheet that is scrolled down the old card leaves from where it was seen (`ScrolledBy`). | 120 ms, `exit`, then 120 ms, `enter` | at once | `MotionAdvance` in `features/LogFlow.tsx` |
| "Log case is below" is pressed | The sheet scrolls down by 0.6 of a view, no further than its end. The words come and go with no motion | the system's scroll | at once | `features/useMoreBelow.ts`, `MoreBelow` in `features/SheetFooter.tsx` |
| The log sheet's footer appears | No motion. It takes no press for 500 ms (BOUNCE_MS), each time it appears, and none for 800 ms from when the sheet starts to slide up | at once | the 500 ms alone | `features/SheetFooter.tsx` |
| Four questions or more | One form: the answered one goes at once and the others close up | at once | at once | `features/LogFlow.tsx` |
| A case in Wrap up folds to its row, or opens again | What is under it takes its place at once; the new look rises 8 pt | 160 ms, `enter` | at once | `MotionAdvance leaves={false}` in `features/log/WrapUpRow.tsx` |
| v1.0.0 crisis card press (D-12, kept) | Scale 1 → 0.96 → 1 | 60 ms in, 100 ms out | none | `app/appstore/crisis/index.tsx` |
| Sliders (weight, age) | The thumb follows the finger | live | live (it is the input) | `components/ui/AdaptiveSlider.tsx` |
| A swiped row | The row follows the finger. Let go past 72 pt to the left it goes on out and its line is cut; to the right, or short of 72 pt, it returns | out 120 ms, `exit`; back 160 ms, `move` (legacy), or the `move` spring, `toss` when let go fast (reanimated) | it follows the finger and is back at once | `components/flow/SwipeRow.tsx`, `components/motion/engine.reanimated.tsx` |

Swiped rows:

- Behind the row stand the action's glyph and word. From AX1 the glyph stands alone, larger, so that the sign is whole in the
  72 pt after which the panel turns solid.
- A drag acts once, when the finger is let go past the threshold on the row it took. A second finger anywhere on the screen, the system taking the
  touch, the swipe being turned off, the row leaving, or Gas going to the back puts the row at its place and does nothing
  (`components/flow/swipeTurn.ts`). The press under the finger is over when the drag begins, whether it acts or not
  (`Dragged` in `components/ui/Pressable.tsx`); a new gesture round something that is pressed gives `Dragged` too.
- A drag that starts more down than about half as far as across is the page's scroll, on both engines.
- The bounce guard counts from where and when the finger was let go. In a browser the page keeps its up and down scroll: a new
  gesture on gesture-handler says `touchAction` in its own config.
- On an iPhone the pushed case page has no action to the right, where the system goes back. Edit is there by a hold, by Edit
  list and as a VoiceOver action.

Rules for new work:

- A tap is answered within 90 ms, and nothing it leads to waits for a motion.
- Outside navigation a movement ends within 240 ms, its wait included (D-146), but for three named exceptions:
  - the springs, which end when they settle: a press let go (`press`), a receipt and a segment's thumb (`move`; the receipt was read
    at about 400 ms), a check that pops (`pop`), a row let go in a swipe (`toss`);
  - Hold, whose fill follows a held finger: 500 ms, `linear`;
  - the one moment that plays once: Seal (`pop`). A case built from a note stands whole at once (T-C3.6c); its haptic stays.

  `sweepMs` (480 ms) is in no exception, so nothing uses it.
- Every timing names its curve. Nothing loops, plays by itself or moves with the scroll (`tests/touch-c32.test.ts`).
- A control presses through `PressableScale`; it draws no `pressed` style of its own.
- What appears for a tap leaves by `MotionLeave`. Whoever stops drawing it needs no timer.
- A loading shape hands over with a fade only on a page with no clinical number on it.
- No text lies over another at any frame of a motion. A Fold glides (`glide`) only where all that stands under the change glides
  with it, and never where a line holds a dose; no app page does. A removed checklist row cuts.
- On a checklist the muted ink means done, so nothing in a line that is not ticked is drawn in it or close to it, its dose least of all.
- A screen uses the named motions (`components/ui/Motion.tsx`), never the engine or React Native's Animated.

### Sheets (T-C3.6a)

The bar, the footer and the discard question appear and go with no motion and no haptic of their own. The question starts at its
first line, and Keep editing puts the form back where it was, both in the same frame. Every sheet's body takes no press for
BOUNCE_MS (500 ms) on opening, except Start a case. Close, Cancel and Crisis never wait.

Starting totals (T-C3.6b) is the system's own sheet on the iPhone, at full height: iOS slides it, and Gas adds no motion and no
haptic. On the web and Android it is drawn, with the slide every drawn sheet has. A row that takes the focus changes its title to 600
and its box's edge to the accent at once, and no row changes height. After Clear the sheet goes first; "ACGME totals cleared." then
stands on Progress.
Wrap up and About your training (T-C3.6c) are the system's own sheets on the iPhone too, with no motion of ours, and drawn on the web and Android.
A refused Log, Done or Skip takes the form to its top at once and its reason fades in there.
About this result (T-C3.6d) is drawn over the case with the drawn sheet's own motion; it was iOS's page sheet, with a pull down and no Crisis.
The reason under a box of the first run fades in as any notice does, and the form goes to it at once, with no glide of ours.

A refused Save (S-897) scrolls once, to the row it is about, at once under Reduce Motion; its reason fades in there. Nothing moves the form again
while it is typed in.

Crisis in a sheet's bar (T-C3.7a, S-899) answers a finger while the sheet comes and goes. A finger that is down on it as the sheet closes opens
the crisis list at once. On the iPhone, while iOS slides the sheet up or out, a press at Crisis's place is taken over the window
(`features/CrisisCatch.ios.tsx`): at most 800 ms as it comes, 500 ms as it goes. As the sheet comes, the drawn Crisis dims under the finger as
always. As it goes, iOS shows a picture that cannot dim; the list opens as the finger is lifted. A sheet that was pulled down takes no such press. With VoiceOver nothing is
laid there. With Reduce Motion nothing slides, so nothing is laid there either. Crisis never waits; it is refused only after itself,
for 500 ms, so a double tap opens the list once. No engine, no haptic and no end of an animation takes part.

VoiceOver is moved to what has just been drawn 100 ms after the draw (features/moveReader.ts, S-896): asked for in the draw's own effect,
iOS had no view for it yet and chose the place itself. The web's focus is not moved.

## 3. Haptics

One service decides (`services/haptics.ts`), one pure table maps events to patterns (`utils/hapticRules.ts`; the whole table is
pinned in `tests/touch-c32.test.ts`). Gas 2.0 screens never import expo-haptics directly; v1 screens keep their own calls (D-12).
Crisis pages play none.

| Event | Pattern (UIKit) | When | Visible counterpart |
|---|---|---|---|
| `caseSaved` | Success notification | A case is logged, from any place | "Saved …" or "Logged …" with Undo |
| `caseImported` | Success notification | Import a case list | "N added under To confirm" |
| `caseFiled` | Success notification | The ACGME list was read back | Filed on the case |
| `caseUndone` | Warning notification | Undo of a save | The receipt goes |
| `filingMismatch` | Warning notification | The read-back does not agree | The read-back notice |
| `saveFailed` | Error notification | A save, an undo or an action failed (Y-07a) | The error at the action, or Today's storage notice |
| `templateSaved`, `draftSaved` | Light impact | A template, a draft, a favorite, a line added to a case | Its message, or the star; from a result's menu, "Saved to Favorites" or "Removed from Favorites" on the Library page |
| `sectionComplete` | Light impact | The last line of a checklist section | The full rail, and the fold |
| `caseBuilt` | Light impact | Capture made a case | The case page |
| `backupMade` | Light impact | A backup file was handed over; never for a share sheet that was closed | "Backup exported …" |
| `answerChosen` | Selection tick | An answer in the log sheet or Wrap up | The answer leaves the sheet |
| `stepChanged` | Selection tick | Each step of the glove stepper that changes the value | The value |
| `swipeArmed` | Selection tick | The swipe passed the point where letting go acts; once a side in one drag | The row's panel turns solid |
| `detentCrossed` | Selection tick | A sheet passed one of its heights. Not played yet: C3.6 | The sheet |

Not given a haptic, on purpose: a tick on a checklist line or a crisis step (the check mark changes, and a buzz per step is
noise), filters and tabs (the selection is visible), navigation (the screen changes).

## 4. Loading, empty, error and not-saved states

| State | Rule | Code and test |
|---|---|---|
| Loading | Never an empty-state message before a store has loaded. A page keeps its own title at once; after 150 ms it draws a still shape of what comes, and once drawn the shape stays at least 400 ms. No movement and no visible "Loading" text: VoiceOver reads "Loading …" as the shape's label. A store that ends in an error ends the wait: the page draws its notice, never the shape for good | T-C2.4; `components/ui/ScreenSkeleton.tsx`, `useLoadingHold.ts`; `tests/state-kit.test.ts` |
| Empty | Shown only when the store is loaded and has no read error; the text says what to do next. One component, `EmptyState`, in two forms: a page (drawing, words, one action, in the middle; at the accessibility sizes words from the leading edge, no drawing) and a section inside a page (words alone). A new empty list goes in the test's table | B-20b, B-20d, T-C2.4; `components/ui/EmptyState.tsx`; `tests/state-kit.test.ts` |
| Message after an action (toast) | Leaves by itself after 6 s with Undo or Redo and 3 s without. It stays until it is closed, with a cross, when it is an error or asks for something, while VoiceOver runs, and at the accessibility text sizes. The Undo of a delete goes with the delete, never later | S-127 item 3, T-C2.4; `utils/toastLife.ts` |
| Messages on the OR tab's case | One at a time, the newest, so the Crisis row stays whole (D-74). An older one is hidden, not dropped, and returns if it has not run out; the 6 s of a hidden "Not my case" Undo keep running. Text size alone does not keep a message there. Anything new in that footer goes through `useFeedback` or `NotMineUndo` | T-C2.4; `features/case/usePageState.ts`, `utils/toastFit.ts` |
| Unreadable saved data (`error`) | One notice on Today, the Log tab and the screens that need the data: nothing is lost, where recovery is, and a button to it; writes are blocked until recovery | B-20a, B-20d; `content/storeHealth.ts` |
| A change the phone refused (`writeError`, Y-07b) | The data shown is what was saved before; a plain notice ("Your last change to your … was not saved on this phone …"), no recovery button, and the next change is tried normally; the error haptic plays | `services/store.ts` `NOT_SAVED`; `tests/storage.test.ts`, `tests/store-health.test.ts` |
| Offline | The ACGME tab names the problem and offers Try again (B-20c); suggestions wait on the case and retry (E-25) | `content/acgme/webError.ts` |

Measured on the web export, synthetic case, with every storage write refused after one case was logged (scratch walk,
117th run). Before: press and hold Repeat last did nothing visible, and the store then reported "Gas could not read your
case log" with a recovery button, while the case log was readable. After: the error haptic plays (on a phone), and
Today shows "Your last change to your case log was not saved on this phone. What was saved before is kept; try again,
and if it keeps failing, free some storage on the phone." The case log stays readable and writable. 0 page errors.

Y-12 (118th run) used React Native's own Animated, already in the bundle, not Reanimated, which nothing imports yet and
which would add to the start-up bundle for one fade. Measured on the web export (Playwright, synthetic case): the
Saved notice's opacity at first sight 0.11 and 1 after 400 ms with motion on; 1 and 1 with Reduce Motion (before Y-12:
1 at first sight, no fade). `useReducedMotion` now remembers the answer, so a component mounted after the first one
starts with the known setting (before, every new component started at "reduced", so an entrance could never animate).
Notices already on a screen when it opens do not fade (principle 1).

## 5. Open

- Haptic intensity and the feel of the error pattern need a phone (TestFlight row 221).
- 21 other `void store.update(…)` calls (preferences, filters, consent, rotations) have no handler at the call site. A
  refusal there now shows Today's and the Log tab's not-saved notice, which is enough for settings. A new save
  of case data goes through AsyncButton or catches its error.
