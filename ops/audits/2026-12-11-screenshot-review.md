# Screenshot review (B-22), 11 December 2026

**Shots:** `node scripts/screenshots.js expo/dist --out <scratch>` (B-21): 21 routes × iPhone SE 3 (375×667),
iPhone 15 (393×852), iPhone 15 Pro Max (430×932) × light and dark = 126 shots, synthetic cases only. Web export in
Chromium: native headers, safe areas and SF Pro differ on a device. The PNGs are not committed (regenerate them);
before and after crops of the one fixed finding are in `ops/audits/shots/`.

**Automatic checks per shot:** page errors, sideways overflow, elements cut off at the right edge, words wider than
their box (they wrap mid-word). The cut-off check was proved on an injected 600 px element; the word check found the
fault below.

| | Before | After |
|---|---|---|
| Page errors | 0 | 0 |
| Sideways overflow | 0 | 0 |
| Cut off at the right edge | 0 | 0 |
| Shots with a word broken mid-word | 2 of 63 light (Library: "Pharmacology" and "Anticoagulation" on SE, "Anticoagulation" on iPhone 15) | 0 of 126 |

## Findings

1. **Fixed: Library tiles broke long words mid-word** ("Pharmacolog / y"). `utils/textFit.ts` steps the tile
   title from 18 pt to 16 pt (12–13-letter words) or 15 pt (14 letters or more), and the tile padding is 14 pt (was 17).
   Widths at 18 pt bold on the web export: Pharmacology 127 px, Anticoagulation 140 px, box 126 px; after: box 132 px,
   113 and 117 px. Before and after: `ops/audits/shots/b22-library-se-before.png`, `b22-library-se-after.png`.
2. **Not changed: OR tab on iPhone SE.** The glove-mode button and "Start a case" sit above the crisis cards, so only the
   top 140 px of the malignant hyperthermia card shows above the tab bar (its title is visible and tappable). The
   subtitle says "Crisis references first". Moving the glove button lower is a layout decision under D-55 and B-16; new
   row Y-03a.
3. **Seen, no change needed:** dark mode keeps contrast on every shot reviewed by eye (Today, OR, Log, New case, Plan,
   Library, Tools, v1 Calculators, v1 Crisis); v1 screens keep their native header and segmented chips at 375 pt.

Reviewed by eye: the 21 SE light shots, 8 SE dark shots and the after shots of the tile screens. The iPhone 15 and Pro
Max shots were checked by the automatic checks only.
