# Motion, haptics and feel (Y-07)

Written 11 Dec 2026 (117th run) from the code as it stands, with the rules every new screen follows. Sources: Apple
Human Interface Guidelines (Motion; Playing haptics; Feedback), WCAG 2.2 SC 2.3.3 (Animation from Interactions) and the
clinical context of `ops/design/IA.md` §1 (gloved hands, interruptions, a crisis now and then).

## 1. Principles

1. **Quiet and fast.** Motion only shows where something came from or went; nothing decorative, nothing that delays a
   tap. In the OR a screen that is still animating is a screen that cannot be read.
2. **The system decides first.** Reduce Motion turns movement off everywhere (B-13); System Haptics off silences Gas
   (iOS suppresses the generator); Gas's own Haptics switch silences it too.
3. **Haptics confirm the case log.** The strong patterns mean "your record changed" (success) or "it did not"
   (error), so they keep that meaning. A screen that already shows the change visibly gets no haptic.
4. **Never the only signal.** Every haptic has a visible counterpart (a notice, a changed button), because the web
   preview has none and some phones have them off.

## 2. Motion

| Where | What moves | Duration and curve | With Reduce Motion | Code |
|---|---|---|---|---|
| Push and pop between screens (every stack) | Native slide | iOS default (the system's push, about 0.35 s, its own spring) | none: the screen swaps | `components/ui/MotionStack.tsx`, `app/appstore/_layout.tsx` |
| Tab change | Nothing | instant | instant | `app/(tabs)/_layout.tsx` |
| Any Gas 2.0 button press | Opacity 1 → 0.75 while pressed | immediate, no animation | same (not movement) | `components/ui/index.tsx` Button |
| v1 crisis card press (D-12, kept) | Scale 1 → 0.96 → 1 | 60 ms in, 100 ms out, linear timing, native driver | none | `app/appstore/crisis/index.tsx` |
| Sliders (weight, age) | The thumb follows the finger | live | live (it is the input, not an animation) | `components/ui/AdaptiveSlider.tsx` |
| A notice that answers a tap (Saved, Logged with Undo, a failed save) and an opened accordion (Y-12) | Opacity 0 → 1 | 160 ms (`metrics.motion.settleMs`), React Native Animated timing, native driver on iOS | none: shown at once | `components/ui/index.tsx` `Appear`, `Notice appear` |

Rules for new work: no animation longer than 200 ms outside navigation (one exception, UltraCode U2.4 under program §7: the checklist rail fill runs 240 ms; the 600 ms fold of a finished section is a delay, not an animation; a case built from Capture is a light tap, success stays for changes to the case log); no looping or auto-playing motion; no
parallax; anything that moves reads `useReducedMotion()` and has a no-motion path (tests/reduced-motion.test.ts holds
the stacks to it).

## 3. Haptics

One service decides (`services/haptics.ts`), one pure table maps events to patterns (`utils/hapticRules.ts`,
pinned by `tests/haptics.test.ts`). Gas 2.0 screens never import expo-haptics directly; v1 screens keep their own calls
(D-12).

| Event | Pattern (UIKit) | Where | Visible counterpart |
|---|---|---|---|
| A case is saved (quick log, Repeat last hold, board, Siri inbox, case page "Case done · log it") | Success notification | 7 call sites | "Saved …" or "Logged …" notice with Undo |
| Cases imported | Success notification | Import a case list | "N added under To confirm" |
| A case is filed (ACGME list read back) | Success notification | Filing screen | Filed state on the case |
| Undo of a save | Warning notification | Quick log, Today | The saved notice goes away |
| A save, undo or action failed (Y-07a) | **Error notification** | Every AsyncButton, quick log Save and Undo, Today hold and its Undo | The error notice at the action, or Today's storage notice (Y-07b) |
| Template saved, draft saved to finish later | Light impact | Quick log | "Saved to finish later" |

Not given a haptic, on purpose: checking a crisis step or a checklist item (the check mark changes, and in a crisis a
buzz per step is noise), filters and tabs (selection is visible), navigation (the screen changes).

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
