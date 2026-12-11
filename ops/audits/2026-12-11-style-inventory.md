# Screen and style inventory (Y-02), 11 December 2026

**Method.** Screenshots: `node scripts/screenshots.js expo/dist --out <dir>` (B-21): 21 routes × iPhone SE, 15 and
15 Pro Max × light and dark, 126 shots, 0 page errors, 0 sideways overflow, 0 cut-off text, 0 words broken mid-word
(contact sheet in the output folder; not committed, regenerate from the command). Styles:
`node scripts/style-inventory.js expo/dist` reads the computed style of every visible element on the same 21 routes at
393 × 852 in both schemes and counts distinct values. Web export of Expo SDK 58, after commit a184cc0. Dynamic Type
cannot be set in the web preview; the largest-text pass needs a device or simulator (row Y-02a).

## Counts (light; dark has the same sizes, weights, radii and spacing)

| Property | Distinct values | Most used (uses / routes) |
|---|---|---|
| Font size | 16 | 16 px (375/20), 13 px (294/21), 12 px (242/16), 18 px (189/16), 10 px (68/1), 14 px (62/10), 11 px (42/5), 24 px (41/6), 20 px (20/10), 30 px (15/15); then 15, 28, 23, 26, 25, 22 px used 1–11 times |
| Font weight | 5 | 400 (507), 700 (483), 600 (277), 800 (74), 500 (28) |
| Font family | 3 | system font (1,311), system-ui (51), monospace (7) |
| Text colour | 13 light, 14 dark | body and muted text cover 1,054 of 1,311 text elements |
| Background colour | 22 | white cards (442), page (122), then 20 tinted surfaces |
| Corner radius | 16 | 12 px (209), 15 (154), 19 (134), 14 (126), 6 (67), 10 (59), 22 (50), then 9 more |
| Padding combinations | 28 | 16 all round (182), 14 (159), 12 × 16 (157), 2 × 8 chips (67) |
| Gap | 9 | 12 px (254), 4 (152), 8 (135), 6 (87), 10 (55), 3 (26), 16 (15), 14, 18 |

## Findings

1. **Fixed (a184cc0):** react-navigation painted its light default background (rgb 242,242,242) on the scene and card
   behind every screen, also in dark mode (44 elements on all 21 routes), visible during transitions and iOS
   overscroll. A navigation theme from Gas's palette now sits at the root: 44 → 0.
2. **Small text only on v1 screens:** 113 text elements at 10–11 px, all on the five v1 App Store screens (References
   85, Calculators 12, Airway 9, MH protocol 3, Pediatric 1). Gas 2.0 screens use 12 px and up. Raising them is a
   code-only change allowed under D-12 (no content changes); row Y-02b, done with the v1 re-skin (Y-13).
3. **Too many sizes and radii for one system:** 16 font sizes where an iOS text-style scale has 11; 16 radii where
   about 4 would do; 28 padding combinations. The v2 tokens (Y-09) should map every value to a named token; this
   inventory is the before number to measure against.
