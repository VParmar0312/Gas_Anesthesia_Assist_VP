# UltraCode checkpoint: before and after (session 2 pause)

iPhone 17 Pro simulator, iOS 26.2, development build, synthetic demo scene (`gas-anesthesia://dev/seed?scene=demo`). Before: UltraCode session 1 baseline (18 Dec 2026). After: the pause (19 Dec 2026). A simulator, not a phone: the phone look is the owner's (program §7).

| Screen | Mode | Before | After |
|---|---|---|---|
| Today, with the tab bar | light, default text | <img src="today_light_default_before.png" width="260"> | <img src="today_light_default_after.png" width="260"> |
| Today, with the tab bar | dark, default text | <img src="today_dark_default_before.png" width="260"> | <img src="today_dark_default_after.png" width="260"> |
| Today, with the tab bar | light, largest text | <img src="today_light_largest_before.png" width="260"> | <img src="today_light_largest_after.png" width="260"> |
| The case page (Lap chole, synthetic) | light, default text | <img src="case-case-demo-lap-chole_light_default_before.png" width="260"> | <img src="case-case-demo-lap-chole_light_default_after.png" width="260"> |
| The case page (Lap chole, synthetic) | dark, default text | <img src="case-case-demo-lap-chole_dark_default_before.png" width="260"> | <img src="case-case-demo-lap-chole_dark_default_after.png" width="260"> |
| The case page (Lap chole, synthetic) | light, largest text | <img src="case-case-demo-lap-chole_light_largest_before.png" width="260"> | <img src="case-case-demo-lap-chole_light_largest_after.png" width="260"> |
| A drug page (Propofol) | light, default text | <img src="library-drug-1_light_default_before.png" width="260"> | <img src="library-drug-1_light_default_after.png" width="260"> |
| A drug page (Propofol) | dark, default text | <img src="library-drug-1_dark_default_before.png" width="260"> | <img src="library-drug-1_dark_default_after.png" width="260"> |
| A drug page (Propofol) | light, largest text | <img src="library-drug-1_light_largest_before.png" width="260"> | <img src="library-drug-1_light_largest_after.png" width="260"> |
| Capture (Start a case) | light, default text | <img src="capture_light_default_before.png" width="260"> | <img src="capture_light_default_after.png" width="260"> |
| Capture (Start a case) | dark, default text | <img src="capture_dark_default_before.png" width="260"> | <img src="capture_dark_default_after.png" width="260"> |
| Capture (Start a case) | light, largest text | <img src="capture_light_largest_before.png" width="260"> | <img src="capture_light_largest_after.png" width="260"> |

## What changed between the two columns

Session 1 (foundation) and session 2 (foundation II and the flagship screens), each unit built, design-critiqued and
adversarially reviewed before it was applied: text roles and Dynamic Type (U1.6c), motion and haptics (U2.4), the
safety net (U2.5), Today (U2.6b), the case page (U2.7b), Capture as a native iOS sheet (U2.2b, S-138), colour meaning
(U2.3c: categories slate with icons, amber only for caution, red only for crisis), and one drug page layout for all 68
drug pages (U2.8c: every dose, maximum and caution open; doses drawn as numbers; one true source line under each dose).

Numbers at the pause (web export, iPhone SE 375 x 667 unless named): purple or rose outside their meaning 19 -> 0;
category tints 91 -> 0; drug-1 text styles 10 -> 7; first content on drug pages 230 -> 189 px (rx 259 -> 195); drug
lines kept whole 45 -> 66; tests 1,735 (session 2 start) -> 1,912; journeys 17 OK; flow audit 27/27; axe 0; contrast
56 runs 0 failures.

## Kept in the working folder, not in the repository

- Web before and after pairs: `scratch/ultracode/baseline/web` (session 1 baseline) and, per unit,
  `scratch/ultracode/s2/shots/<unit>/{before,after}` (for the drug page, `scratch/ultracode/s2/shots/u2-8c`).
- The screen recording (Capture, sections assemble, tick, rail fills): `scratch/ultracode/s2/recording/capture-assemble-tick-rail.mp4`.
- The full native matrix at the pause (9 screens x light/dark x default/largest text):
  `scratch/ultracode/s2/native/after-pause`.
